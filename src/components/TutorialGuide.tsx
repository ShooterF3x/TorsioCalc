import React from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Info } from 'lucide-react';
import { DOOR_PRESETS } from '../data/catalog';
import { DoorInput } from '../types/spring';

interface TutorialGuideProps {
  onLoadScenario: (input: DoorInput, targetTab?: 'sizing' | 'verify') => void;
}

export const TutorialGuide: React.FC<TutorialGuideProps> = ({ onLoadScenario }) => {
  const residentialPreset = DOOR_PRESETS.find((p) => p.id === 'res_single')!.input;
  const highLiftPreset = DOOR_PRESETS.find((p) => p.id === 'ind_highlift')!.input;
  const verticalPreset = DOOR_PRESETS.find((p) => p.id === 'ind_vertical')!.input;

  // Demonstrative counter-example: flat drum mistakenly mounted on a vertical lift door
  const verticalFlatCounterExample: DoorInput = {
    ...verticalPreset,
    drumId: 'tcn120',
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Tutoriel pas à pas &amp; explication des choix techniques
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            Méthode complète pour dimensionner un ressort de torsion de porte sectionnelle, comprendre le rôle exact des tambours cylindriques, semi-coniques et coniques (gamme GTP Web / Flexiforce) et éviter les erreurs d’équilibrage sur chantier.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onLoadScenario(residentialPreset, 'sizing')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          Ouvrir un exemple guidé
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* PART 1: 5-Step Field Workflow */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-blue-700" />
          <h3 className="text-base font-bold text-slate-900">
            01. Tutoriel : dimensionner une porte en 5 étapes
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {[
            {
              step: 'Étape 1',
              title: 'Relever baie & masse réelle',
              body: 'Mesurer la largeur et la hauteur de passage (mm). Peser la porte (pèse-personne sous le panneau bas, ressorts détendus) ou utiliser l’estimateur intégré selon le type de panneau (40, 60 ou 80 mm, hublots, portillon).',
              actionLabel: 'Tester porte 2400 × 2125',
              onClick: () => onLoadScenario(residentialPreset, 'sizing'),
            },
            {
              step: 'Étape 2',
              title: 'Identifier la trajectoire',
              body: 'Observer la retombée de linteau : rails horizontaux au ras du linteau (Standard / Linteau réduit), remontée verticale partielle (Levée haute HL), ou montée 100 % droite le long du mur (Levée verticale).',
              actionLabel: 'Tester levée haute (HL)',
              onClick: () => onLoadScenario(highLiftPreset, 'sizing'),
            },
            {
              step: 'Étape 3',
              title: 'Valider le tambour',
              body: 'Le profil du tambour doit correspondre exactement à la levée : cylindrique (TCN) en standard, semi-conique (TLV) en levée haute, et conique intégral (TPV) en levée verticale.',
              actionLabel: 'Tester levée verticale (TPV)',
              onClick: () => onLoadScenario(verticalPreset, 'sizing'),
            },
            {
              step: 'Étape 4',
              title: 'Choisir cycles & géométrie',
              body: 'Sélectionner 2 ressorts par défaut (sécurité et symétrie), viser 25 000 cycles en résidentiel ou 50 000+ en industriel, puis comparer les fils normalisés proposés dans le tableau.',
              actionLabel: 'Vérifier un ressort existant',
              onClick: () => onLoadScenario(residentialPreset, 'verify'),
            },
            {
              step: 'Étape 5',
              title: 'Contrôler & régler la pose',
              body: 'Vérifier le jeu sur arbre tendu (≥ 6 mm), l’encombrement total avec allongement (+T×d), la courbe d’effort EN 12604 (≤ 150 N / 260 N), puis exporter la fiche de tension en quarts de tour.',
              actionLabel: null,
              onClick: null,
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono font-semibold text-blue-700">
                  {item.step}
                </div>
                <h4 className="text-sm font-semibold text-slate-900">{item.title}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{item.body}</p>
              </div>
              {item.actionLabel && item.onClick && (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="text-left inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 pt-2 border-t border-slate-100"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="w-3 h-3 shrink-0" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* PART 2: Deep Dive on Cable Drums (GTP Web / Flexiforce) */}
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            02. Bien choisir son tambour : cylindrique, semi-conique ou conique ?
          </h3>
          <p className="text-xs text-slate-600 mt-1 max-w-3xl">
            Un ressort de torsion fournit un couple qui diminue linéairement lorsqu’il se détend pendant l’ouverture. Le rôle du tambour est d’adapter le bras de levier (rayon d’enroulement R) à l’évolution réelle du poids suspendu.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Flat cylindrical drum */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 bg-slate-50/70">
              <div className="text-[11px] font-mono text-slate-500">
                Levée normale &amp; linteau réduit · Gamme GTP TCN
              </div>
              <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                Tambour cylindrique (plat)
              </h4>
            </div>

            {/* Technical Profile SVG */}
            <div className="px-4 pt-4">
              <svg
                viewBox="0 0 240 100"
                className="w-full h-[96px] bg-slate-50 border border-slate-200 rounded"
                role="img"
                aria-label="Profil en coupe d'un tambour cylindrique plat"
              >
                <line x1="12" y1="50" x2="228" y2="50" stroke="#94a3b8" strokeWidth="4" />
                {/* Cylindrical drum body */}
                <rect x="65" y="24" width="110" height="52" rx="2" fill="#e2e8f0" stroke="#334155" strokeWidth="1.5" />
                {/* Parallel cable grooves */}
                {[78, 92, 106, 120, 134, 148, 162].map((x) => (
                  <line key={x} x1={x} y1="24" x2={x} y2="76" stroke="#64748b" strokeWidth="1" />
                ))}
                {/* Constant radius annotation */}
                <line x1="120" y1="50" x2="120" y2="24" stroke="#1d4ed8" strokeWidth="1.8" />
                <text x="120" y="92" textAnchor="middle" className="fill-slate-600 text-[9px] font-mono">
                  Rayon R constant (TCN080 / TCN120 / TCN180)
                </text>
              </svg>
            </div>

            <div className="p-4 text-xs text-slate-600 space-y-2.5 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <p>
                  <strong className="text-slate-900">Principe physique :</strong> Dès le début de l’ouverture, les panneaux basculent sur les rails horizontaux. Le poids suspendu diminue linéairement en même temps que le couple du ressort : un rayon constant suffit donc.
                </p>
                <p className="font-mono text-[11px] text-slate-700 bg-slate-50 p-2 rounded border border-slate-200">
                  TCN080 (Ø84 · H≤2,84m) · TCN120 (Ø124 · H≤3,68m) · TCN180 (Ø158 · H≤5,57m) · TCN320 (Ø226 · H≤10m)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLoadScenario(residentialPreset, 'sizing')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 pt-2 border-t border-slate-100"
              >
                Voir la courbe sur levée standard
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Card 2: Semi-conical drum */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 bg-slate-50/70">
              <div className="text-[11px] font-mono text-slate-500">
                Levée haute (High-Lift) · Gamme GTP TLV
              </div>
              <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                Tambour semi-conique (mixte)
              </h4>
            </div>

            <div className="px-4 pt-4">
              <svg
                viewBox="0 0 240 100"
                className="w-full h-[96px] bg-slate-50 border border-slate-200 rounded"
                role="img"
                aria-label="Profil en coupe d'un tambour semi-conique pour levée haute"
              >
                <line x1="12" y1="50" x2="228" y2="50" stroke="#94a3b8" strokeWidth="4" />
                {/* Conical ramp + cylindrical flat section */}
                <polygon
                  points="52,14 114,28 188,28 188,72 114,72 52,86"
                  fill="#e2e8f0"
                  stroke="#334155"
                  strokeWidth="1.5"
                />
                <line x1="114" y1="28" x2="114" y2="72" stroke="#1d4ed8" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x="82" y="21" textAnchor="middle" className="fill-blue-700 text-[8px] font-mono font-semibold">
                  Cône (HL)
                </text>
                <text x="152" y="23" textAnchor="middle" className="fill-slate-600 text-[8px] font-mono">
                  Plat (horiz.)
                </text>
                <text x="120" y="94" textAnchor="middle" className="fill-slate-600 text-[9px] font-mono">
                  R_max → R_plat (TLV188 / TLV238 / TLV280)
                </text>
              </svg>
            </div>

            <div className="p-4 text-xs text-slate-600 space-y-2.5 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <p>
                  <strong className="text-slate-900">Principe physique :</strong> Pendant la phase verticale de levée haute (HL), le poids reste constant alors que le ressort se détend : le câble descend la <em>rampe conique</em> (R_max → R_plat) pour maintenir la traction. Ensuite, il passe sur la gorge plate pendant le refoulement horizontal.
                </p>
                <p className="font-mono text-[11px] text-slate-700 bg-slate-50 p-2 rounded border border-slate-200">
                  TLV188 (HL≤1,38m) · TLV238 (HL≤3,06m) · TLV280 (HL≤4,10m)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLoadScenario(highLiftPreset, 'sizing')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 pt-2 border-t border-slate-100"
              >
                Voir la courbe sur levée haute
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Card 3: Full conical drum */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 bg-slate-50/70">
              <div className="text-[11px] font-mono text-blue-700 font-medium">
                Levée verticale intégrale · Gamme GTP TPV
              </div>
              <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                Tambour conique intégral
              </h4>
            </div>

            <div className="px-4 pt-4">
              <svg
                viewBox="0 0 240 100"
                className="w-full h-[96px] bg-slate-50 border border-slate-200 rounded"
                role="img"
                aria-label="Profil en coupe d'un tambour conique intégral pour levée verticale"
              >
                <line x1="12" y1="50" x2="228" y2="50" stroke="#94a3b8" strokeWidth="4" />
                {/* Full conical drum profile */}
                <polygon
                  points="48,10 192,31 192,69 48,90"
                  fill="#dbeafe"
                  stroke="#1d4ed8"
                  strokeWidth="1.5"
                />
                {/* Spiral groove markers */}
                {[68, 88, 108, 128, 148, 168].map((x) => {
                  const frac = (x - 48) / (192 - 48);
                  const yTop = 10 + frac * 21;
                  const yBot = 90 - frac * 21;
                  return <line key={x} x1={x} y1={yTop} x2={x} y2={yBot} stroke="#2563eb" strokeWidth="0.9" opacity="0.65" />;
                })}
                <text x="58" y="8" className="fill-blue-800 text-[8px] font-mono font-semibold">
                  Fermée (R_max)
                </text>
                <text x="150" y="25" className="fill-slate-700 text-[8px] font-mono">
                  Ouverte (R_min)
                </text>
                <text x="120" y="96" textAnchor="middle" className="fill-slate-600 text-[9px] font-mono">
                  TPV218 (H≤3,3m) · TPV284 (H≤5,95m) · TPV348 (H≤8,5m)
                </text>
              </svg>
            </div>

            <div className="p-4 text-xs text-slate-600 space-y-2.5 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <p>
                  <strong className="text-slate-900">Pourquoi c’est indispensable en levée verticale :</strong> Le tablier ne bascule jamais à l’horizontale ; 100 % du poids reste suspendu du sol jusqu’en haut. Comme le ressort perd du couple en s’ouvrant, le câble s’enroule du grand rayon (R_max, porte fermée) vers le petit rayon (R_min, porte ouverte) afin que <span className="font-mono text-slate-900">F = M(h)/R(h)</span> reste constant !
                </p>
                <p className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded border border-amber-200">
                  <strong>Attention au surdimensionnement :</strong> Ne pas poser un TPV284 ou TPV348 sur une porte basse de 2,8 m — choisir le TPV218 pour exploiter toute la pente du cône.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onLoadScenario(verticalPreset, 'sizing')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                >
                  Tester avec TPV218
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onLoadScenario(verticalFlatCounterExample, 'sizing')}
                  className="text-xs font-medium text-red-700 hover:text-red-800 underline underline-offset-2"
                >
                  Voir l’erreur (tambour plat)
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PART 3: Detailed Explanations of All Engineering Choices */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-700" />
          <h3 className="text-base font-bold text-slate-900">
            03. Explication détaillée de chaque paramètre de calcul
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
            <h4 className="text-sm font-semibold text-slate-900">
              Nombre de ressorts (1, 2, 3 ou 4)
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Le montage à <strong className="text-slate-900">2 ressorts</strong> est le standard recommandé : il répartit le couple de façon symétrique sur l’arbre, réduit l’usure des paliers et divise par deux le risque en cas de rupture (le second ressort retient partiellement le tablier en complément du parachute).
            </p>
            <ul className="text-xs text-slate-600 space-y-1 pt-1">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 mt-0.5 shrink-0" />
                <span><strong>1 ressort :</strong> réservé aux petites portes légères (&lt; 90 kg) ou contraintes de budget/place.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 mt-0.5 shrink-0" />
                <span><strong>3 ou 4 ressorts :</strong> indispensable sur les grandes portes industrielles lourdes (&gt; 300 kg) ou très haute endurance (100 000 cycles) lorsque 2 ressorts dépasseraient le couple admissible ou la largeur disponible.</span>
              </li>
            </ul>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
            <h4 className="text-sm font-semibold text-slate-900">
              Diamètre intérieur (Ø 51, 67, 95 ou 152 mm)
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Le diamètre intérieur conditionne à la fois l’<strong className="text-slate-900">encombrement</strong> (hauteur de linteau), le <strong className="text-slate-900">jeu autour de l’arbre</strong> lors de la contraction à la tension, et le facteur de contrainte interne (indice d’enroulement <span className="font-mono">c = Dm/d</span>).
            </p>
            <ul className="text-xs text-slate-600 space-y-1 pt-1">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 mt-0.5 shrink-0" />
                <span><strong>Ø 51 mm (2&quot;) :</strong> standard résidentiel (fils de 4,5 à 6,5 mm) sur arbre Ø 25,4 mm.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 mt-0.5 shrink-0" />
                <span><strong>Ø 67 mm (2⅝&quot;) &amp; Ø 95 mm (3¾&quot;) :</strong> résidentiel lourd et industriel (fils de 6,5 à 10 mm). Réduit la contrainte de courbure et augmente nettement la durée de vie.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 mt-0.5 shrink-0" />
                <span><strong>Ø 152 mm (6&quot;) :</strong> portes industrielles très lourdes (fils 9,5 à 12 mm), souvent sur arbre Ø 31,75 mm.</span>
              </li>
            </ul>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
            <h4 className="text-sm font-semibold text-slate-900">
              Durée de vie en cycles (15 000 à 100 000)
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Un cycle correspond à 1 ouverture + 1 fermeture. En fatigue des ressorts (courbe de Wöhler), la durée de vie est extrêmement sensible au taux de contrainte <span className="font-mono">σ_max / Rm</span> : passer au diamètre de fil juste supérieur (avec un ressort légèrement plus long pour garder la même raideur) double souvent le nombre de cycles pour un surcoût minime.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-mono text-slate-700">
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                15 000 cycles ≈ 4 ouv/j · 10 ans
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                25 000 cycles ≈ 7 ouv/j · 10 ans
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                50 000 cycles ≈ 15 ouv/j · 9 ans
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                100 000 cycles ≈ 30 ouv/j · 9 ans
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
            <h4 className="text-sm font-semibold text-slate-900">
              Nuance d’acier, pré-tension &amp; norme EN 12604
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              L’acier <strong className="text-slate-900">EN 10270-1 SM galvanisé</strong> couvre 80 % des portes européennes et résiste à la corrosion. La classe <strong className="text-slate-900">SH (haute résistance)</strong> possède une limite Rm supérieure d’environ 10 %, utile quand la place sur l’arbre est comptée.
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              La <strong className="text-slate-900">pré-tension porte ouverte</strong> (typiquement 0,50 à 1,00 tour) garantit que les câbles restent tendus dans les gorges du tambour lorsque la porte est totalement ouverte, évitant le déraillement de câble. La norme <strong className="text-slate-900">EN 12604</strong> impose un effort manuel maximal de 150 N (résidentiel) et 260 N (industriel) sur toute la course.
            </p>
          </div>

          <div className="md:col-span-2 bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <h4 className="text-sm font-semibold text-slate-900">
                Taux d’usure &amp; retensions cumulées lors des maintenances (ΔT)
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Un tassement initial d’environ <strong className="text-slate-900">+¼ tour (0,25 tr)</strong> est normal pendant le rodage. Au-delà, chaque quart de tour rajouté pour rééquilibrer la porte traduit un fluage plastique progressif de l’acier : autour de <strong className="text-slate-900">+1,0 à +1,5 tour cumulé</strong> (≈ 14 % de la tension initiale T0), le ressort approche de la rupture en fatigue et ne doit plus être retendu.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onLoadScenario(residentialPreset, 'verify')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Ouvrir le suivi d’usure
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
