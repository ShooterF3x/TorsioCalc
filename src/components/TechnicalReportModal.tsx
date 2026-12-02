import React, { useState } from 'react';
import { Check, Copy, Download, Printer, X } from 'lucide-react';
import { STEEL_GRADES } from '../data/catalog';
import { getDrumById } from '../engine/physics';
import { DoorInput, SpringAnalysis } from '../types/spring';

interface TechnicalReportModalProps {
  door: DoorInput;
  analysis: SpringAnalysis;
  onClose: () => void;
}

const LIFT_NAMES: Record<DoorInput['liftType'], string> = {
  standard: 'Levée standard',
  low_headroom: 'Linteau réduit',
  high_lift: 'Levée haute (High-Lift)',
  vertical: 'Levée verticale',
};

export const TechnicalReportModal: React.FC<TechnicalReportModalProps> = ({
  door,
  analysis,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const drum = getDrumById(door.drumId);
  const grade = STEEL_GRADES[analysis.geometry.steelGrade];
  const dateStr = new Date().toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const plainSummary = [
    `FICHE DE CALCUL RESSORTS DE TORSION — TorsioCalc (${dateStr})`,
    `--------------------------------------------------------------`,
    `PORTE SECTIONNELLE`,
    `Dimensions baie : ${door.widthMm} x ${door.heightMm} mm`,
    `Masse tablier   : ${door.weightKg} kg (${door.panelCount} panneaux)`,
    `Type de levée   : ${LIFT_NAMES[door.liftType]}${door.liftType === 'high_lift' ? ` (HL ${door.highLiftMm} mm)` : ''}`,
    `Tambour         : ${drum.code} (${drum.name})`,
    `Arbre torsion   : Ø ${door.shaftDiameterMm} mm`,
    ``,
    `SPECIFICATION RESSORTS A COMMANDER / POSER`,
    `Quantité        : ${analysis.geometry.springCount} ressort(s)`,
    `Cotes ressort   : Fil Ø${analysis.geometry.wireDiameterMm.toFixed(2)} mm x ØInt ${analysis.geometry.innerDiameterMm} mm x L0 ${analysis.geometry.lengthFreeMm} mm`,
    `Nuance acier    : ${grade.name}`,
    `Spires actives  : ${analysis.activeCoils.toFixed(1)} spires`,
    `Raideur (k)     : ${analysis.ratePerTurnNm.toFixed(2)} N·m/tour (${analysis.ipptLbIn.toFixed(1)} IPPT)`,
    ``,
    `REGLAGE DE POSE (PORTE FERMEE)`,
    `Tension totale  : ${analysis.totalWindingTurns.toFixed(2)} tours (${analysis.quarterTurns} quarts de tour)`,
    `Course utile    : ${analysis.activeTurnsTravel.toFixed(2)} tours (pré-tension haut : ${analysis.preTensionTurns.toFixed(2)} tr)`,
    `Longueur tendue : ${Math.round(analysis.woundLengthMm)} mm (+${Math.round(analysis.lengthGrowthMm)} mm d'allongement)`,
    `Ø Int. tendu    : ${analysis.woundInnerDiameterMm.toFixed(1)} mm (jeu arbre : ${analysis.shaftClearanceMm.toFixed(1)} mm)`,
    ``,
    `VERIFICATION MECANIQUE & EN 12604`,
    `Durée de vie    : ${analysis.estimatedCycles.toLocaleString('fr-FR')} cycles estimés`,
    `Contrainte max  : ${Math.round(analysis.maxStressMPa)} MPa (${analysis.stressRatioPct.toFixed(1)}% de Rm)`,
    `Effort max main : ${Math.round(analysis.maxAbsHandleForceN)} N (${analysis.maxAbsHandleForceKg.toFixed(1)} kg) — ${analysis.en12604Compliant ? 'CONFORME' : 'HORS LIMITE'} EN 12604`,
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainSummary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard denied in sandbox
    }
  };

  const handleDownloadCsv = () => {
    const rows = [
      ['Parametre', 'Valeur', 'Unite'],
      ['Largeur baie', String(door.widthMm), 'mm'],
      ['Hauteur baie', String(door.heightMm), 'mm'],
      ['Masse tablier', String(door.weightKg), 'kg'],
      ['Type de levee', LIFT_NAMES[door.liftType], ''],
      ['Tambour', drum.code, ''],
      ['Nombre de ressorts', String(analysis.geometry.springCount), 'pcs'],
      ['Diametre de fil d', analysis.geometry.wireDiameterMm.toFixed(2), 'mm'],
      ['Diametre interieur Di', String(analysis.geometry.innerDiameterMm), 'mm'],
      ['Longueur libre L0', String(analysis.geometry.lengthFreeMm), 'mm'],
      ['Longueur tendue', String(Math.round(analysis.woundLengthMm)), 'mm'],
      ['Jeu sur arbre tendu', analysis.shaftClearanceMm.toFixed(1), 'mm'],
      ['Raideur unitaire', analysis.ratePerTurnNm.toFixed(3), 'Nm/tour'],
      ['IPPT', analysis.ipptLbIn.toFixed(2), 'lb.in/tour'],
      ['Tours tension fermee', analysis.totalWindingTurns.toFixed(2), 'tours'],
      ['Quarts de tour', String(analysis.quarterTurns), '1/4 tour'],
      ['Pre-tension ouverte', analysis.preTensionTurns.toFixed(2), 'tours'],
      ['Contrainte maximale', String(Math.round(analysis.maxStressMPa)), 'MPa'],
      ['Taux travail Rm', analysis.stressRatioPct.toFixed(1), '%'],
      ['Duree de vie estimee', String(analysis.estimatedCycles), 'cycles'],
      ['Effort manuel maximal', String(Math.round(analysis.maxAbsHandleForceN)), 'N'],
      ['Conformite EN 12604', analysis.en12604Compliant ? 'Conforme' : 'Non conforme', ''],
    ];

    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fiche-ressorts-${door.widthMm}x${door.heightMm}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full shadow-lg overflow-hidden my-auto">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 no-print">
          <div>
            <h2 id="report-modal-title" className="text-base font-bold text-slate-900">
              Fiche technique de calcul &amp; réglage
            </h2>
            <p className="text-xs text-slate-500">
              Prête pour commande fournisseur ou feuille de pose chantier · {dateStr}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors"
            aria-label="Fermer la fiche technique"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Document Body */}
        <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Primary order callout */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500">Spécification ressort à commander</div>
              <div className="text-lg font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                {analysis.geometry.springCount} × Ø{analysis.geometry.wireDiameterMm.toFixed(2)} × Ø
                {analysis.geometry.innerDiameterMm} × L{analysis.geometry.lengthFreeMm} mm
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                {grade.name} · {analysis.geometry.springCount === 2 ? '1 Enroulement Droite + 1 Enroulement Gauche' : `${analysis.geometry.springCount} ressort(s)`}
              </div>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-xs text-slate-500">Tension initiale</div>
              <div className="text-xl font-bold text-blue-700">
                {analysis.totalWindingTurns.toFixed(2)} tr
              </div>
              <div className="text-xs text-slate-600">
                ({analysis.quarterTurns} quarts de tour)
              </div>
            </div>
          </div>

          {/* Structured 2-column specification table */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="border border-slate-200 rounded-md overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 font-semibold text-slate-900">
                Données de la porte
              </div>
              <dl className="divide-y divide-slate-100 font-mono tabular-nums">
                <div className="px-3 py-2 flex justify-between">
                  <dt className="font-sans text-slate-500">Dimensions baie</dt>
                  <dd className="text-slate-900">{door.widthMm} × {door.heightMm} mm</dd>
                </div>
                <div className="px-3 py-2 flex justify-between">
                  <dt className="font-sans text-slate-500">Masse totale</dt>
                  <dd className="text-slate-900">{door.weightKg} kg</dd>
                </div>
                <div className="px-3 py-2 flex justify-between">
                  <dt className="font-sans text-slate-500">Type de levée</dt>
                  <dd className="font-sans text-slate-900">{LIFT_NAMES[door.liftType]}</dd>
                </div>
                <div className="px-3 py-2 flex justify-between">
                  <dt className="font-sans text-slate-500">Tambour</dt>
                  <dd className="text-slate-900">{drum.code} ({drum.flexiforceRef})</dd>
                </div>
                <div className="px-3 py-2 flex justify-between">
                  <dt className="font-sans text-slate-500">Arbre de torsion</dt>
                  <dd className="text-slate-900">Ø {door.shaftDiameterMm} mm</dd>
                </div>
              </dl>
            </div>

            <div className="border border-slate-200 rounded-md overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 font-semibold text-slate-900">
                Contrôles mécaniques
              </div>
              <dl className="divide-y divide-slate-100 font-mono tabular-nums">
                <div className="px-3 py-2 flex justify-between">
                  <dt className="font-sans text-slate-500">Raideur unitaire</dt>
                  <dd className="text-slate-900">{analysis.ratePerTurnNm.toFixed(2)} N·m/tr</dd>
                </div>
                <div className="px-3 py-2 flex justify-between">
                  <dt className="font-sans text-slate-500">Longueur tendue</dt>
                  <dd className="text-slate-900">{Math.round(analysis.woundLengthMm)} mm</dd>
                </div>
                <div className="px-3 py-2 flex justify-between">
                  <dt className="font-sans text-slate-500">Jeu arbre tendu</dt>
                  <dd className="text-slate-900">{analysis.shaftClearanceMm.toFixed(1)} mm</dd>
                </div>
                <div className="px-3 py-2 flex justify-between">
                  <dt className="font-sans text-slate-500">Endurance estimée</dt>
                  <dd className="text-slate-900">{analysis.estimatedCycles.toLocaleString('fr-FR')} cycles</dd>
                </div>
                <div className="px-3 py-2 flex justify-between">
                  <dt className="font-sans text-slate-500">Effort manuel max</dt>
                  <dd className={analysis.en12604Compliant ? 'text-emerald-700' : 'text-red-700'}>
                    {Math.round(analysis.maxAbsHandleForceN)} N ({analysis.en12604Compliant ? 'EN 12604 OK' : 'Hors norme'})
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Résumé copié' : 'Copier le résumé'}
            </button>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Exporter CSV
            </button>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimer la fiche
          </button>
        </div>
      </div>
    </div>
  );
};
