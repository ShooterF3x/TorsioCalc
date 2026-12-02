import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  STANDARD_INNER_DIAMETERS_MM,
  STANDARD_WIRE_DIAMETERS_MM,
  STEEL_GRADES,
} from '../data/catalog';
import { convertSpringEquivalence } from '../engine/physics';
import { SteelGradeId } from '../types/spring';

export const ConvertWorkspace: React.FC = () => {
  // Broken / original spring parameters
  const [sourceWireMm, setSourceWireMm] = useState<number>(5.5);
  const [sourceInnerDiaMm, setSourceInnerDiaMm] = useState<number>(51);
  const [sourceLengthMm, setSourceLengthMm] = useState<number>(580);
  const [sourceCount, setSourceCount] = useState<number>(1);
  const [sourceGrade, setSourceGrade] = useState<SteelGradeId>('en10270_sm_galva');
  const [workingTurns, setWorkingTurns] = useState<number>(7.5);
  const [shaftDiameterMm, setShaftDiameterMm] = useState<number>(25.4);

  // Target substitute parameters
  const [targetWireMm, setTargetWireMm] = useState<number>(6.0);
  const [targetInnerDiaMm, setTargetInnerDiaMm] = useState<number>(51);
  const [targetCount, setTargetCount] = useState<number>(2);
  const [targetGrade, setTargetGrade] = useState<SteelGradeId>('en10270_sm_galva');

  const result = useMemo(
    () =>
      convertSpringEquivalence({
        sourceWireMm,
        sourceInnerDiaMm,
        sourceLengthMm,
        sourceCount,
        sourceGrade,
        workingTurns,
        shaftDiameterMm,
        targetWireMm,
        targetInnerDiaMm,
        targetCount,
        targetGrade,
      }),
    [
      sourceWireMm,
      sourceInnerDiaMm,
      sourceLengthMm,
      sourceCount,
      sourceGrade,
      workingTurns,
      shaftDiameterMm,
      targetWireMm,
      targetInnerDiaMm,
      targetCount,
      targetGrade,
    ]
  );

  // Quick automatic comparison table across common replacement wires for the chosen target ID & count
  const wireAlternatives = useMemo(() => {
    return STANDARD_WIRE_DIAMETERS_MM.filter((w) => w >= 4.5 && w <= 10.5)
      .map((w) => ({
        wire: w,
        conv: convertSpringEquivalence({
          sourceWireMm,
          sourceInnerDiaMm,
          sourceLengthMm,
          sourceCount,
          sourceGrade,
          workingTurns,
          shaftDiameterMm,
          targetWireMm: w,
          targetInnerDiaMm,
          targetCount,
          targetGrade,
        }),
      }))
      .filter((x) => x.conv.targetLengthMm >= 260 && x.conv.targetLengthMm <= 1650);
  }, [
    sourceWireMm,
    sourceInnerDiaMm,
    sourceLengthMm,
    sourceCount,
    sourceGrade,
    workingTurns,
    shaftDiameterMm,
    targetInnerDiaMm,
    targetCount,
    targetGrade,
  ]);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h2 className="text-lg font-bold text-slate-900">
          Conversion &amp; équivalence de ressorts (à raideur constante)
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Remplacer un ressort cassé ou hors stock par un autre diamètre de fil, un autre diamètre intérieur, ou convertir un montage 1 ressort en 2 ressorts en conservant exactement le même couple par tour.
        </p>
      </div>

      {/* Dual input panels: Source -> Target */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Source Spring */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Ressort d’origine (à remplacer)</h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {result.sourceTotalRateNm.toFixed(2)} N·m/tr total
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="conv-src-wire" className="block text-xs font-medium text-slate-600 mb-1">
                Fil d’origine d1 (mm)
              </label>
              <input
                id="conv-src-wire"
                type="number"
                min={3.5}
                max={14}
                step={0.05}
                value={sourceWireMm}
                onChange={(e) => setSourceWireMm(Math.max(3.5, Number(e.target.value) || 5))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="conv-src-id" className="block text-xs font-medium text-slate-600 mb-1">
                Ø Intérieur Di1 (mm)
              </label>
              <select
                id="conv-src-id"
                value={sourceInnerDiaMm}
                onChange={(e) => setSourceInnerDiaMm(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              >
                {STANDARD_INNER_DIAMETERS_MM.map((di) => (
                  <option key={di} value={di}>
                    Ø {di} mm
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="conv-src-len" className="block text-xs font-medium text-slate-600 mb-1">
                Longueur libre L0 (mm)
              </label>
              <input
                id="conv-src-len"
                type="number"
                min={200}
                max={2000}
                step={5}
                value={sourceLengthMm}
                onChange={(e) => setSourceLengthMm(Math.max(200, Number(e.target.value) || 500))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="conv-src-cnt" className="block text-xs font-medium text-slate-600 mb-1">
                Nombre d’origine
              </label>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-md">
                {[1, 2, 3, 4].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSourceCount(c)}
                    className={`py-1.5 text-xs font-mono font-semibold rounded ${
                      sourceCount === c
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="conv-turns" className="block text-xs font-medium text-slate-600 mb-1">
                Tours de tension (fermée)
              </label>
              <input
                id="conv-turns"
                type="number"
                min={4}
                max={18}
                step={0.25}
                value={workingTurns}
                onChange={(e) => setWorkingTurns(Math.max(3, Number(e.target.value) || 7.5))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="conv-src-grade" className="block text-xs font-medium text-slate-600 mb-1">
                Acier d’origine
              </label>
              <select
                id="conv-src-grade"
                value={sourceGrade}
                onChange={(e) => setSourceGrade(e.target.value as SteelGradeId)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
              >
                {Object.values(STEEL_GRADES).map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.standard}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs font-mono tabular-nums text-slate-600">
            <div>
              Raideur unitaire : <strong className="text-slate-900">{result.sourceRateNm.toFixed(2)} N·m/tr</strong>
            </div>
            <div>
              IPPT : <strong className="text-slate-900">{result.sourceIppt.toFixed(1)} lb·in/tr</strong>
            </div>
            <div>
              Cycles estimés : <strong className="text-slate-900">{result.sourceCycles.toLocaleString('fr-FR')}</strong>
            </div>
            <div>
              Travail : <strong className="text-slate-900">{result.sourceStressPct.toFixed(1)} % Rm</strong>
            </div>
          </div>
        </div>

        {/* Center directional indicator */}
        <div className="lg:col-span-2 flex flex-col items-center justify-center py-2">
          <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-blue-700">
            <ArrowRight className="w-5 h-5 lg:rotate-0 rotate-90" />
          </div>
          <div className="mt-2 text-center">
            <div className="text-[11px] font-medium text-slate-500">Raideur conservée</div>
            <div className="text-xs font-mono font-semibold tabular-nums text-slate-900">
              {result.sourceTotalRateNm.toFixed(2)} N·m/tr
            </div>
          </div>
        </div>

        {/* Target Replacement Spring */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Ressort de remplacement souhaité</h3>
            <span className="text-xs font-mono tabular-nums text-blue-700 font-semibold">
              L0 = {result.targetLengthMm} mm
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="conv-tgt-wire" className="block text-xs font-medium text-slate-600 mb-1">
                Nouveau fil d2 (mm)
              </label>
              <select
                id="conv-tgt-wire"
                value={targetWireMm}
                onChange={(e) => setTargetWireMm(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              >
                {STANDARD_WIRE_DIAMETERS_MM.map((w) => (
                  <option key={w} value={w}>
                    Ø {w.toFixed(2)} mm
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="conv-tgt-id" className="block text-xs font-medium text-slate-600 mb-1">
                Nouveau Ø Int. Di2 (mm)
              </label>
              <select
                id="conv-tgt-id"
                value={targetInnerDiaMm}
                onChange={(e) => setTargetInnerDiaMm(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              >
                {STANDARD_INNER_DIAMETERS_MM.map((di) => (
                  <option key={di} value={di}>
                    Ø {di} mm
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">Nouveau nombre</span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-md">
                {[1, 2, 3, 4].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTargetCount(c)}
                    className={`py-1.5 text-xs font-mono font-semibold rounded ${
                      targetCount === c
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="conv-tgt-grade" className="block text-xs font-medium text-slate-600 mb-1">
                Nuance d’acier
              </label>
              <select
                id="conv-tgt-grade"
                value={targetGrade}
                onChange={(e) => setTargetGrade(e.target.value as SteelGradeId)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
              >
                {Object.values(STEEL_GRADES).map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.standard}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="conv-shaft" className="block text-xs font-medium text-slate-600 mb-1">
              Diamètre arbre existant
            </label>
            <select
              id="conv-shaft"
              value={shaftDiameterMm}
              onChange={(e) => setShaftDiameterMm(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
            >
              <option value={25.4}>Ø 25,4 mm (1&quot;)</option>
              <option value={31.75}>Ø 31,75 mm (1¼&quot;)</option>
            </select>
          </div>

          {/* Calculated Equivalence Summary Box */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">Longueur de coupe L0</span>
              <span className="text-lg font-mono font-bold tabular-nums text-blue-700">
                {targetCount} × Ø{targetWireMm.toFixed(2)} × Ø{targetInnerDiaMm} × {result.targetLengthMm} mm
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums text-slate-600 pt-2 border-t border-slate-200">
              <div>
                Durée de vie :{' '}
                <strong className="text-emerald-700">
                  {result.targetCycles.toLocaleString('fr-FR')} cycles
                </strong>
              </div>
              <div>
                Gain cycles :{' '}
                <strong className={result.cycleGainFactor >= 1 ? 'text-emerald-700' : 'text-amber-700'}>
                  ×{result.cycleGainFactor.toFixed(2)}
                </strong>
              </div>
              <div>
                Tendue : <strong className="text-slate-900">{Math.round(result.targetWoundLengthMm)} mm</strong>
              </div>
              <div>
                Jeu arbre : <strong className="text-slate-900">{result.shaftClearanceMm.toFixed(1)} mm</strong>
              </div>
            </div>
          </div>

          {result.warnings.length > 0 ? (
            <div className="space-y-1.5">
              {result.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-amber-800">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-600" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Conversion mécaniquement validée · mêmes tours de tension ({workingTurns} tr)</span>
            </div>
          )}
        </div>
      </div>

      {/* Automatic Equivalence Matrix across Standard Wires */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Tableau d’équivalence directe ({targetCount} ressort{targetCount > 1 ? 's' : ''} · Ø Int. {targetInnerDiaMm} mm)
            </h3>
            <p className="text-xs text-slate-500">
              Cliquer sur un fil disponible en stock pour sélectionner instantanément sa longueur de coupe
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Couple cible : {result.sourceTotalRateNm.toFixed(2)} N·m/tr
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-medium text-slate-500">
                <th className="py-2.5 px-3">Fil d2</th>
                <th className="py-2.5 px-3">Long. coupe L0</th>
                <th className="py-2.5 px-3">Long. tendue</th>
                <th className="py-2.5 px-3">Spires</th>
                <th className="py-2.5 px-3">Travail Rm</th>
                <th className="py-2.5 px-3">Cycles estimés</th>
                <th className="py-2.5 px-3">Gain vs origine</th>
                <th className="py-2.5 px-3">Jeu arbre</th>
                <th className="py-2.5 px-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-mono tabular-nums">
              {wireAlternatives.map(({ wire, conv }) => {
                const isSelected = Math.abs(wire - targetWireMm) < 0.01;
                return (
                  <tr
                    key={wire}
                    onClick={() => setTargetWireMm(wire)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/80 text-slate-900' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {isSelected ? '▸ ' : ''}Ø {wire.toFixed(2)} mm
                    </td>
                    <td className="py-2.5 px-3 font-semibold">{conv.targetLengthMm} mm</td>
                    <td className="py-2.5 px-3 text-slate-500">{Math.round(conv.targetWoundLengthMm)} mm</td>
                    <td className="py-2.5 px-3">{conv.targetActiveCoils.toFixed(1)}</td>
                    <td className="py-2.5 px-3">{conv.targetStressPct.toFixed(1)} %</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {conv.targetCycles.toLocaleString('fr-FR')}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-semibold ${
                        conv.cycleGainFactor >= 1.15
                          ? 'text-emerald-700'
                          : conv.cycleGainFactor < 0.9
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      ×{conv.cycleGainFactor.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3">{conv.shaftClearanceMm.toFixed(1)} mm</td>
                    <td className="py-2.5 px-3 font-sans">
                      {conv.feasible ? (
                        <span className="text-emerald-700 font-medium">Valide</span>
                      ) : (
                        <span className="text-amber-700 font-medium">Vigilance</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
