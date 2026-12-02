import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Ruler, XCircle } from 'lucide-react';
import {
  STANDARD_INNER_DIAMETERS_MM,
  STANDARD_WIRE_DIAMETERS_MM,
  STEEL_GRADES,
} from '../data/catalog';
import { analyzeSpringOnDoor, getDrumById } from '../engine/physics';
import { DoorInput, SteelGradeId } from '../types/spring';
import { BalanceChart } from './BalanceChart';
import { DoorSchematic } from './DoorSchematic';
import { SpringWearPanel } from './SpringWearPanel';

interface VerifyWorkspaceProps {
  door: DoorInput;
}

export const VerifyWorkspace: React.FC<VerifyWorkspaceProps> = ({ door }) => {
  // Default to a realistic spring that can be verified against the active door
  const [wireDiameterMm, setWireDiameterMm] = useState<number>(5.5);
  const [innerDiameterMm, setInnerDiameterMm] = useState<number>(51);
  const [lengthFreeMm, setLengthFreeMm] = useState<number>(600);
  const [springCount, setSpringCount] = useState<1 | 2 | 3 | 4>(door.springCount);
  const [steelGrade, setSteelGrade] = useState<SteelGradeId>(door.steelGrade);
  const [useAutoTurns, setUseAutoTurns] = useState<boolean>(true);
  const [manualTurns, setManualTurns] = useState<number>(7.25);

  // Field caliper helper: measure 20 coils in mm -> wire diameter
  const [showCoilHelper, setShowCoilHelper] = useState<boolean>(false);
  const [twentyCoilsMm, setTwentyCoilsMm] = useState<number>(110);

  const [openingPct, setOpeningPct] = useState<number>(0);

  const effectiveDoor: DoorInput = useMemo(
    () => ({
      ...door,
      springCount,
      steelGrade,
    }),
    [door, springCount, steelGrade]
  );

  const analysis = useMemo(
    () =>
      analyzeSpringOnDoor(
        effectiveDoor,
        {
          wireDiameterMm,
          innerDiameterMm,
          lengthFreeMm,
          springCount,
          steelGrade,
        },
        useAutoTurns ? undefined : manualTurns
      ),
    [effectiveDoor, wireDiameterMm, innerDiameterMm, lengthFreeMm, springCount, steelGrade, useAutoTurns, manualTurns]
  );

  const currentDrum = useMemo(() => getDrumById(door.drumId), [door.drumId]);

  const applyTwentyCoils = () => {
    const rawWire = twentyCoilsMm / 20;
    // Snap to closest 0.05 mm
    const rounded = Math.max(3.5, Math.min(14, Math.round(rawWire * 20) / 20));
    setWireDiameterMm(rounded);
    setShowCoilHelper(false);
  };

  // Equivalent balanced door weight for this exact spring at its current turns
  const drumBottomR = currentDrum.profile === 'flat' ? currentDrum.radiusFlatMm : currentDrum.radiusMaxMm;
  const balancedMassKg = analysis.totalTorqueBottomNm / (9.80665 * (drumBottomR / 1000));
  const weightDeltaKg = balancedMassKg - door.weightKg;

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200 flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Vérification d’un ressort existant sur chantier
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Saisir les cotes relevées sur un ressort installé ou en stock pour contrôler son équilibrage sur la porte active (
            <span className="font-mono tabular-nums text-slate-800">
              {door.widthMm} × {door.heightMm} mm · {door.weightKg} kg · {currentDrum.code}
            </span>
            ).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Measured Spring Inputs */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Cotes relevées du ressort</h3>
              <button
                type="button"
                onClick={() => setShowCoilHelper((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <Ruler className="w-3.5 h-3.5" />
                Méthode 20 spires
              </button>
            </div>

            {showCoilHelper && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5">
                <div className="text-xs font-semibold text-slate-900">
                  Mesure précise du fil sur 20 spires jointives
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Mesurer au réglet la longueur exacte de 20 spires (en mm) pour éviter les erreurs de pied à coulisse.
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={70}
                    max={260}
                    step={0.5}
                    value={twentyCoilsMm}
                    onChange={(e) => setTwentyCoilsMm(Number(e.target.value) || 100)}
                    className="w-24 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                  />
                  <span className="text-xs text-slate-600 font-mono">
                    ÷ 20 = <strong>{(twentyCoilsMm / 20).toFixed(2)} mm</strong>
                  </span>
                  <button
                    type="button"
                    onClick={applyTwentyCoils}
                    className="ml-auto px-2.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded whitespace-nowrap shrink-0"
                  >
                    Appliquer
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="verify-wire" className="block text-xs font-medium text-slate-600 mb-1">
                  Diamètre fil d (mm)
                </label>
                <input
                  id="verify-wire"
                  type="number"
                  min={3.5}
                  max={14}
                  step={0.05}
                  value={wireDiameterMm}
                  onChange={(e) => setWireDiameterMm(Math.max(3.5, Number(e.target.value) || 5))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {[5.0, 5.5, 6.0, 6.5, 7.0, 8.0].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWireDiameterMm(w)}
                      className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${
                        wireDiameterMm === w
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="verify-id" className="block text-xs font-medium text-slate-600 mb-1">
                  Ø Intérieur Di (mm)
                </label>
                <input
                  id="verify-id"
                  type="number"
                  min={40}
                  max={200}
                  step={1}
                  value={innerDiameterMm}
                  onChange={(e) => setInnerDiameterMm(Math.max(40, Number(e.target.value) || 51))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {STANDARD_INNER_DIAMETERS_MM.map((di) => (
                    <button
                      key={di}
                      type="button"
                      onClick={() => setInnerDiameterMm(di)}
                      className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${
                        innerDiameterMm === di
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {di}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="verify-len" className="text-xs font-medium text-slate-600">
                  Longueur libre L0 hors cônes (mm)
                </label>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {analysis.activeCoils.toFixed(1)} spires actives
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="verify-len"
                  type="number"
                  min={200}
                  max={2000}
                  step={5}
                  value={lengthFreeMm}
                  onChange={(e) => setLengthFreeMm(Math.max(200, Number(e.target.value) || 500))}
                  className="w-28 px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                />
                <input
                  type="range"
                  min={250}
                  max={1500}
                  step={10}
                  value={Math.min(1500, lengthFreeMm)}
                  onChange={(e) => setLengthFreeMm(Number(e.target.value))}
                  className="precision-slider flex-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-medium text-slate-600 mb-1">Quantité</span>
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-md">
                  {([1, 2, 3, 4] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setSpringCount(cnt)}
                      className={`py-1 text-xs font-mono font-semibold rounded ${
                        springCount === cnt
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
                <label htmlFor="verify-grade" className="block text-xs font-medium text-slate-600 mb-1">
                  Nuance d’acier
                </label>
                <select
                  id="verify-grade"
                  value={steelGrade}
                  onChange={(e) => setSteelGrade(e.target.value as SteelGradeId)}
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  {Object.values(STEEL_GRADES).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.standard}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Tension appliquée (porte fermée)</h3>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={useAutoTurns}
                onChange={(e) => {
                  setUseAutoTurns(e.target.checked);
                  if (!e.target.checked) {
                    setManualTurns(Number(analysis.totalWindingTurns.toFixed(2)));
                  }
                }}
                className="rounded border-slate-300 text-blue-700"
              />
              <span>Calculer automatiquement les tours d’équilibre en bas</span>
            </label>

            {!useAutoTurns && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="manual-turns" className="text-xs text-slate-600">
                    Nombre de tours manuels
                  </label>
                  <span className="text-xs font-mono tabular-nums text-blue-700 font-semibold">
                    {manualTurns.toFixed(2)} tr ({Math.round(manualTurns * 4)} quarts)
                  </span>
                </div>
                <input
                  id="manual-turns"
                  type="range"
                  min={Math.max(3, Math.floor(analysis.activeTurnsTravel))}
                  max={Math.ceil(analysis.activeTurnsTravel + 6)}
                  step={0.25}
                  value={manualTurns}
                  onChange={(e) => setManualTurns(Number(e.target.value))}
                  className="precision-slider w-full"
                />
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1 font-mono tabular-nums">
              <div className="flex justify-between">
                <span>Masse équilibrée au sol :</span>
                <strong className="text-slate-900">{balancedMassKg.toFixed(1)} kg</strong>
              </div>
              <div className="flex justify-between">
                <span>Écart vs porte ({door.weightKg} kg) :</span>
                <strong
                  className={
                    Math.abs(weightDeltaKg) <= 5
                      ? 'text-emerald-700'
                      : Math.abs(weightDeltaKg) <= 12
                        ? 'text-amber-700'
                        : 'text-red-700'
                  }
                >
                  {weightDeltaKg >= 0 ? '+' : ''}
                  {weightDeltaKg.toFixed(1)} kg
                </strong>
              </div>
            </div>
          </div>

          {/* Quick Wire Diameter Reference Selector */}
          <div className="p-4">
            <div className="text-xs font-medium text-slate-600 mb-2">
              Fils normalisés EN 10270-1 (sélection rapide)
            </div>
            <div className="flex flex-wrap gap-1">
              {STANDARD_WIRE_DIAMETERS_MM.slice(0, 16).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWireDiameterMm(w)}
                  className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded border transition-colors ${
                    Math.abs(wireDiameterMm - w) < 0.01
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {w.toFixed(w % 0.5 === 0 ? 1 : 2)}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: Live Inspection & Curves */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              <div className="p-4">
                <div className="text-[11px] font-medium text-slate-500">Raideur totale ({springCount}×)</div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {analysis.totalRatePerTurnNm.toFixed(2)}
                  </span>
                  <span className="text-xs font-mono text-slate-500 ml-1.5">N·m/tr</span>
                </div>
                <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500">
                  {analysis.ratePerTurnNm.toFixed(2)} / ressort ({analysis.ipptLbIn.toFixed(1)} IPPT)
                </div>
              </div>

              <div className="p-4">
                <div className="text-[11px] font-medium text-slate-500">Tension calculée</div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-blue-700">
                    {analysis.totalWindingTurns.toFixed(2)}
                  </span>
                  <span className="text-xs font-mono text-slate-500 ml-1.5">tours</span>
                </div>
                <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500">
                  Pré-tension haut : {analysis.preTensionTurns.toFixed(2)} tr
                </div>
              </div>

              <div className="p-4">
                <div className="text-[11px] font-medium text-slate-500">Endurance estimée</div>
                <div className="mt-1 flex items-baseline">
                  <span
                    className={`text-2xl font-mono font-bold tabular-nums ${
                      analysis.estimatedCycles >= 15000 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {analysis.estimatedCycles.toLocaleString('fr-FR')}
                  </span>
                  <span className="text-xs font-mono text-slate-500 ml-1.5">cycles</span>
                </div>
                <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500">
                  Contrainte : {analysis.stressRatioPct.toFixed(1)} % Rm
                </div>
              </div>

              <div className="p-4">
                <div className="text-[11px] font-medium text-slate-500">Effort manuel max</div>
                <div className="mt-1 flex items-baseline">
                  <span
                    className={`text-2xl font-mono font-bold tabular-nums ${
                      analysis.en12604Compliant ? 'text-slate-900' : 'text-red-700'
                    }`}
                  >
                    {Math.round(analysis.maxAbsHandleForceN)}
                  </span>
                  <span className="text-xs font-mono text-slate-500 ml-1.5">N</span>
                </div>
                <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500">
                  {analysis.maxAbsHandleForceKg.toFixed(1)} kg (limite {analysis.en12604LimitN} N)
                </div>
              </div>
            </div>
          </section>

          <SpringWearPanel
            door={effectiveDoor}
            geometry={analysis.geometry}
            nominalInitialTurns={analysis.totalWindingTurns}
          />

          <BalanceChart
            door={effectiveDoor}
            analysis={analysis}
            openingPct={openingPct}
            onOpeningPctChange={setOpeningPct}
          />

          <DoorSchematic
            door={effectiveDoor}
            drum={currentDrum}
            analysis={analysis}
            openingPct={openingPct}
            onOpeningPctChange={setOpeningPct}
          />

          <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
            <div className="px-4 py-3 bg-slate-50/70">
              <h3 className="text-sm font-semibold text-slate-900">Diagnostic complet du ressort vérifié</h3>
            </div>
            {analysis.diagnostics.map((d) => {
              const Icon =
                d.level === 'ok' ? CheckCircle2 : d.level === 'warning' ? AlertTriangle : XCircle;
              const tone =
                d.level === 'ok'
                  ? 'text-emerald-700'
                  : d.level === 'warning'
                    ? 'text-amber-700'
                    : 'text-red-700';
              return (
                <div key={d.id} className="px-4 py-2.5 flex items-start gap-3">
                  <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${tone}`} />
                  <div>
                    <div className={`text-xs font-semibold ${tone}`}>{d.label}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{d.detail}</div>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      </div>
    </div>
  );
};
