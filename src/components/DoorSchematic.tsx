import React from 'react';
import { DoorInput, DrumSpec, SpringAnalysis } from '../types/spring';

interface DoorSchematicProps {
  door: DoorInput;
  drum: DrumSpec;
  analysis: SpringAnalysis;
  openingPct: number;
  onOpeningPctChange: (pct: number) => void;
}

interface Point2D {
  x: number;
  y: number;
}

/**
 * Evaluates a point along the sectional track path at arc-length `s` (in mm) measured upward from the floor (s = 0).
 * Coordinate space returned is physical mm: x >= 0 going into the building (right), y >= 0 going up from floor.
 */
function sampleTrackPathMm(door: DoorInput, sMm: number): Point2D {
  const s = Math.max(0, sMm);
  if (door.liftType === 'vertical') {
    return { x: 0, y: s };
  }

  const hl = door.liftType === 'high_lift' ? Math.max(0, door.highLiftMm) : 0;
  const r = door.liftType === 'low_headroom' ? Math.min(220, door.trackRadiusMm) : door.trackRadiusMm;
  const verticalStraightEnd = Math.max(200, door.heightMm + hl - r);
  const arcLen = (Math.PI / 2) * r;

  if (s <= verticalStraightEnd) {
    return { x: 0, y: s };
  }
  if (s <= verticalStraightEnd + arcLen) {
    const theta = (s - verticalStraightEnd) / r; // 0 to pi/2
    return {
      x: r * (1 - Math.cos(theta)),
      y: verticalStraightEnd + r * Math.sin(theta),
    };
  }
  const horizDist = s - (verticalStraightEnd + arcLen);
  return {
    x: r + horizDist,
    y: verticalStraightEnd + r,
  };
}

export const DoorSchematic: React.FC<DoorSchematicProps> = ({
  door,
  drum,
  analysis,
  openingPct,
  onOpeningPctChange,
}) => {
  // Closest sample from balanceCurve
  const sampleIdx = Math.min(
    analysis.balanceCurve.length - 1,
    Math.max(0, Math.round((openingPct / 100) * (analysis.balanceCurve.length - 1)))
  );
  const currentSample = analysis.balanceCurve[sampleIdx];
  const openHeightMm = (openingPct / 100) * door.heightMm;

  // Compute physical bounding box to auto-fit the SVG cleanly
  const hl = door.liftType === 'high_lift' ? Math.max(0, door.highLiftMm) : 0;
  const maxPhysY =
    door.liftType === 'vertical'
      ? door.heightMm * 2.08
      : door.heightMm + hl + 580;
  const maxPhysX =
    door.liftType === 'vertical'
      ? Math.max(1800, door.heightMm * 0.75)
      : door.heightMm + door.trackRadiusMm + 520;

  const svgW = 540;
  const svgH = 310;
  const marginLeft = 86;
  const marginBottom = 38;
  const marginTop = 28;
  const marginRight = 32;

  const usableW = svgW - marginLeft - marginRight;
  const usableH = svgH - marginTop - marginBottom;
  const scale = Math.min(usableW / maxPhysX, usableH / maxPhysY);

  const toSvg = (pt: Point2D): Point2D => ({
    x: marginLeft + pt.x * scale,
    y: svgH - marginBottom - pt.y * scale,
  });

  // Build track SVG polyline
  const trackTotalLen =
    door.liftType === 'vertical'
      ? door.heightMm * 2.02
      : door.heightMm * 2.05 + hl + 220;
  const trackPoints: string[] = [];
  const trackSteps = 60;
  for (let i = 0; i <= trackSteps; i++) {
    const s = (i / trackSteps) * trackTotalLen;
    const p = toSvg(sampleTrackPathMm(door, s));
    trackPoints.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }

  // Build articulated panels
  const panelCount = Math.max(3, Math.min(10, door.panelCount));
  const panelHeightMm = door.heightMm / panelCount;
  const panels: { p1: Point2D; p2: Point2D; idx: number }[] = [];
  for (let i = 0; i < panelCount; i++) {
    const sBottom = openHeightMm + i * panelHeightMm;
    const sTop = openHeightMm + (i + 1) * panelHeightMm;
    panels.push({
      p1: toSvg(sampleTrackPathMm(door, sBottom)),
      p2: toSvg(sampleTrackPathMm(door, sTop)),
      idx: i,
    });
  }

  // Shaft / drum position
  const shaftPhys: Point2D =
    door.liftType === 'vertical'
      ? { x: 65, y: door.heightMm * 2.02 }
      : { x: 65, y: door.heightMm + hl + 210 };
  const shaftSvg = toSvg(shaftPhys);

  // Bottom fixture where cable attaches
  const bottomFixtureSvg = toSvg(sampleTrackPathMm(door, openHeightMm));
  const floorY = svgH - marginBottom;
  const lintelTopSvg = toSvg({ x: 0, y: door.heightMm });

  // Drum rotation angle (visual feedback)
  const drumAngleDeg = (currentSample?.turnsUnwound ?? 0) * 360;

  // Tension ratio for visual coil visualization (0 to 1)
  const tensionRatio =
    analysis.totalWindingTurns > 0
      ? Math.max(0, Math.min(1, (currentSample?.remainingTurns ?? 0) / analysis.totalWindingTurns))
      : 0;

  // Mini spring schematic coils (visual indicator of winding tension)
  const coilCountVis = 16;
  const springStartX = 16;
  const springWidthVis = 116 + tensionRatio * 14;
  const springPathParts: string[] = [];
  for (let i = 0; i < coilCountVis; i++) {
    const cx = springStartX + (i / coilCountVis) * springWidthVis;
    const step = springWidthVis / coilCountVis;
    springPathParts.push(
      `M ${cx.toFixed(1)} 10 L ${(cx + step * 0.5).toFixed(1)} 30 M ${(cx + step * 0.5).toFixed(1)} 30 L ${(cx + step).toFixed(1)} 10`
    );
  }

  const handleForceN = currentSample?.handleForceN ?? 0;
  const handleStatusText =
    Math.abs(handleForceN) <= 35
      ? 'Équilibrée'
      : handleForceN > 0
        ? 'Tendance lourde'
        : 'Tendance légère';

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Coupe cinématique &amp; tension en direct
          </h3>
          <p className="text-xs text-slate-500">
            {drum.code} · {door.panelCount} panneaux · Course {door.heightMm} mm
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-700">
          <span>
            h = <strong className="text-slate-900">{Math.round(openHeightMm)}</strong> mm
          </span>
          <span className="text-slate-300" aria-hidden="true">
            |
          </span>
          <span>
            Tours restants :{' '}
            <strong className="text-blue-700">
              {(currentSample?.remainingTurns ?? 0).toFixed(2)}
            </strong>{' '}
            tr
          </span>
        </div>
      </div>

      {/* Main SVG viewport */}
      <div className="relative bg-white p-3">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-[270px] sm:h-[295px] select-none"
          role="img"
          aria-label="Schéma cinématique en coupe de la porte sectionnelle"
        >
          <defs>
            <pattern id="gridMinor" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="1"
              />
            </pattern>
            <pattern id="wallHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="8" stroke="#cbd5e1" strokeWidth="1.2" />
            </pattern>
          </defs>

          {/* Subtle blueprint grid */}
          <rect x="0" y="0" width={svgW} height={svgH} fill="url(#gridMinor)" />

          {/* Floor line */}
          <line
            x1={20}
            y1={floorY}
            x2={svgW - 16}
            y2={floorY}
            stroke="#64748b"
            strokeWidth="1.5"
          />
          <rect x={20} y={floorY} width={svgW - 36} height={10} fill="url(#wallHatch)" opacity="0.55" />

          {/* Front structural wall & lintel */}
          <rect
            x={marginLeft - 22}
            y={marginTop - 8}
            width={16}
            height={Math.max(12, lintelTopSvg.y - (marginTop - 8))}
            fill="url(#wallHatch)"
            stroke="#94a3b8"
            strokeWidth="1"
          />
          {/* Wall opening edge */}
          <line
            x1={marginLeft - 6}
            y1={lintelTopSvg.y}
            x2={marginLeft - 6}
            y2={floorY}
            stroke="#cbd5e1"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Dimension line: Door Height H */}
          <line
            x1={34}
            y1={lintelTopSvg.y}
            x2={34}
            y2={floorY}
            stroke="#94a3b8"
            strokeWidth="1"
          />
          <line x1={29} y1={lintelTopSvg.y} x2={39} y2={lintelTopSvg.y} stroke="#94a3b8" strokeWidth="1" />
          <line x1={29} y1={floorY} x2={39} y2={floorY} stroke="#94a3b8" strokeWidth="1" />
          <text
            x={26}
            y={(lintelTopSvg.y + floorY) / 2}
            textAnchor="middle"
            transform={`rotate(-90 26 ${(lintelTopSvg.y + floorY) / 2})`}
            className="fill-slate-500 text-[10px] font-mono"
          >
            H = {door.heightMm} mm
          </text>

          {/* High-lift zone annotation if applicable */}
          {door.liftType === 'high_lift' && door.highLiftMm > 0 && (
            <g>
              <line
                x1={marginLeft - 28}
                y1={toSvg({ x: 0, y: door.heightMm + door.highLiftMm }).y}
                x2={marginLeft - 28}
                y2={lintelTopSvg.y}
                stroke="#2563eb"
                strokeWidth="1.2"
              />
              <text
                x={marginLeft - 33}
                y={(toSvg({ x: 0, y: door.heightMm + door.highLiftMm }).y + lintelTopSvg.y) / 2 + 3}
                textAnchor="end"
                className="fill-blue-700 text-[9px] font-mono font-medium"
              >
                HL {door.highLiftMm}
              </text>
            </g>
          )}

          {/* Track rail guide */}
          <polyline
            points={trackPoints.join(' ')}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={trackPoints.join(' ')}
            fill="none"
            stroke="#64748b"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />

          {/* Lift cable from drum to bottom panel bracket */}
          <line
            x1={shaftSvg.x}
            y1={shaftSvg.y}
            x2={bottomFixtureSvg.x}
            y2={bottomFixtureSvg.y}
            stroke="#2563eb"
            strokeWidth="1.5"
            strokeDasharray={currentSample.remainingTurns < 0.35 ? '3 3' : undefined}
          />

          {/* Articulated Door Panels */}
          {panels.map(({ p1, p2, idx }) => (
            <g key={idx}>
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#0f172a"
                strokeWidth="7"
                strokeLinecap="butt"
              />
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#f8fafc"
                strokeWidth="3.5"
                strokeLinecap="butt"
              />
              {/* Hinge roller joint */}
              <circle cx={p1.x} cy={p1.y} r="2.6" fill="#2563eb" stroke="#ffffff" strokeWidth="1" />
            </g>
          ))}
          {/* Top roller */}
          {panels.length > 0 && (
            <circle
              cx={panels[panels.length - 1].p2.x}
              cy={panels[panels.length - 1].p2.y}
              r="2.6"
              fill="#2563eb"
              stroke="#ffffff"
              strokeWidth="1"
            />
          )}

          {/* Torsion Shaft & Cable Drum */}
          <g transform={`translate(${shaftSvg.x}, ${shaftSvg.y})`}>
            <circle
              cx="0"
              cy="0"
              r={drum.profile === 'flat' ? 11 : drum.profile === 'semi_conical' ? 13 : 15}
              fill="#eff6ff"
              stroke="#1d4ed8"
              strokeWidth="1.75"
            />
            <g transform={`rotate(${-drumAngleDeg})`}>
              <line x1="-8" y1="0" x2="8" y2="0" stroke="#1d4ed8" strokeWidth="1.2" />
              <line x1="0" y1="-8" x2="0" y2="8" stroke="#1d4ed8" strokeWidth="1.2" />
            </g>
            <circle cx="0" cy="0" r="3" fill="#0f172a" />
          </g>

          {/* Mini Helical Torsion Spring Detail Inset (top-right inside SVG) */}
          <g transform={`translate(${svgW - 196}, 16)`}>
            <rect
              x="0"
              y="0"
              width="180"
              height="68"
              rx="5"
              fill="#f8fafc"
              stroke="#e2e8f0"
              strokeWidth="1"
            />
            <text x="10" y="13" className="fill-slate-500 text-[9px] font-mono">
              Ressort ×{analysis.geometry.springCount} · Ø{analysis.geometry.wireDiameterMm} / Ø
              {analysis.geometry.innerDiameterMm}
            </text>
            {/* Shaft tube */}
            <line x1="8" y1="30" x2="172" y2="30" stroke="#94a3b8" strokeWidth="4" />
            {/* Stationary & winding cones */}
            <rect x="10" y="21" width="6" height="18" rx="1" fill="#334155" />
            <rect
              x={springStartX + springWidthVis}
              y="21"
              width="7"
              height="18"
              rx="1"
              fill="#1d4ed8"
            />
            {/* Coils */}
            <g transform="translate(0, 10)">
              <path
                d={springPathParts.join(' ')}
                fill="none"
                stroke="#1e293b"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
            </g>
            {/* Tension bar */}
            <text x="10" y="59" className="fill-slate-600 text-[9px] font-mono">
              Couple : {(currentSample?.springTorqueNm ?? 0).toFixed(1)} N·m ({Math.round(tensionRatio * 100)}%)
            </text>
          </g>

          {/* Bottom live legend strip inside schematic */}
          <text x={marginLeft} y={svgH - 10} className="fill-slate-500 text-[10px] font-mono">
            Poids suspendu : {(currentSample?.suspendedWeightKg ?? 0).toFixed(1)} kg · Rayon tambour :{' '}
            {(currentSample?.drumRadiusMm ?? drum.radiusFlatMm).toFixed(1)} mm · Effort poignée :{' '}
            {handleForceN >= 0 ? '+' : ''}
            {Math.round(handleForceN)} N ({handleStatusText})
          </text>
        </svg>
      </div>

      {/* Interactive Opening Scrubber Bar */}
      <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center justify-between sm:justify-start gap-3 shrink-0">
          <label
            htmlFor="door-opening-slider"
            className="text-xs font-medium text-slate-700 whitespace-nowrap"
          >
            Position porte
          </label>
          <span className="text-xs font-mono tabular-nums font-semibold text-blue-700 w-12">
            {Math.round(openingPct)} %
          </span>
        </div>

        <input
          id="door-opening-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          value={openingPct}
          onChange={(e) => onOpeningPctChange(Number(e.target.value))}
          className="precision-slider flex-1"
          aria-label="Pourcentage d'ouverture de la porte sectionnelle"
        />

        <div className="flex items-center gap-1.5 shrink-0">
          {[0, 25, 50, 75, 100].map((presetPct) => (
            <button
              key={presetPct}
              type="button"
              onClick={() => onOpeningPctChange(presetPct)}
              className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded border transition-colors whitespace-nowrap shrink-0 ${
                Math.round(openingPct) === presetPct
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              {presetPct}%
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
