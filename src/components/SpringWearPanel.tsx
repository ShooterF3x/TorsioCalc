import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  RotateCcw,
  Trash2,
  Wrench,
  XCircle,
} from 'lucide-react';
import { analyzeSpringWear } from '../engine/physics';
import {
  DoorInput,
  MaintenanceRetensionEntry,
  SpringGeometry,
} from '../types/spring';

interface SpringWearPanelProps {
  door: DoorInput;
  geometry: SpringGeometry;
  nominalInitialTurns: number;
}

const QUICK_ADDED_TURNS = [0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0];

export const SpringWearPanel: React.FC<SpringWearPanelProps> = ({
  door,
  geometry,
  nominalInitialTurns,
}) => {
  const [useCustomInitial, setUseCustomInitial] = useState(false);
  const [customInitialTurns, setCustomInitialTurns] = useState<number>(
    Number(nominalInitialTurns.toFixed(2))
  );

  // Two synchronized ways to enter added turns: direct cumulative value or maintenance visit history
  const [inputMode, setInputMode] = useState<'direct' | 'history'>('direct');
  const [directAddedTurns, setDirectAddedTurns] = useState<number>(0.5);
  const [visits, setVisits] = useState<MaintenanceRetensionEntry[]>([
    { id: 'v1', label: 'Visite 1 (Rodage)', addedTurns: 0.25 },
    { id: 'v2', label: 'Visite 2 (Annuelle)', addedTurns: 0.25 },
  ]);

  const effectiveInitialTurns = useCustomInitial
    ? customInitialTurns
    : Number(nominalInitialTurns.toFixed(2));

  const effectiveAddedTurns = useMemo(() => {
    if (inputMode === 'direct') return directAddedTurns;
    return Number(visits.reduce((acc, v) => acc + v.addedTurns, 0).toFixed(2));
  }, [inputMode, directAddedTurns, visits]);

  const wear = useMemo(
    () =>
      analyzeSpringWear({
        geometry,
        door,
        initialTurns: effectiveInitialTurns,
        addedTurns: effectiveAddedTurns,
      }),
    [geometry, door, effectiveInitialTurns, effectiveAddedTurns]
  );

  const addVisit = () => {
    const nextNum = visits.length + 1;
    setVisits((prev) => [
      ...prev,
      {
        id: `v-${Date.now()}-${nextNum}`,
        label: `Visite ${nextNum}`,
        addedTurns: 0.25,
      },
    ]);
  };

  const updateVisit = (id: string, patch: Partial<MaintenanceRetensionEntry>) => {
    setVisits((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  };

  const removeVisit = (id: string) => {
    setVisits((prev) => prev.filter((v) => v.id !== id));
  };

  const levelMeta = {
    healthy: {
      barClass: 'bg-emerald-600',
      textClass: 'text-emerald-700',
      Icon: CheckCircle2,
    },
    moderate: {
      barClass: 'bg-blue-700',
      textClass: 'text-blue-700',
      Icon: Wrench,
    },
    advanced: {
      barClass: 'bg-amber-600',
      textClass: 'text-amber-700',
      Icon: AlertTriangle,
    },
    critical: {
      barClass: 'bg-red-600',
      textClass: 'text-red-700',
      Icon: XCircle,
    },
  }[wear.level];

  const StatusIcon = levelMeta.Icon;

  // SVG curve coordinates (Wear % vs Added Turns ΔT)
  const svgW = 540;
  const svgH = 185;
  const padL = 46;
  const padR = 20;
  const padT = 16;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const maxDeltaPlot = wear.curvePoints[wear.curvePoints.length - 1]?.addedTurns || 2.0;
  const xForDelta = (dt: number) => padL + (Math.min(maxDeltaPlot, Math.max(0, dt)) / maxDeltaPlot) * plotW;
  const yForWear = (pct: number) => padT + plotH - (Math.min(100, Math.max(0, pct)) / 100) * plotH;

  const curvePath = wear.curvePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xForDelta(pt.addedTurns).toFixed(1)} ${yForWear(pt.wearPct).toFixed(1)}`)
    .join(' ');

  const activeX = xForDelta(wear.addedTurns);
  const activeY = yForWear(wear.wearPct);
  const critX = xForDelta(wear.criticalAddedTurns);

  // Cumulative markers for maintenance visits when in history mode
  const cumulativeVisits = useMemo(() => {
    let running = 0;
    return visits.map((v, idx) => {
      running = Number((running + v.addedTurns).toFixed(2));
      return { idx: idx + 1, label: v.label, cumTurns: running };
    });
  }, [visits]);

  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Calcul du taux d’usure par retensions de maintenance
          </h3>
          <p className="text-xs text-slate-500">
            Estime le fluage de l’acier et la fin de vie à partir des tours rajoutés (ΔT) par rapport à la tension initiale (T0)
          </p>
        </div>

        <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
          <button
            type="button"
            onClick={() => setInputMode('direct')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              inputMode === 'direct'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Cumul direct
          </button>
          <button
            type="button"
            onClick={() => setInputMode('history')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              inputMode === 'history'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Carnet de visites ({visits.length})
          </button>
        </div>
      </div>

      <div className="p-4 space-y-5">
        {/* Controls Row: Initial Turns + Added Turns or Visit Log */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          {/* Initial Reference Turns T0 */}
          <div className="md:col-span-4 p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">Tension initiale (T0)</span>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                {effectiveInitialTurns.toFixed(2)} tr
              </span>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={!useCustomInitial}
                onChange={(e) => {
                  const auto = e.target.checked;
                  setUseCustomInitial(!auto);
                  if (!auto) {
                    setCustomInitialTurns(Number(nominalInitialTurns.toFixed(2)));
                  }
                }}
                className="rounded border-slate-300 text-blue-700"
              />
              <span>Reprendre la pose théorique ({nominalInitialTurns.toFixed(2)} tr)</span>
            </label>

            {useCustomInitial && (
              <div>
                <label htmlFor="wear-init-turns" className="block text-[11px] text-slate-500 mb-1">
                  Tension d’origine du PV de pose (tours)
                </label>
                <input
                  id="wear-init-turns"
                  type="number"
                  min={3}
                  max={20}
                  step={0.25}
                  value={customInitialTurns}
                  onChange={(e) =>
                    setCustomInitialTurns(Math.max(3, Number(e.target.value) || nominalInitialTurns))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded focus:outline-none focus:border-blue-600"
                />
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 text-[11px] font-mono tabular-nums text-slate-600 space-y-0.5">
              <div className="flex justify-between">
                <span>Seuil critique ΔT :</span>
                <strong className="text-slate-900">+{wear.criticalAddedTurns.toFixed(2)} tr</strong>
              </div>
              <div className="flex justify-between">
                <span>Tension actuelle :</span>
                <strong className="text-blue-700">{wear.currentTotalTurns.toFixed(2)} tr</strong>
              </div>
            </div>
          </div>

          {/* Added Turns Input (Direct OR Maintenance History) */}
          <div className="md:col-span-8 space-y-3">
            {inputMode === 'direct' ? (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="wear-added-slider" className="text-xs font-semibold text-slate-900">
                    Tours cumulés rajoutés depuis la pose (ΔT)
                  </label>
                  <span className="text-sm font-mono font-bold tabular-nums text-blue-700">
                    +{directAddedTurns.toFixed(2)} tr ({Math.round(directAddedTurns * 4)} quarts de tour)
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={0}
                    max={4}
                    step={0.125}
                    value={directAddedTurns}
                    onChange={(e) =>
                      setDirectAddedTurns(Math.max(0, Math.min(4, Number(e.target.value) || 0)))
                    }
                    className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded focus:outline-none focus:border-blue-600"
                    aria-label="Tours rajoutés en valeur numérique"
                  />
                  <input
                    id="wear-added-slider"
                    type="range"
                    min={0}
                    max={2.5}
                    step={0.125}
                    value={Math.min(2.5, directAddedTurns)}
                    onChange={(e) => setDirectAddedTurns(Number(e.target.value))}
                    className="precision-slider flex-1"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_ADDED_TURNS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDirectAddedTurns(val)}
                      className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded border transition-colors whitespace-nowrap shrink-0 ${
                        Math.abs(directAddedTurns - val) < 0.01
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      +{val === 0 ? '0' : val.toFixed(2)} tr
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    Historique des retensions par maintenance
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVisits([])}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Vider
                    </button>
                    <button
                      type="button"
                      onClick={addVisit}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Ajouter une visite
                    </button>
                  </div>
                </div>

                {visits.length === 0 ? (
                  <div className="text-xs text-slate-500 py-2">
                    Aucune retension enregistrée (ΔT = 0,00 tr). Cliquer sur « Ajouter une visite » pour consigner un quart de tour ou demi-tour ajouté.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {visits.map((visit) => (
                      <div
                        key={visit.id}
                        className="flex items-center gap-2 bg-white border border-slate-200 rounded px-2.5 py-1.5"
                      >
                        <input
                          type="text"
                          value={visit.label}
                          onChange={(e) => updateVisit(visit.id, { label: e.target.value })}
                          className="flex-1 min-w-0 text-xs text-slate-800 bg-transparent focus:outline-none"
                          aria-label="Libellé de la visite de maintenance"
                        />
                        <div className="flex items-center gap-1 shrink-0">
                          {[0.25, 0.5, 0.75, 1.0].map((step) => (
                            <button
                              key={step}
                              type="button"
                              onClick={() => updateVisit(visit.id, { addedTurns: step })}
                              className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${
                                Math.abs(visit.addedTurns - step) < 0.01
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              +{step === 0.25 ? '¼' : step === 0.5 ? '½' : step === 0.75 ? '¾' : '1'}
                            </button>
                          ))}
                          <input
                            type="number"
                            min={0}
                            max={3}
                            step={0.125}
                            value={visit.addedTurns}
                            onChange={(e) =>
                              updateVisit(visit.id, {
                                addedTurns: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-16 px-1.5 py-0.5 text-xs font-mono tabular-nums border border-slate-300 rounded text-right"
                            aria-label="Tours ajoutés lors de la visite"
                          />
                          <button
                            type="button"
                            onClick={() => removeVisit(visit.id)}
                            className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                            aria-label={`Supprimer ${visit.label}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs font-mono tabular-nums text-slate-600">
                  <span>Cumul des {visits.length} visite(s) :</span>
                  <strong className="text-blue-700">
                    +{effectiveAddedTurns.toFixed(2)} tr ({wear.addedQuarterTurns} quarts de tour)
                  </strong>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Wear Gauge & Decision Banner */}
        <div className="p-4 border border-slate-200 rounded-md bg-slate-50/60 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <StatusIcon className={`w-4 h-4 shrink-0 ${levelMeta.textClass}`} />
              <span className={`text-sm font-semibold ${levelMeta.textClass}`}>
                {wear.statusLabel}
              </span>
              <span className="text-xs text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                Relaxation {wear.relaxationPct.toFixed(1)} % de T0
              </span>
            </div>

            <div className="flex items-baseline">
              <span className={`text-2xl font-mono font-bold tabular-nums ${levelMeta.textClass}`}>
                {wear.wearPct}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1">% d’usure</span>
            </div>
          </div>

          {/* Segmented calibration bar */}
          <div className="space-y-1">
            <div className="relative h-2.5 w-full bg-slate-200 rounded-sm overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${levelMeta.barClass}`}
                style={{ width: `${Math.min(100, wear.wearPct)}%` }}
              />
              {/* Threshold ticks at 25%, 55%, 80% */}
              <div className="absolute inset-y-0 left-[25%] w-px bg-white/80" />
              <div className="absolute inset-y-0 left-[55%] w-px bg-white/80" />
              <div className="absolute inset-y-0 left-[80%] w-px bg-white/80" />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>0% Neuf</span>
              <span>25% Rodage</span>
              <span>55% Modérée</span>
              <span>80% Avancée</span>
              <span>100% Critique</span>
            </div>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed">{wear.recommendation}</p>

          {wear.alerts.length > 0 && (
            <div className="pt-2 border-t border-slate-200 space-y-1">
              {wear.alerts.map((alert, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-red-700 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{alert}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4 Key Maintenance Telemetry Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-200 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-3">
            <div className="text-[11px] text-slate-500">Perte compensée</div>
            <div className="mt-1 flex items-baseline">
              <span className="text-lg font-mono font-bold tabular-nums text-slate-900">
                {wear.compensatedMassLossKg.toFixed(1)}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1">kg</span>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-500">
              ΔM = {wear.compensatedTorqueLossNm.toFixed(1)} N·m
            </div>
          </div>

          <div className="p-3">
            <div className="text-[11px] text-slate-500">Cycles restants estimés</div>
            <div className="mt-1 flex items-baseline">
              <span className="text-lg font-mono font-bold tabular-nums text-slate-900">
                {wear.remainingCycles.toLocaleString('fr-FR')}
              </span>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-500">
              sur {wear.initialCycles.toLocaleString('fr-FR')} initiaux
            </div>
          </div>

          <div className="p-3">
            <div className="text-[11px] text-slate-500">Contrainte actuelle</div>
            <div className="mt-1 flex items-baseline">
              <span
                className={`text-lg font-mono font-bold tabular-nums ${
                  wear.currentStressRatioPct > 92 ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                {wear.currentStressRatioPct.toFixed(1)}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1">% Rm</span>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-500">
              {Math.round(wear.currentStressMPa)} MPa à {wear.currentTotalTurns.toFixed(2)} tr
            </div>
          </div>

          <div className="p-3">
            <div className="text-[11px] text-slate-500">Jeu sur arbre restant</div>
            <div className="mt-1 flex items-baseline">
              <span
                className={`text-lg font-mono font-bold tabular-nums ${
                  wear.currentShaftClearanceMm < 4 ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                {wear.currentShaftClearanceMm.toFixed(1)}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1">mm</span>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-500">
              Long. tendue {Math.round(wear.currentWoundLengthMm)} mm
            </div>
          </div>
        </div>

        {/* SVG Wear Curve: Wear % vs Added Turns ΔT */}
        <div className="border border-slate-200 rounded-md p-3 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-slate-900">
              Courbe d’usure en fonction des tours rajoutés (ΔT)
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              Seuil critique : +{wear.criticalAddedTurns.toFixed(2)} tr ({Math.round(wear.criticalAddedTurns * 4)} quarts)
            </span>
          </div>

          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-[175px] select-none"
            role="img"
            aria-label="Courbe du taux d'usure du ressort en fonction des tours rajoutés en maintenance"
          >
            {/* Critical zone shading above 80% */}
            <rect
              x={padL}
              y={padT}
              width={plotW}
              height={yForWear(80) - padT}
              fill="#fef2f2"
            />
            {/* Advanced zone shading 55% to 80% */}
            <rect
              x={padL}
              y={yForWear(80)}
              width={plotW}
              height={yForWear(55) - yForWear(80)}
              fill="#fffbeb"
            />

            {/* Y Gridlines */}
            {[0, 25, 55, 80, 100].map((pct) => {
              const y = yForWear(pct);
              return (
                <g key={pct}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={padL + plotW}
                    y2={y}
                    stroke={pct === 0 ? '#cbd5e1' : '#e2e8f0'}
                    strokeWidth="1"
                    strokeDasharray={pct === 80 ? '3 3' : undefined}
                  />
                  <text x={padL - 8} y={y + 3} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                    {pct}%
                  </text>
                </g>
              );
            })}

            {/* X Gridlines (in 0.25 or 0.5 turn increments) */}
            {[0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0]
              .filter((dt) => dt <= maxDeltaPlot + 0.01)
              .map((dt) => {
                const x = xForDelta(dt);
                return (
                  <g key={dt}>
                    <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="#f1f5f9" strokeWidth="1" />
                    <text x={x} y={svgH - 10} textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
                      +{dt.toFixed(dt % 0.5 === 0 ? 1 : 2)}
                    </text>
                  </g>
                );
              })}

            {/* Critical vertical threshold line */}
            <line
              x1={critX}
              y1={padT}
              x2={critX}
              y2={padT + plotH}
              stroke="#dc2626"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />
            <text
              x={Math.min(padL + plotW - 4, critX + 4)}
              y={padT + 11}
              className="fill-red-700 text-[9px] font-mono font-semibold"
            >
              Critique +{wear.criticalAddedTurns.toFixed(2)} tr
            </text>

            {/* Wear curve */}
            <path d={curvePath} fill="none" stroke="#1d4ed8" strokeWidth="2.25" />

            {/* Maintenance visit milestone dots (in history mode) */}
            {inputMode === 'history' &&
              cumulativeVisits.map((mv) => {
                const vx = xForDelta(mv.cumTurns);
                // Interpolate y on curve
                const nearest = wear.curvePoints.reduce((best, pt) =>
                  Math.abs(pt.addedTurns - mv.cumTurns) < Math.abs(best.addedTurns - mv.cumTurns) ? pt : best
                );
                const vy = yForWear(nearest.wearPct);
                return (
                  <g key={mv.idx}>
                    <circle cx={vx} cy={vy} r="3.5" fill="#0f172a" stroke="#ffffff" strokeWidth="1.2" />
                    <text
                      x={vx}
                      y={Math.max(padT + 12, vy - 7)}
                      textAnchor="middle"
                      className="fill-slate-700 text-[9px] font-mono"
                    >
                      V{mv.idx}
                    </text>
                  </g>
                );
              })}

            {/* Current operating point */}
            <line
              x1={activeX}
              y1={padT}
              x2={activeX}
              y2={padT + plotH}
              stroke="#64748b"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle
              cx={activeX}
              cy={activeY}
              r="5"
              fill={wear.level === 'critical' ? '#dc2626' : wear.level === 'advanced' ? '#d97706' : '#1d4ed8'}
              stroke="#ffffff"
              strokeWidth="1.8"
            />
          </svg>
        </div>
      </div>
    </section>
  );
};
