import React, { useState } from 'react';
import { DoorInput, SpringAnalysis } from '../types/spring';

interface BalanceChartProps {
  door: DoorInput;
  analysis: SpringAnalysis;
  openingPct: number;
  onOpeningPctChange: (pct: number) => void;
}

export const BalanceChart: React.FC<BalanceChartProps> = ({
  door,
  analysis,
  openingPct,
  onOpeningPctChange,
}) => {
  const [chartMode, setChartMode] = useState<'torque' | 'force'>('torque');

  const samples = analysis.balanceCurve;
  const svgW = 540;
  const svgH = 225;
  const padL = 52;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const activeIdx = Math.min(
    samples.length - 1,
    Math.max(0, Math.round((openingPct / 100) * (samples.length - 1)))
  );
  const activeSample = samples[activeIdx];

  const handlePointer = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * svgW;
    const clamped = Math.max(padL, Math.min(padL + plotW, relX));
    const pct = ((clamped - padL) / plotW) * 100;
    onOpeningPctChange(Math.round(pct));
  };

  // Scale computation for Torque mode
  const maxTorque = Math.max(
    10,
    ...samples.map((s) => Math.max(s.doorTorqueNm, s.springTorqueNm))
  );
  const yMaxTorque = Math.ceil(maxTorque / 10) * 10 + 10;

  // Scale computation for Force mode (centered around 0 N)
  const maxForceAbs = Math.max(
    analysis.en12604LimitN + 30,
    ...samples.map((s) => Math.abs(s.handleForceN))
  );
  const yLimForce = Math.ceil(maxForceAbs / 50) * 50;

  const xForPct = (pct: number) => padL + (pct / 100) * plotW;
  const yForTorque = (val: number) => padT + plotH - (val / yMaxTorque) * plotH;
  const yForForce = (val: number) => padT + plotH / 2 - (val / yLimForce) * (plotH / 2);

  const doorTorquePath = samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xForPct(s.progressPct).toFixed(1)} ${yForTorque(s.doorTorqueNm).toFixed(1)}`)
    .join(' ');

  const springTorquePath = samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xForPct(s.progressPct).toFixed(1)} ${yForTorque(s.springTorqueNm).toFixed(1)}`)
    .join(' ');

  const forcePath = samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xForPct(s.progressPct).toFixed(1)} ${yForForce(s.handleForceN).toFixed(1)}`)
    .join(' ');

  const activeX = xForPct(activeSample.progressPct);

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Courbe d’équilibrage sur la course
          </h3>
          <p className="text-xs text-slate-500">
            Survoler ou cliquer sur le graphique pour inspecter la position de la porte
          </p>
        </div>

        <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
          <button
            type="button"
            onClick={() => setChartMode('torque')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              chartMode === 'torque'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Couples (N·m)
          </button>
          <button
            type="button"
            onClick={() => setChartMode('force')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              chartMode === 'force'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Effort poignée (N)
          </button>
        </div>
      </div>

      <div className="p-3">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-[210px] cursor-crosshair select-none"
          onMouseMove={(e) => {
            if (e.buttons === 1 || e.type === 'mousemove') {
              handlePointer(e);
            }
          }}
          onClick={handlePointer}
          role="img"
          aria-label="Graphique d'équilibrage de la porte sectionnelle"
        >
          {/* X axis grid lines (0%, 25%, 50%, 75%, 100%) */}
          {[0, 25, 50, 75, 100].map((pct) => {
            const x = xForPct(pct);
            return (
              <g key={pct}>
                <line
                  x1={x}
                  y1={padT}
                  x2={x}
                  y2={padT + plotH}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                />
                <text
                  x={x}
                  y={svgH - 12}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  {Math.round((pct / 100) * door.heightMm)} mm
                </text>
              </g>
            );
          })}

          {chartMode === 'torque' ? (
            <>
              {/* Y ticks for Torque */}
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const val = yMaxTorque * frac;
                const y = yForTorque(val);
                return (
                  <g key={frac}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={padL + plotW}
                      y2={y}
                      stroke={frac === 0 ? '#cbd5e1' : '#f1f5f9'}
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-500 text-[10px] font-mono"
                    >
                      {Math.round(val)}
                    </text>
                  </g>
                );
              })}

              {/* Door required torque curve (dashed slate) */}
              <path
                d={doorTorquePath}
                fill="none"
                stroke="#334155"
                strokeWidth="2"
                strokeDasharray="5 3"
              />

              {/* Spring supplied torque curve (solid cobalt) */}
              <path
                d={springTorquePath}
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="2.25"
              />

              {/* Active crosshair & markers */}
              <line
                x1={activeX}
                y1={padT}
                x2={activeX}
                y2={padT + plotH}
                stroke="#94a3b8"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              <circle
                cx={activeX}
                cy={yForTorque(activeSample.doorTorqueNm)}
                r="4"
                fill="#334155"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <circle
                cx={activeX}
                cy={yForTorque(activeSample.springTorqueNm)}
                r="4"
                fill="#1d4ed8"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            </>
          ) : (
            <>
              {/* EN 12604 acceptable corridor */}
              <rect
                x={padL}
                y={yForForce(analysis.en12604LimitN)}
                width={plotW}
                height={yForForce(-analysis.en12604LimitN) - yForForce(analysis.en12604LimitN)}
                fill="#ecfdf5"
              />
              {/* Ideal ±50 N inner comfort zone */}
              <rect
                x={padL}
                y={yForForce(50)}
                width={plotW}
                height={yForForce(-50) - yForForce(50)}
                fill="#d1fae5"
                opacity="0.55"
              />

              {/* Y ticks for Force */}
              {[-yLimForce, -analysis.en12604LimitN, 0, analysis.en12604LimitN, yLimForce].map((val) => {
                const y = yForForce(val);
                return (
                  <g key={val}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={padL + plotW}
                      y2={y}
                      stroke={val === 0 ? '#64748b' : '#cbd5e1'}
                      strokeWidth={val === 0 ? '1.2' : '1'}
                      strokeDasharray={Math.abs(val) === analysis.en12604LimitN ? '3 3' : undefined}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-500 text-[10px] font-mono"
                    >
                      {val > 0 ? `+${val}` : val}
                    </text>
                  </g>
                );
              })}

              {/* Handle force curve */}
              <path
                d={forcePath}
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="2.25"
              />

              {/* Active crosshair */}
              <line
                x1={activeX}
                y1={padT}
                x2={activeX}
                y2={padT + plotH}
                stroke="#94a3b8"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              <circle
                cx={activeX}
                cy={yForForce(activeSample.handleForceN)}
                r="4.5"
                fill={
                  Math.abs(activeSample.handleForceN) <= analysis.en12604LimitN
                    ? '#1d4ed8'
                    : '#dc2626'
                }
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            </>
          )}

          {/* Axis unit label */}
          <text x={padL} y={11} className="fill-slate-400 text-[9px] font-mono">
            {chartMode === 'torque' ? 'Couple (N·m)' : `Effort manuel (N) — Limite EN 12604 : ±${analysis.en12604LimitN} N`}
          </text>
        </svg>

        {/* Legend & live numeric readout */}
        <div className="mt-2 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          {chartMode === 'torque' ? (
            <div className="flex flex-wrap items-center gap-4 text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-blue-700 inline-block" />
                Ressorts :{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {activeSample.springTorqueNm.toFixed(1)} N·m
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 border-t-2 border-dashed border-slate-700 inline-block" />
                Porte :{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {activeSample.doorTorqueNm.toFixed(1)} N·m
                </strong>
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4 text-slate-600">
              <span>
                Effort à h = {Math.round(activeSample.heightMm)} mm :{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {activeSample.handleForceN >= 0 ? '+' : ''}
                  {activeSample.handleForceN.toFixed(0)} N ({activeSample.handleForceKg >= 0 ? '+' : ''}
                  {activeSample.handleForceKg.toFixed(1)} kg)
                </strong>
              </span>
            </div>
          )}

          <div className="text-xs font-mono tabular-nums text-slate-600">
            Max course :{' '}
            <strong
              className={
                analysis.en12604Compliant ? 'text-emerald-700' : 'text-red-700'
              }
            >
              {Math.round(analysis.maxAbsHandleForceN)} N ({analysis.maxAbsHandleForceKg.toFixed(1)} kg)
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
};
