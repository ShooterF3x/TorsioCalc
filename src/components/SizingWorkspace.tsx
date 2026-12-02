import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  DOOR_PRESETS,
  DRUM_CATALOG,
  STANDARD_INNER_DIAMETERS_MM,
  STEEL_GRADES,
  TARGET_CYCLE_OPTIONS,
} from '../data/catalog';
import {
  evaluateDrumSuitability,
  getCompatibleDrums,
  getDrumById,
  recommendBestDrum,
} from '../engine/physics';
import { DoorInput, LiftType, SpringAnalysis, SteelGradeId } from '../types/spring';
import { BalanceChart } from './BalanceChart';
import { DoorSchematic } from './DoorSchematic';
import { WeightEstimatorPanel } from './WeightEstimatorPopover';

interface SizingWorkspaceProps {
  door: DoorInput;
  onDoorChange: (next: DoorInput) => void;
  candidates: SpringAnalysis[];
  selectedCandidateIdx: number;
  onSelectCandidate: (idx: number) => void;
  onOpenReport: () => void;
  onOpenGuide: () => void;
}

const LIFT_LABELS: Record<LiftType, string> = {
  standard: 'Standard',
  low_headroom: 'Linteau réduit',
  high_lift: 'Levée haute',
  vertical: 'Verticale',
};

const LIFT_HELP_TEXT: Record<LiftType, string> = {
  standard:
    'Refoulement horizontal classique sous plafond (retombée de linteau ~350–450 mm). Requiert un tambour cylindrique (gamme GTP TCN).',
  low_headroom:
    'Double rail horizontal pour faible retombée de linteau (120–220 mm), ressorts à l’avant ou à l’arrière. Tambour cylindrique (gamme GTP TCN).',
  high_lift:
    'La porte monte verticalement sur la hauteur HL avant de basculer à l’horizontale. Requiert un tambour semi-conique (gamme GTP TLV) pour compenser la phase verticale.',
  vertical:
    'La porte reste 100 % verticale du sol au plafond : tout le poids reste suspendu. Un tambour conique intégral (gamme GTP TPV218 / TPV284 / TPV348) est indispensable.',
};

export const SizingWorkspace: React.FC<SizingWorkspaceProps> = ({
  door,
  onDoorChange,
  candidates,
  selectedCandidateIdx,
  onSelectCandidate,
  onOpenReport,
  onOpenGuide,
}) => {
  const [openingPct, setOpeningPct] = useState<number>(0);
  const [showEstimator, setShowEstimator] = useState<boolean>(false);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [showAllDrums, setShowAllDrums] = useState<boolean>(false);
  const [openHelpId, setOpenHelpId] = useState<'lift' | 'springs' | null>(null);

  const activeAnalysis = candidates[selectedCandidateIdx] ?? candidates[0];
  const compatibleDrums = useMemo(() => getCompatibleDrums(door.liftType), [door.liftType]);
  const currentDrum = useMemo(() => getDrumById(door.drumId), [door.drumId]);
  const drumSuitability = useMemo(
    () => evaluateDrumSuitability(door, currentDrum),
    [door, currentDrum]
  );
  const recommendedDrum = useMemo(
    () => getDrumById(drumSuitability.recommendedDrumId),
    [drumSuitability.recommendedDrumId]
  );

  // If currently selected drum is outside compatibleDrums (e.g. counter-example loaded from tutorial),
  // ensure it remains visible in the dropdown
  const drumsInDropdown = useMemo(() => {
    if (showAllDrums) return DRUM_CATALOG;
    if (compatibleDrums.some((d) => d.id === currentDrum.id)) {
      return compatibleDrums;
    }
    return [currentDrum, ...compatibleDrums];
  }, [showAllDrums, compatibleDrums, currentDrum]);

  const updateField = <K extends keyof DoorInput>(field: K, value: DoorInput[K]) => {
    const next: DoorInput = { ...door, [field]: value };

    if (field === 'liftType') {
      const nextLift = value as LiftType;
      if (nextLift === 'high_lift' && next.highLiftMm < 300) {
        next.highLiftMm = 1100;
      }
      if (nextLift !== 'high_lift') {
        next.highLiftMm = 0;
      }
      if (nextLift === 'vertical' && next.preTensionTurns < 1.0) {
        next.preTensionTurns = 1.0;
      }
      const best = recommendBestDrum(next);
      next.drumId = best.id;
      if (best.shaftDiameterMm === 31.75) {
        next.shaftDiameterMm = 31.75;
      }
    }

    if (field === 'heightMm') {
      const h = value as number;
      next.panelCount = Math.max(3, Math.min(10, Math.round(h / 540)));
      const curDrum = getDrumById(next.drumId);
      if (h > curDrum.maxDoorHeightMm) {
        const best = recommendBestDrum(next);
        next.drumId = best.id;
      }
    }

    if (field === 'highLiftMm') {
      const curDrum = getDrumById(next.drumId);
      if (curDrum.profile === 'semi_conical' && (value as number) > curDrum.maxHighLiftMm) {
        const best = recommendBestDrum(next);
        next.drumId = best.id;
      }
    }

    if (field === 'drumId') {
      const chosen = getDrumById(value as string);
      if (chosen.shaftDiameterMm === 31.75) {
        next.shaftDiameterMm = 31.75;
      }
    }

    onDoorChange(next);
  };

  const applyPreset = (presetId: string) => {
    const preset = DOOR_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onDoorChange({ ...preset.input });
    onSelectCandidate(0);
    setOpeningPct(0);
  };

  const statusConfig = {
    optimal: {
      text: 'Dimensionnement optimal',
      className: 'text-emerald-700',
      Icon: CheckCircle2,
    },
    acceptable: {
      text: 'Conforme EN 12604',
      className: 'text-emerald-700',
      Icon: CheckCircle2,
    },
    warning: {
      text: 'Points de vigilance',
      className: 'text-amber-700',
      Icon: AlertTriangle,
    },
    critical: {
      text: 'Non conforme — ajuster',
      className: 'text-red-700',
      Icon: XCircle,
    },
  }[activeAnalysis.overallStatus];

  const StatusIcon = statusConfig.Icon;

  return (
    <div className="space-y-6">
      {/* Quick Presets Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">Configurations types :</span>
          {DOOR_PRESETS.map((preset) => {
            const isActive =
              door.widthMm === preset.input.widthMm &&
              door.heightMm === preset.input.heightMm &&
              door.weightKg === preset.input.weightKg &&
              door.liftType === preset.input.liftType &&
              door.drumId === preset.input.drumId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Tutoriel &amp; choix
          </button>
          <button
            type="button"
            onClick={() => applyPreset(DOOR_PRESETS[0].id)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser
          </button>
        </div>
      </div>

      {/* Main Split Engineering Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Door & Spring Specification Inputs */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {/* Section 1: Door geometry & weight */}
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">1. Caractéristiques de la porte</h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {((door.widthMm * door.heightMm) / 1_000_000).toFixed(2)} m²
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="door-width" className="block text-xs font-medium text-slate-600 mb-1">
                  Largeur baie (mm)
                </label>
                <input
                  id="door-width"
                  type="number"
                  min={1500}
                  max={8500}
                  step={50}
                  value={door.widthMm}
                  onChange={(e) => updateField('widthMm', Math.max(1500, Number(e.target.value) || 2000))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="door-height" className="block text-xs font-medium text-slate-600 mb-1">
                  Hauteur baie (mm)
                </label>
                <input
                  id="door-height"
                  type="number"
                  min={1600}
                  max={6500}
                  step={25}
                  value={door.heightMm}
                  onChange={(e) => updateField('heightMm', Math.max(1600, Number(e.target.value) || 2000))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="door-weight" className="text-xs font-medium text-slate-600">
                  Masse totale du tablier (kg)
                </label>
                <button
                  type="button"
                  onClick={() => setShowEstimator((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 transition-colors"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  Estimer la masse
                </button>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="door-weight"
                  type="number"
                  min={30}
                  max={700}
                  step={1}
                  value={door.weightKg}
                  onChange={(e) => updateField('weightKg', Math.max(25, Number(e.target.value) || 50))}
                  className="w-28 px-3 py-2 text-sm font-mono tabular-nums font-semibold bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
                <input
                  type="range"
                  min={40}
                  max={500}
                  step={5}
                  value={Math.min(500, door.weightKg)}
                  onChange={(e) => updateField('weightKg', Number(e.target.value))}
                  className="precision-slider flex-1"
                  aria-label="Curseur masse totale du tablier"
                />
              </div>

              {showEstimator && (
                <WeightEstimatorPanel
                  widthMm={door.widthMm}
                  heightMm={door.heightMm}
                  onApplyWeight={(w) => updateField('weightKg', w)}
                  onClose={() => setShowEstimator(false)}
                />
              )}
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                Catégorie d’usage (norme EN 12604)
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-md">
                {(['residential', 'industrial'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => updateField('usageCategory', cat)}
                    className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      door.usageCategory === cat
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat === 'residential' ? 'Résidentiel (≤ 150 N)' : 'Industriel (≤ 260 N)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: Lift Geometry & GTP Drums */}
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">2. Type de levée &amp; tambours</h2>
              <button
                type="button"
                onClick={() => setOpenHelpId(openHelpId === 'lift' ? null : 'lift')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Pourquoi ?
              </button>
            </div>

            {openHelpId === 'lift' && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-600 space-y-1.5 leading-relaxed">
                <p className="font-semibold text-slate-900">
                  Règle d’association levée / tambour (GTP Web)
                </p>
                <p>{LIFT_HELP_TEXT[door.liftType]}</p>
                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="text-blue-700 hover:text-blue-800 font-medium underline underline-offset-2"
                >
                  Voir les schémas comparatifs des 3 profils de tambours
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(LIFT_LABELS) as LiftType[]).map((lt) => (
                <button
                  key={lt}
                  type="button"
                  onClick={() => updateField('liftType', lt)}
                  className={`px-3 py-2 text-xs font-medium rounded-md border text-left transition-colors whitespace-nowrap shrink-0 ${
                    door.liftType === lt
                      ? 'bg-blue-50 text-blue-800 border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {LIFT_LABELS[lt]}
                </button>
              ))}
            </div>

            {door.liftType === 'high_lift' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="high-lift-mm" className="text-xs font-medium text-slate-600">
                    Surélévation levée haute HL (mm)
                  </label>
                  <span className="text-xs font-mono tabular-nums text-blue-700 font-semibold">
                    {door.highLiftMm} mm
                  </span>
                </div>
                <input
                  id="high-lift-mm"
                  type="range"
                  min={300}
                  max={4000}
                  step={50}
                  value={door.highLiftMm}
                  onChange={(e) => updateField('highLiftMm', Number(e.target.value))}
                  className="precision-slider w-full"
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="drum-select" className="text-xs font-medium text-slate-600">
                  Tambour d’enroulement (GTP / Flexiforce)
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAllDrums}
                    onChange={(e) => setShowAllDrums(e.target.checked)}
                    className="rounded border-slate-300 text-blue-700"
                  />
                  <span>Tout afficher</span>
                </label>
              </div>
              <select
                id="drum-select"
                value={door.drumId}
                onChange={(e) => updateField('drumId', e.target.value)}
                className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                {drumsInDropdown.map((drum) => (
                  <option key={drum.id} value={drum.id}>
                    {drum.code} ({drum.flexiforceRef}) — Ø{drum.outerDiameterMm} mm ·{' '}
                    {drum.profile === 'flat'
                      ? 'Cylindrique'
                      : drum.profile === 'semi_conical'
                        ? 'Semi-conique'
                        : 'Conique'}
                  </option>
                ))}
              </select>

              {/* Live Drum Verification Callout */}
              <div
                className={`p-2.5 rounded-md border text-[11px] leading-relaxed space-y-1.5 ${
                  drumSuitability.level === 'optimal'
                    ? 'bg-slate-50 border-slate-200 text-slate-600'
                    : drumSuitability.level === 'warning'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    {drumSuitability.level === 'optimal'
                      ? `Vérifié : ${currentDrum.code} (${currentDrum.flexiforceRef})`
                      : drumSuitability.summary}
                  </span>
                  <span className="font-mono text-[10px] opacity-80 shrink-0">
                    Câble Ø{currentDrum.cableDiameterMm} · Max {currentDrum.maxWeightKg} kg
                  </span>
                </div>
                <p>{drumSuitability.details[0]}</p>
                {drumSuitability.level !== 'optimal' && recommendedDrum.id !== currentDrum.id && (
                  <button
                    type="button"
                    onClick={() => updateField('drumId', recommendedDrum.id)}
                    className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-300 hover:bg-slate-50 text-slate-900 rounded transition-colors"
                  >
                    Appliquer le tambour recommandé ({recommendedDrum.code})
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Spring Configuration */}
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">3. Configuration des ressorts</h2>
              <button
                type="button"
                onClick={() => setOpenHelpId(openHelpId === 'springs' ? null : 'springs')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Pourquoi ?
              </button>
            </div>

            {openHelpId === 'springs' && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-600 space-y-1.5 leading-relaxed">
                <p>
                  <strong className="text-slate-900">2 ressorts</strong> assurent un effort symétrique sur l’arbre et limitent le risque en cas de casse. Augmenter le <strong className="text-slate-900">Ø intérieur</strong> (51 → 67 → 95 mm) ou l’objectif de <strong className="text-slate-900">cycles</strong> réduit la contrainte de flexion et prolonge fortement la durée de vie.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  Nombre de ressorts
                </span>
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-md">
                  {([1, 2, 3, 4] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => updateField('springCount', cnt)}
                      className={`py-1 text-xs font-mono font-semibold rounded transition-colors ${
                        door.springCount === cnt
                          ? 'bg-white text-blue-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="inner-dia" className="block text-xs font-medium text-slate-600 mb-1">
                  Ø Intérieur (mm)
                </label>
                <select
                  id="inner-dia"
                  value={door.preferredInnerDiameterMm}
                  onChange={(e) =>
                    updateField(
                      'preferredInnerDiameterMm',
                      e.target.value === 'auto' ? 'auto' : Number(e.target.value)
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  <option value="auto">Automatique</option>
                  {STANDARD_INNER_DIAMETERS_MM.map((di) => (
                    <option key={di} value={di}>
                      Ø {di} mm
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                Durée de vie minimale souhaitée
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {TARGET_CYCLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateField('targetCycles', opt.value)}
                    className={`px-2.5 py-2 text-left rounded-md border transition-colors ${
                      door.targetCycles === opt.value
                        ? 'bg-blue-50 border-blue-600 text-blue-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-mono font-semibold tabular-nums">{opt.label}</div>
                    <div className="text-[11px] text-slate-500 truncate">{opt.context}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Collapsible Advanced Mechanical Parameters */}
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-medium text-slate-600 hover:text-slate-900 py-1"
              >
                <span>Paramètres métallurgiques &amp; arbre</span>
                {showAdvanced ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {showAdvanced && (
                <div className="mt-3 space-y-3">
                  <div>
                    <label htmlFor="steel-grade" className="block text-xs text-slate-600 mb-1">
                      Nuance d’acier du fil
                    </label>
                    <select
                      id="steel-grade"
                      value={door.steelGrade}
                      onChange={(e) => updateField('steelGrade', e.target.value as SteelGradeId)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-blue-600"
                    >
                      {Object.values(STEEL_GRADES).map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="shaft-dia" className="block text-xs text-slate-600 mb-1">
                        Arbre de torsion
                      </label>
                      <select
                        id="shaft-dia"
                        value={door.shaftDiameterMm}
                        onChange={(e) =>
                          updateField('shaftDiameterMm', Number(e.target.value) as 25.4 | 31.75)
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-blue-600"
                      >
                        <option value={25.4}>Ø 25,4 mm (1&quot;)</option>
                        <option value={31.75}>Ø 31,75 mm (1¼&quot;)</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="pretension-turns" className="block text-xs text-slate-600 mb-1">
                        Pré-tension haut (tr)
                      </label>
                      <input
                        id="pretension-turns"
                        type="number"
                        min={0.4}
                        max={2.0}
                        step={0.05}
                        value={door.preTensionTurns}
                        onChange={(e) =>
                          updateField(
                            'preTensionTurns',
                            Math.max(0.4, Math.min(2.5, Number(e.target.value) || 0.75))
                          )
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: Results, Schematic, Balance Chart, Diagnostics & Candidate Matrix */}
        <div className="lg:col-span-8 space-y-6">
          {/* Primary Solution Specification Card */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
                  <span>Ressort retenu (×{activeAnalysis.geometry.springCount})</span>
                  <span aria-hidden="true">·</span>
                  <span>{STEEL_GRADES[activeAnalysis.geometry.steelGrade].standard}</span>
                  <span aria-hidden="true">·</span>
                  <span>Tambour {currentDrum.code}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`inline-flex items-center gap-1 font-medium ${statusConfig.className}`}>
                    <StatusIcon className="w-3.5 h-3.5" />
                    {statusConfig.text}
                  </span>
                </div>
                <h2 className="text-xl font-bold font-mono tabular-nums text-slate-900 tracking-tight">
                  Ø{activeAnalysis.geometry.wireDiameterMm.toFixed(2)} × Ø
                  {activeAnalysis.geometry.innerDiameterMm} × L{activeAnalysis.geometry.lengthFreeMm} mm
                </h2>
              </div>

              <button
                type="button"
                onClick={onOpenReport}
                className="px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                Exporter la fiche de pose
              </button>
            </div>

            {/* 4-Column Engineering Metric Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              <div className="p-4">
                <div className="text-[11px] font-medium text-slate-500">Tension initiale (fermée)</div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-blue-700">
                    {activeAnalysis.totalWindingTurns.toFixed(2)}
                  </span>
                  <span className="text-xs font-mono text-slate-500 ml-1.5">tours</span>
                </div>
                <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500">
                  {activeAnalysis.quarterTurns} quarts de tour
                </div>
              </div>

              <div className="p-4">
                <div className="text-[11px] font-medium text-slate-500">Durée de vie estimée</div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {activeAnalysis.estimatedCycles.toLocaleString('fr-FR')}
                  </span>
                  <span className="text-xs font-mono text-slate-500 ml-1.5">cycles</span>
                </div>
                <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500">
                  Travail {activeAnalysis.stressRatioPct.toFixed(1)}% de Rm
                </div>
              </div>

              <div className="p-4">
                <div className="text-[11px] font-medium text-slate-500">Raideur unitaire (k)</div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {activeAnalysis.ratePerTurnNm.toFixed(2)}
                  </span>
                  <span className="text-xs font-mono text-slate-500 ml-1.5">N·m/tr</span>
                </div>
                <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500">
                  IPPT : {activeAnalysis.ipptLbIn.toFixed(1)} lb·in/tr
                </div>
              </div>

              <div className="p-4">
                <div className="text-[11px] font-medium text-slate-500">Longueur tendue / Jeu</div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {Math.round(activeAnalysis.woundLengthMm)}
                  </span>
                  <span className="text-xs font-mono text-slate-500 ml-1.5">mm</span>
                </div>
                <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500">
                  +{Math.round(activeAnalysis.lengthGrowthMm)} mm · jeu {activeAnalysis.shaftClearanceMm.toFixed(1)} mm
                </div>
              </div>
            </div>

            {/* Secondary Technical Sub-row */}
            <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 font-mono tabular-nums">
              <span>
                Couple bas : <strong className="text-slate-900">{activeAnalysis.totalTorqueBottomNm.toFixed(1)} N·m</strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>
                Spires actives : <strong className="text-slate-900">{activeAnalysis.activeCoils.toFixed(1)}</strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>
                Indice c = <strong className="text-slate-900">{activeAnalysis.springIndex.toFixed(1)}</strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>
                Ø ext : <strong className="text-slate-900">{activeAnalysis.outerDiameterMm.toFixed(1)} mm</strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>
                Masse/ressort : <strong className="text-slate-900">{activeAnalysis.springWeightKg.toFixed(1)} kg</strong>
              </span>
            </div>
          </section>

          {/* Interactive Technical Visualizations */}
          <DoorSchematic
            door={door}
            drum={currentDrum}
            analysis={activeAnalysis}
            openingPct={openingPct}
            onOpeningPctChange={setOpeningPct}
          />

          <BalanceChart
            door={door}
            analysis={activeAnalysis}
            openingPct={openingPct}
            onOpeningPctChange={setOpeningPct}
          />

          {/* Safety & Engineering Verification Checklist */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Contrôles mécaniques &amp; sécurité de pose
              </h3>
              <span className="text-xs text-slate-500">
                {door.springCount === 2
                  ? 'Pose symétrique : 1 ressort gauche (enr. droite) + 1 ressort droit (enr. gauche)'
                  : door.springCount === 1
                    ? 'Pose 1 ressort : orienter le sens d’enroulement selon le côté du cône fixe'
                    : `Pose ${door.springCount} ressorts : équilibrer symétriquement de part et d’autre du palier`}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {activeAnalysis.diagnostics.map((diag) => {
                const Icon =
                  diag.level === 'ok'
                    ? CheckCircle2
                    : diag.level === 'warning'
                      ? AlertTriangle
                      : XCircle;
                const tone =
                  diag.level === 'ok'
                    ? 'text-emerald-700'
                    : diag.level === 'warning'
                      ? 'text-amber-700'
                      : 'text-red-700';

                return (
                  <div key={diag.id} className="px-4 py-2.5 flex items-start gap-3">
                    <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${tone}`} />
                    <div className="min-w-0">
                      <div className={`text-xs font-semibold ${tone}`}>{diag.label}</div>
                      <div className="text-xs text-slate-600 mt-0.5">{diag.detail}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Ranked Standard Candidate Springs Matrix */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Solutions normalisées compatibles ({candidates.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Cliquer sur une ligne pour comparer sa courbe d’équilibrage et son encombrement
                </p>
              </div>
              <span className="text-xs font-mono text-slate-500">
                Objectif ≥ {door.targetCycles.toLocaleString('fr-FR')} cycles
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-medium text-slate-500">
                    <th className="py-2.5 px-3">Fil d</th>
                    <th className="py-2.5 px-3">Ø Int.</th>
                    <th className="py-2.5 px-3">Long. L0</th>
                    <th className="py-2.5 px-3">Tendue</th>
                    <th className="py-2.5 px-3">Tours</th>
                    <th className="py-2.5 px-3">Cycles</th>
                    <th className="py-2.5 px-3">Travail</th>
                    <th className="py-2.5 px-3">Effort max</th>
                    <th className="py-2.5 px-3">Masse</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-mono tabular-nums">
                  {candidates.map((cand, idx) => {
                    const selected = idx === selectedCandidateIdx;
                    const meetsTarget = cand.estimatedCycles >= door.targetCycles * 0.95;
                    return (
                      <tr
                        key={`${cand.geometry.wireDiameterMm}-${cand.geometry.innerDiameterMm}-${cand.geometry.lengthFreeMm}`}
                        onClick={() => onSelectCandidate(idx)}
                        className={`cursor-pointer transition-colors ${
                          selected
                            ? 'bg-blue-50/80 text-slate-900'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                          {selected ? '▸ ' : ''}
                          {cand.geometry.wireDiameterMm.toFixed(2)} mm
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          Ø {cand.geometry.innerDiameterMm}
                        </td>
                        <td className="py-2.5 px-3 font-semibold whitespace-nowrap">
                          {cand.geometry.lengthFreeMm} mm
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                          {Math.round(cand.woundLengthMm)} mm
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {cand.totalWindingTurns.toFixed(2)}
                        </td>
                        <td
                          className={`py-2.5 px-3 font-semibold whitespace-nowrap ${
                            meetsTarget ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {cand.estimatedCycles.toLocaleString('fr-FR')}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {cand.stressRatioPct.toFixed(0)} %
                        </td>
                        <td
                          className={`py-2.5 px-3 whitespace-nowrap ${
                            cand.en12604Compliant ? 'text-slate-700' : 'text-red-700 font-semibold'
                          }`}
                        >
                          {Math.round(cand.maxAbsHandleForceN)} N
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                          {cand.springWeightKg.toFixed(1)} kg
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
