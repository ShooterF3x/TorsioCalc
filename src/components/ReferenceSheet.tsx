import React from 'react';
import {
  DRUM_CATALOG,
  STANDARD_WIRE_DIAMETERS_MM,
  STEEL_GRADES,
} from '../data/catalog';
import { getTensileStrengthMPa } from '../engine/physics';

export const ReferenceSheet: React.FC = () => {
  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-slate-200">
        <h2 className="text-lg font-bold text-slate-900">
          Abaques techniques, tambours &amp; règles de pose
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Données métallurgiques EN 10270-1, caractéristiques des tambours d’enroulement, sens d’enroulement des ressorts et rappels de sécurité.
        </p>
      </div>

      {/* Section 1: Winding Direction Visual Guide & Field Safety */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Sens d’enroulement &amp; positionnement sur l’arbre
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Vue depuis l’intérieur du garage face à la porte fermée. Un ressort de torsion doit toujours être tendu dans le sens qui{' '}
            <strong className="text-slate-900">referme ses spires</strong> (réduction du diamètre intérieur et allongement axial).
          </p>

          <svg
            viewBox="0 0 460 150"
            className="w-full h-[145px] bg-slate-50 border border-slate-200 rounded-md"
            role="img"
            aria-label="Schéma d'identification des ressorts gauche et droit sur l'arbre de torsion"
          >
            {/* Torsion shaft */}
            <line x1="20" y1="72" x2="440" y2="72" stroke="#64748b" strokeWidth="6" />
            {/* Center bearing plate */}
            <rect x="223" y="34" width="14" height="76" rx="2" fill="#334155" />
            <text x="230" y="24" textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
              Palier central
            </text>

            {/* Left side spring (Right-hand wound, positioned on LEFT of bracket) */}
            <rect x="208" y="54" width="12" height="36" rx="1" fill="#475569" />
            <rect x="74" y="54" width="12" height="36" rx="1" fill="#dc2626" />
            <path
              d="M 88 54 L 100 90 L 112 54 L 124 90 L 136 54 L 148 90 L 160 54 L 172 90 L 184 54 L 196 90 L 208 54"
              fill="none"
              stroke="#1e293b"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <text x="142" y="114" textAnchor="middle" className="fill-slate-900 text-[10px] font-semibold">
              Côté GAUCHE (vue intérieure)
            </text>
            <text x="142" y="128" textAnchor="middle" className="fill-slate-600 text-[9px] font-mono">
              Enroulement DROITE (RH) · Cône rouge/noir
            </text>

            {/* Right side spring (Left-hand wound, positioned on RIGHT of bracket) */}
            <rect x="240" y="54" width="12" height="36" rx="1" fill="#475569" />
            <rect x="374" y="54" width="12" height="36" rx="1" fill="#1d4ed8" />
            <path
              d="M 252 90 L 264 54 L 276 90 L 288 54 L 300 90 L 312 54 L 324 90 L 336 54 L 348 90 L 360 54 L 372 90"
              fill="none"
              stroke="#1e293b"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <text x="318" y="114" textAnchor="middle" className="fill-slate-900 text-[10px] font-semibold">
              Côté DROIT (vue intérieure)
            </text>
            <text x="318" y="128" textAnchor="middle" className="fill-slate-600 text-[9px] font-mono">
              Enroulement GAUCHE (LH) · Cône bleu/vert
            </text>
          </svg>

          <div className="text-xs text-slate-600 space-y-1.5">
            <p>
              <strong className="text-slate-900">Règle pratique de tension :</strong> On bande toujours les ressorts{' '}
              <em>vers le haut</em> (barres de tension poussées du bas vers le plafond) lorsque les câbles passent à l’arrière du tambour côté linteau.
            </p>
            <p>
              <strong className="text-slate-900">Marquage trait de craie :</strong> Tracer une ligne droite longitudinale sur toute la longueur du ressort avant tension ; chaque spire complète de ligne représente exactement 1 tour complet (4 quarts de tour).
            </p>
          </div>
        </div>

        {/* Formulas & EN 13906-3 Method */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Modèle mécanique &amp; formules (EN 13906-3 / EN 12604)
          </h3>

          <div className="space-y-3 text-xs text-slate-600">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1">
              <div className="font-semibold text-slate-900">Raideur angulaire (couple par tour)</div>
              <div className="font-mono text-slate-800">
                k = (π · E · d⁴) / (32 000 · Dm · na)  [N·m / tour]
              </div>
              <div className="text-[11px] text-slate-500">
                Avec E = 206 000 MPa (acier EN 10270-1), Dm = Di + d, na = (L0 / d) − 1.
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1">
              <div className="font-semibold text-slate-900">Contrainte maximale de flexion (Wahl / Göhner)</div>
              <div className="font-mono text-slate-800">
                σ_max = Ki · (32 · M_max · 1000) / (π · d³)  [MPa]
              </div>
              <div className="text-[11px] text-slate-500">
                Facteur de courbure intérieure Ki = (4c² − c − 1) / (4c(c − 1)), indice c = Dm / d.
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1">
              <div className="font-semibold text-slate-900">Déformation à la tension (T tours)</div>
              <div className="font-mono text-slate-800">
                L_tendu = L0 + T · d  |  Di_tendu = [na / (na + T)] · Dm − d
              </div>
              <div className="text-[11px] text-slate-500">
                Toujours vérifier un jeu minimal ≥ 4 à 6 mm entre Di_tendu et le tube d’arbre (Ø25,4 ou Ø31,75 mm).
              </div>
            </div>

            <div className="pt-1 text-[11px] text-slate-500 leading-relaxed">
              <strong>Sécurité EN 12604 :</strong> Utiliser exclusivement des broches de tension en acier plein calibrées au diamètre des cônes, ne jamais se tenir dans l’axe des broches, et installer un parachute de rupture de ressort conforme sur toute porte motorisée ou &gt; 20 kg.
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: GTP Web / Flexiforce Cable Drum Catalog */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Catalogue des tambours d’enroulement (références GTP Web / Flexiforce)
          </h3>
          <span className="text-xs text-slate-500">
            TCN = Cylindrique · TLV = Semi-conique (HL) · TPV = Conique (VL)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-medium text-slate-500">
                <th className="py-2.5 px-3">Réf. GTP</th>
                <th className="py-2.5 px-3">Flexiforce</th>
                <th className="py-2.5 px-3">Profil</th>
                <th className="py-2.5 px-3">Ø Ext.</th>
                <th className="py-2.5 px-3">Rayon gorge</th>
                <th className="py-2.5 px-3">HL max</th>
                <th className="py-2.5 px-3">Hauteur max</th>
                <th className="py-2.5 px-3">Poids max</th>
                <th className="py-2.5 px-3">Câble / Arbre</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-mono tabular-nums">
              {DRUM_CATALOG.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">{d.code}</td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{d.flexiforceRef}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-600 whitespace-nowrap">
                    {d.profile === 'flat'
                      ? 'Cylindrique (NL)'
                      : d.profile === 'semi_conical'
                        ? 'Semi-conique (HL)'
                        : 'Conique (VL)'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">Ø {d.outerDiameterMm} mm</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {d.profile === 'flat'
                      ? `${d.radiusFlatMm.toFixed(0)} mm`
                      : `${d.radiusMinMm.toFixed(0)} → ${d.radiusMaxMm.toFixed(0)} mm`}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                    {d.maxHighLiftMm > 0 ? `${d.maxHighLiftMm} mm` : '—'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">{d.maxDoorHeightMm} mm</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">{d.maxWeightKg} kg</td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                    Ø{d.cableDiameterMm} / Ø{d.shaftDiameterMm}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Wire Mechanical Strengths EN 10270-1 */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
          <h3 className="text-sm font-semibold text-slate-900">
            Résistance à la traction Rm (MPa) selon diamètre de fil
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-medium text-slate-500">
                <th className="py-2.5 px-4">Fil d (mm)</th>
                <th className="py-2.5 px-4">20 spires (mm)</th>
                <th className="py-2.5 px-4">{STEEL_GRADES.en10270_sm_galva.standard}</th>
                <th className="py-2.5 px-4">{STEEL_GRADES.en10270_sh.standard}</th>
                <th className="py-2.5 px-4">{STEEL_GRADES.astm_a229_ot.standard}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-mono tabular-nums">
              {STANDARD_WIRE_DIAMETERS_MM.filter((_, i) => i % 2 === 0 || i < 12).map((d) => (
                <tr key={d} className="hover:bg-slate-50">
                  <td className="py-2 px-4 font-semibold text-slate-900">Ø {d.toFixed(2)} mm</td>
                  <td className="py-2 px-4 text-slate-600">{(d * 20).toFixed(1)} mm</td>
                  <td className="py-2 px-4">
                    {Math.round(getTensileStrengthMPa(d, 'en10270_sm_galva'))} MPa
                  </td>
                  <td className="py-2 px-4">
                    {Math.round(getTensileStrengthMPa(d, 'en10270_sh'))} MPa
                  </td>
                  <td className="py-2 px-4">
                    {Math.round(getTensileStrengthMPa(d, 'astm_a229_ot'))} MPa
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
