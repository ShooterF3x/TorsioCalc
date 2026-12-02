import {
  DRUM_CATALOG,
  PANEL_TYPES,
  STANDARD_INNER_DIAMETERS_MM,
  STANDARD_WIRE_DIAMETERS_MM,
  STEEL_GRADES,
} from '../data/catalog';
import {
  BalanceSample,
  ConversionResult,
  DiagnosticItem,
  DoorInput,
  DrumSpec,
  DrumSuitability,
  PanelTypeId,
  SpringAnalysis,
  SpringGeometry,
  SteelGradeId,
  WearAnalysis,
  WearCurvePoint,
} from '../types/spring';

const GRAVITY = 9.80665; // m/s²
const STEEL_DENSITY_KG_MM3 = 7.85e-6; // 7850 kg/m³
const NM_TO_LBIN = 8.85074579; // 1 N·m = 8.85075 lb·in

export function getDrumById(drumId: string): DrumSpec {
  return DRUM_CATALOG.find((d) => d.id === drumId) ?? DRUM_CATALOG[0];
}

export function getCompatibleDrums(liftType: DoorInput['liftType']): DrumSpec[] {
  return DRUM_CATALOG.filter((d) => d.compatibleLifts.includes(liftType));
}

/**
 * Recommends the most appropriate GTP Web / Flexiforce drum for the given door geometry & lift type.
 */
export function recommendBestDrum(door: DoorInput): DrumSpec {
  if (door.liftType === 'vertical') {
    const conicals = DRUM_CATALOG.filter((d) => d.profile === 'conical');
    const fitting = conicals.find(
      (d) => d.maxDoorHeightMm >= door.heightMm && d.maxWeightKg >= door.weightKg
    );
    return fitting ?? conicals[conicals.length - 1];
  }

  if (door.liftType === 'high_lift') {
    const semiConicals = DRUM_CATALOG.filter((d) => d.profile === 'semi_conical');
    const fitting = semiConicals.find(
      (d) =>
        d.maxHighLiftMm >= door.highLiftMm &&
        d.maxDoorHeightMm >= door.heightMm &&
        d.maxWeightKg >= door.weightKg
    );
    return fitting ?? semiConicals[semiConicals.length - 1];
  }

  const flats = DRUM_CATALOG.filter((d) => d.profile === 'flat');
  const fitting = flats.find(
    (d) => d.maxDoorHeightMm >= door.heightMm && d.maxWeightKg >= door.weightKg
  );
  return fitting ?? flats[flats.length - 1];
}

/**
 * Evaluates whether the selected drum is well-suited to the door's lift type, height, high-lift and weight.
 */
export function evaluateDrumSuitability(door: DoorInput, drum: DrumSpec): DrumSuitability {
  const recommended = recommendBestDrum(door);
  const details: string[] = [];
  let level: DrumSuitability['level'] = 'optimal';

  // 1. Check profile match vs lift type
  if (door.liftType === 'vertical' && drum.profile !== 'conical') {
    level = 'error';
    details.push(
      `En levée verticale, 100 % du poids reste suspendu pendant toute la montée : un tambour ${
        drum.profile === 'flat' ? 'cylindrique' : 'semi-conique'
      } provoque un fort déséquilibre. Un tambour conique intégral (${recommended.code}) est requis.`
    );
  } else if (door.liftType === 'high_lift' && drum.profile === 'flat') {
    level = 'error';
    details.push(
      `En levée haute (${door.highLiftMm} mm), un tambour cylindrique ne compense pas la perte de couple durant la phase verticale. Choisir un tambour semi-conique (${recommended.code}).`
    );
  } else if (door.liftType === 'high_lift' && drum.profile === 'conical') {
    level = 'warning';
    details.push(
      `Tambour conique intégral monté sur une levée haute : possible uniquement si la levée verticale est prédominante ; sinon préférer le semi-conique ${recommended.code} pour éviter un déséquilibre sur la partie horizontale.`
    );
  } else if (
    (door.liftType === 'standard' || door.liftType === 'low_headroom') &&
    drum.profile !== 'flat'
  ) {
    level = 'error';
    details.push(
      `Sur une levée standard ou linteau réduit, un tambour ${
        drum.profile === 'conical' ? 'conique' : 'semi-conique'
      } surcompense la baisse de poids. Utiliser un tambour cylindrique (${recommended.code}).`
    );
  }

  // 2. Check height, high-lift and weight capacity
  if (door.heightMm > drum.maxDoorHeightMm) {
    level = 'error';
    details.push(
      `Hauteur de porte (${door.heightMm} mm) supérieure à la capacité max du ${drum.code} (${drum.maxDoorHeightMm} mm).`
    );
  }
  if (door.liftType === 'high_lift' && door.highLiftMm > drum.maxHighLiftMm) {
    level = 'error';
    details.push(
      `Surélévation HL (${door.highLiftMm} mm) supérieure à la capacité conique du ${drum.code} (${drum.maxHighLiftMm} mm). Passer au ${recommended.code}.`
    );
  }
  if (door.weightKg > drum.maxWeightKg) {
    level = 'error';
    details.push(
      `Masse du tablier (${door.weightKg} kg) supérieure à la charge max de la paire ${drum.code} (${drum.maxWeightKg} kg).`
    );
  }

  // 3. Check conical drum oversizing on vertical lift (poor cone utilization)
  if (
    level === 'optimal' &&
    door.liftType === 'vertical' &&
    drum.profile === 'conical' &&
    drum.id !== recommended.id &&
    door.heightMm < drum.maxDoorHeightMm * 0.52
  ) {
    level = 'warning';
    details.push(
      `Tambour ${drum.code} surdimensionné pour H = ${door.heightMm} mm : le câble n’exploite qu’une fraction de la pente conique. Le ${recommended.code} offrira un meilleur équilibrage.`
    );
  }

  // 4. Shaft diameter mismatch check
  if (drum.shaftDiameterMm === 31.75 && door.shaftDiameterMm !== 31.75) {
    level = level === 'error' ? 'error' : 'warning';
    details.push(
      `Le tambour ${drum.code} est alésé pour un arbre Ø31,75 mm (1¼"), alors que l’arbre configuré est Ø${door.shaftDiameterMm} mm.`
    );
  }

  if (details.length === 0) {
    const profileLabel =
      drum.profile === 'conical'
        ? 'profil conique intégral adapté à la charge verticale constante'
        : drum.profile === 'semi_conical'
          ? 'profil semi-conique adapté à la transition verticale puis horizontale'
          : 'profil cylindrique adapté au basculement progressif sous plafond';
    details.push(`${drum.code} (${drum.flexiforceRef}) : ${profileLabel}.`);
  }

  const summary =
    level === 'optimal'
      ? `Tambour ${drum.code} adapté`
      : level === 'warning'
        ? `Tambour ${drum.code} — alternative recommandée (${recommended.code})`
        : `Tambour ${drum.code} inadapté — utiliser ${recommended.code}`;

  return {
    level,
    summary,
    details,
    recommendedDrumId: recommended.id,
  };
}

export function estimateDoorWeightKg(params: {
  widthMm: number;
  heightMm: number;
  panelType: PanelTypeId;
  hasWicketDoor: boolean;
  windowCount: number;
  reinforcementStruts: number;
}): number {
  const panel = PANEL_TYPES.find((p) => p.id === params.panelType) ?? PANEL_TYPES[0];
  const areaM2 = (params.widthMm / 1000) * (params.heightMm / 1000);
  let weight = areaM2 * panel.densityKgM2 + areaM2 * 1.6 + 6;
  if (params.hasWicketDoor) {
    weight += 18;
  }
  weight += params.windowCount * 2.2;
  weight += params.reinforcementStruts * (params.widthMm / 1000) * 1.45;
  return Math.round(weight);
}

export function getTensileStrengthMPa(wireDiameterMm: number, gradeId: SteelGradeId): number {
  const grade = STEEL_GRADES[gradeId] ?? STEEL_GRADES.en10270_sm_galva;
  return grade.rmCoeff * Math.pow(wireDiameterMm, grade.rmExp);
}

/**
 * Curvature stress concentration factor Ki (Göhner / Wahl for helical torsion springs)
 */
export function getWahlTorsionFactor(springIndex: number): number {
  if (springIndex <= 1.2) return 2.5;
  return (4 * springIndex * springIndex - springIndex - 1) / (4 * springIndex * (springIndex - 1));
}

/**
 * Active coils from free wound body length L0 (mm) and wire diameter d (mm).
 * Standard sectional door spring has ~1 dead coil engaged on the cones.
 */
export function getActiveCoils(lengthFreeMm: number, wireDiameterMm: number): number {
  return Math.max(5, lengthFreeMm / wireDiameterMm - 1);
}

/**
 * Spring torque rate per full revolution (N·m / tour)
 * Formula (EN 13906-3): k = (pi * E * d^4) / (32000 * Dm * na)
 */
export function getSpringRatePerTurnNm(
  wireDiameterMm: number,
  innerDiameterMm: number,
  activeCoils: number,
  gradeId: SteelGradeId
): number {
  const grade = STEEL_GRADES[gradeId] ?? STEEL_GRADES.en10270_sm_galva;
  const meanDiameterMm = innerDiameterMm + wireDiameterMm;
  return (
    (Math.PI * grade.modulusMPa * Math.pow(wireDiameterMm, 4)) /
    (32000 * meanDiameterMm * activeCoils)
  );
}

/**
 * Compute required free length L0 (mm) to achieve a given rate per turn (N·m / tour)
 */
export function getRequiredLengthForRateMm(
  targetRateNm: number,
  wireDiameterMm: number,
  innerDiameterMm: number,
  gradeId: SteelGradeId
): number {
  const grade = STEEL_GRADES[gradeId] ?? STEEL_GRADES.en10270_sm_galva;
  const meanDiameterMm = innerDiameterMm + wireDiameterMm;
  const activeCoils =
    (Math.PI * grade.modulusMPa * Math.pow(wireDiameterMm, 4)) /
    (32000 * meanDiameterMm * targetRateNm);
  return (activeCoils + 1) * wireDiameterMm;
}

/**
 * Estimate fatigue cycle life based on maximum bending stress and stress amplitude
 * Calibrated to EN 13906-3 / DASMA torsion spring endurance curves
 */
export function estimateFatigueCycles(
  maxStressMPa: number,
  minStressMPa: number,
  tensileStrengthMPa: number
): number {
  if (maxStressMPa <= 0 || tensileStrengthMPa <= 0) return 150000;
  const effectiveRatio = (maxStressMPa - 0.15 * minStressMPa) / tensileStrengthMPa;
  if (effectiveRatio >= 1.05) return 1000;
  if (effectiveRatio <= 0.48) return 250000;
  const rawCycles = 10000 * Math.pow(0.89 / effectiveRatio, 7.5);
  return Math.max(1000, Math.min(250000, Math.round(rawCycles / 500) * 500));
}

/**
 * Computes physical drum kinematics strictly from the drum's machined groove profile:
 * - Flat (cylindrical) drum: constant radius R_flat across entire travel.
 * - Conical drum (TPV218 / TPV284 / TPV348): fixed physical spiral cone slope from R_max (door closed)
 *   decreasing toward R_min as cable winds up the cone during opening.
 * - Semi-conical drum (TLV188 / TLV238 / TLV280): fixed physical conical section for the high-lift portion
 *   followed by the flat cylindrical groove R_flat for horizontal ceiling travel.
 */
export function evaluateDrumAtHeight(
  drum: DrumSpec,
  door: DoorInput,
  heightMm: number
): { radiusMm: number; turnsUnwound: number } {
  const h = Math.max(0, Math.min(door.heightMm, heightMm));

  if (drum.profile === 'flat') {
    const r = drum.radiusFlatMm;
    const turns = h / (2 * Math.PI * r);
    return { radiusMm: r, turnsUnwound: turns };
  }

  if (drum.profile === 'conical') {
    // True machined physical cone slope of the drum casting
    const rMax = drum.radiusMaxMm;
    const rMin = drum.radiusMinMm;
    const physicalConeTurns = Math.max(1, drum.conicalTurns);
    const slope = (rMax - rMin) / physicalConeTurns;
    const maxConeCableLen = physicalConeTurns * Math.PI * (rMax + rMin);

    if (h <= maxConeCableLen) {
      // h = 2*pi * (rMax * t - 0.5 * slope * t^2)
      const a = Math.PI * slope;
      const b = -2 * Math.PI * rMax;
      const c = h;
      const disc = Math.max(0, b * b - 4 * a * c);
      const turns = Math.abs(a) < 1e-6 ? h / (2 * Math.PI * rMax) : (-b - Math.sqrt(disc)) / (2 * a);
      const radiusMm = Math.max(rMin, rMax - slope * turns);
      return { radiusMm, turnsUnwound: turns };
    } else {
      // Exceeded physical cone capacity (past small end)
      const extraTurns = (h - maxConeCableLen) / (2 * Math.PI * rMin);
      return { radiusMm: rMin, turnsUnwound: physicalConeTurns + extraTurns };
    }
  }

  // Semi-conical drum (TLV188 / TLV238 / TLV280)
  // On a semi-conical drum, the high-lift cable starts at radius R_start on the cone such that
  // after winding `hlHeight` of cable, the cable arrives precisely at the flat groove R_flat!
  const rFlat = drum.radiusFlatMm;
  const rMax = drum.radiusMaxMm;
  const physicalConeTurns = Math.max(1, drum.conicalTurns);
  const slope = (rMax - rFlat) / physicalConeTurns;
  const maxConeCableLen = physicalConeTurns * Math.PI * (rMax + rFlat);

  const targetHl =
    door.liftType === 'high_lift'
      ? Math.max(0, Math.min(door.highLiftMm, maxConeCableLen))
      : 0;

  // Solve for starting radius rStart on the cone when door is closed (h = 0) so that
  // winding targetHl mm down the cone reaches rFlat:
  // targetHl = integral_0^{t_hl} 2*pi*(rFlat + slope * u) du = pi * (2*rFlat*t_hl + slope*t_hl^2)
  let coneTurnsUsed = 0;
  let rStart = rFlat;
  if (targetHl > 1) {
    const a = Math.PI * slope;
    const b = 2 * Math.PI * rFlat;
    const c = -targetHl;
    const disc = Math.max(0, b * b - 4 * a * c);
    coneTurnsUsed = (-b + Math.sqrt(disc)) / (2 * a);
    rStart = Math.min(rMax, rFlat + slope * coneTurnsUsed);
  }

  if (h <= targetHl && coneTurnsUsed > 0) {
    const a = Math.PI * slope;
    const b = -2 * Math.PI * rStart;
    const c = h;
    const disc = Math.max(0, b * b - 4 * a * c);
    const turns = Math.abs(a) < 1e-6 ? h / (2 * Math.PI * rStart) : (-b - Math.sqrt(disc)) / (2 * a);
    const radiusMm = Math.max(rFlat, rStart - slope * turns);
    return { radiusMm, turnsUnwound: turns };
  }

  const flatCable = Math.max(0, h - targetHl);
  const flatTurns = flatCable / (2 * Math.PI * rFlat);
  return { radiusMm: rFlat, turnsUnwound: coneTurnsUsed + flatTurns };
}

/**
 * Suspended vertical door weight at opening height `h` (mm).
 * Models the smooth transition of panels entering the horizontal track curve.
 */
export function evaluateSuspendedWeightKg(door: DoorInput, heightMm: number): number {
  const h = Math.max(0, Math.min(door.heightMm, heightMm));

  if (door.liftType === 'vertical') {
    return door.weightKg;
  }

  const hlOffset = door.liftType === 'high_lift' ? Math.max(0, door.highLiftMm) : 0;
  if (h <= hlOffset) {
    return door.weightKg;
  }

  const bendTravel = h - hlOffset;
  const effectiveVerticalHeight = door.heightMm;
  const lowHeadroomShift = door.liftType === 'low_headroom' ? 90 : 0;
  const bendArcMm = (Math.PI / 2) * door.trackRadiusMm;

  const segments = 24;
  const segLen = effectiveVerticalHeight / segments;
  const segWeight = door.weightKg / segments;
  let suspended = 0;

  for (let i = 0; i < segments; i++) {
    const distFromTop = (i + 0.5) * segLen;
    const pastCurveStart = bendTravel + lowHeadroomShift - distFromTop;

    if (pastCurveStart <= 0) {
      suspended += segWeight;
    } else if (pastCurveStart < bendArcMm) {
      const angle = (pastCurveStart / bendArcMm) * (Math.PI / 2);
      suspended += segWeight * Math.cos(angle);
    }
  }

  return Math.max(door.weightKg * 0.04, suspended);
}

/**
 * Compute required torque profile and optimal total turns for a given door + drum
 */
export function computeDoorTorqueRequirements(door: DoorInput) {
  const drum = getDrumById(door.drumId);
  const bottomEval = evaluateDrumAtHeight(drum, door, 0);
  const topEval = evaluateDrumAtHeight(drum, door, door.heightMm);

  const weightBottom = evaluateSuspendedWeightKg(door, 0);
  const weightTop = evaluateSuspendedWeightKg(door, door.heightMm);

  const torqueBottomNm = weightBottom * GRAVITY * (bottomEval.radiusMm / 1000);
  const torqueTopNm = weightTop * GRAVITY * (topEval.radiusMm / 1000);

  const activeTurnsTravel = topEval.turnsUnwound;

  let requiredTotalTurns: number;
  let effectivePreTensionTurns: number;

  if (door.liftType === 'vertical') {
    // On a conical drum, R(0) > R(H), so M_bottom > M_top even though W is constant.
    // Exact balance requires T_total / T_top = M_bottom / M_top = R(0) / R(H).
    const torqueDrop = torqueBottomNm - torqueTopNm;
    if (torqueDrop > torqueBottomNm * 0.08) {
      const kinematicTopTurns = activeTurnsTravel * (torqueTopNm / torqueDrop);
      effectivePreTensionTurns = Math.max(door.preTensionTurns, kinematicTopTurns);
      requiredTotalTurns = activeTurnsTravel + effectivePreTensionTurns;
    } else {
      // Flat drum mistakenly used on vertical lift: torque never drops!
      // Cap turns at a physical bound to expose the true imbalance in the balance chart.
      effectivePreTensionTurns = Math.max(door.preTensionTurns, 2.5);
      requiredTotalTurns = activeTurnsTravel + effectivePreTensionTurns;
    }
  } else if (door.liftType === 'high_lift') {
    const hlEval = evaluateDrumAtHeight(drum, door, Math.min(door.highLiftMm, door.heightMm));
    const torqueAtHlEnd = door.weightKg * GRAVITY * (hlEval.radiusMm / 1000);
    const rateFromHl =
      hlEval.turnsUnwound > 0.2 && torqueBottomNm > torqueAtHlEnd
        ? (torqueBottomNm - torqueAtHlEnd) / hlEval.turnsUnwound
        : torqueBottomNm / (activeTurnsTravel + door.preTensionTurns);
    const impliedTotalTurns =
      rateFromHl > 0.1
        ? torqueBottomNm / rateFromHl
        : activeTurnsTravel + door.preTensionTurns;
    requiredTotalTurns = Math.max(
      activeTurnsTravel + door.preTensionTurns,
      Math.min(activeTurnsTravel + 5.5, impliedTotalTurns)
    );
    effectivePreTensionTurns = requiredTotalTurns - activeTurnsTravel;
  } else {
    effectivePreTensionTurns = Math.max(0.5, door.preTensionTurns);
    requiredTotalTurns = activeTurnsTravel + effectivePreTensionTurns;
  }

  const requiredTotalRateNm = torqueBottomNm / requiredTotalTurns;
  const requiredRatePerSpringNm = requiredTotalRateNm / door.springCount;

  return {
    drum,
    torqueBottomNm,
    torqueTopNm,
    activeTurnsTravel,
    effectivePreTensionTurns,
    requiredTotalTurns,
    requiredTotalRateNm,
    requiredRatePerSpringNm,
  };
}

/**
 * Full mechanical analysis of a specific spring geometry installed on a given door.
 */
export function analyzeSpringOnDoor(
  door: DoorInput,
  geometry: SpringGeometry,
  overrideWindingTurns?: number
): SpringAnalysis {
  const req = computeDoorTorqueRequirements(door);
  const drum = req.drum;
  const drumSuitability = evaluateDrumSuitability(door, drum);

  const d = geometry.wireDiameterMm;
  const di = geometry.innerDiameterMm;
  const l0 = geometry.lengthFreeMm;
  const nSprings = geometry.springCount;

  const meanDiameterMm = di + d;
  const outerDiameterMm = di + 2 * d;
  const springIndex = meanDiameterMm / d;
  const activeCoils = getActiveCoils(l0, d);
  const ratePerTurnNm = getSpringRatePerTurnNm(d, di, activeCoils, geometry.steelGrade);
  const totalRatePerTurnNm = ratePerTurnNm * nSprings;
  const ipptLbIn = ratePerTurnNm * NM_TO_LBIN;

  const idealTurnsForSpring = req.torqueBottomNm / Math.max(0.01, totalRatePerTurnNm);
  const totalWindingTurns =
    overrideWindingTurns !== undefined
      ? overrideWindingTurns
      : Math.max(req.activeTurnsTravel + 0.35, idealTurnsForSpring);

  const preTensionTurns = totalWindingTurns - req.activeTurnsTravel;
  const quarterTurns = Math.round(totalWindingTurns * 4);

  const totalTorqueBottomNm = totalRatePerTurnNm * totalWindingTurns;
  const maxTorquePerSpringNm = ratePerTurnNm * totalWindingTurns;
  const minTorquePerSpringNm = ratePerTurnNm * Math.max(0, preTensionTurns);

  const wahlFactor = getWahlTorsionFactor(springIndex);
  const maxStressMPa = wahlFactor * ((32 * maxTorquePerSpringNm * 1000) / (Math.PI * Math.pow(d, 3)));
  const minStressMPa = wahlFactor * ((32 * minTorquePerSpringNm * 1000) / (Math.PI * Math.pow(d, 3)));
  const tensileStrengthMPa = getTensileStrengthMPa(d, geometry.steelGrade);
  const stressRatioPct = (maxStressMPa / tensileStrengthMPa) * 100;
  const estimatedCycles = estimateFatigueCycles(maxStressMPa, minStressMPa, tensileStrengthMPa);

  const lengthGrowthMm = totalWindingTurns * d;
  const woundLengthMm = l0 + lengthGrowthMm;
  const woundInnerDiameterMm = (activeCoils / (activeCoils + totalWindingTurns)) * meanDiameterMm - d;
  const shaftClearanceMm = woundInnerDiameterMm - door.shaftDiameterMm;

  const totalShaftOccupancyMm = nSprings * (woundLengthMm + 120) + 360;

  const wireLengthMm = Math.PI * meanDiameterMm * (activeCoils + 1.5);
  const wireAreaMm2 = (Math.PI * d * d) / 4;
  const springWeightKg = wireLengthMm * wireAreaMm2 * STEEL_DENSITY_KG_MM3;

  const sampleCount = 40;
  const balanceCurve: BalanceSample[] = [];
  let maxAbsHandleForceN = 0;

  for (let i = 0; i <= sampleCount; i++) {
    const progressPct = (i / sampleCount) * 100;
    const heightMm = (i / sampleCount) * door.heightMm;
    const suspendedWeightKg = evaluateSuspendedWeightKg(door, heightMm);
    const { radiusMm, turnsUnwound } = evaluateDrumAtHeight(drum, door, heightMm);
    const remainingTurns = totalWindingTurns - turnsUnwound;
    const doorTorqueNm = suspendedWeightKg * GRAVITY * (radiusMm / 1000);
    const springTorqueNm = Math.max(0, totalRatePerTurnNm * remainingTurns);
    const handleForceN = (doorTorqueNm - springTorqueNm) / (radiusMm / 1000);
    const handleForceKg = handleForceN / GRAVITY;

    if (i <= sampleCount - 1) {
      maxAbsHandleForceN = Math.max(maxAbsHandleForceN, Math.abs(handleForceN));
    }

    balanceCurve.push({
      heightMm,
      progressPct,
      suspendedWeightKg,
      drumRadiusMm: radiusMm,
      turnsUnwound,
      remainingTurns,
      doorTorqueNm,
      springTorqueNm,
      handleForceN,
      handleForceKg,
    });
  }

  const maxAbsHandleForceKg = maxAbsHandleForceN / GRAVITY;
  const en12604LimitN = door.usageCategory === 'residential' ? 150 : 260;
  const en12604Compliant = maxAbsHandleForceN <= en12604LimitN;
  const balanceErrorBottomPct =
    ((totalTorqueBottomNm - req.torqueBottomNm) / Math.max(0.1, req.torqueBottomNm)) * 100;

  const diagnostics: DiagnosticItem[] = [];

  // Drum suitability check first (very important for installers)
  diagnostics.push({
    id: 'drum_suitability',
    level: drumSuitability.level === 'optimal' ? 'ok' : drumSuitability.level,
    label: drumSuitability.summary,
    detail: drumSuitability.details.join(' '),
  });

  if (shaftClearanceMm < 3) {
    diagnostics.push({
      id: 'shaft_clearance',
      level: 'error',
      label: 'Risque de grippage sur l’arbre',
      detail: `Ø int. tendu ${woundInnerDiameterMm.toFixed(1)} mm pour arbre Ø${door.shaftDiameterMm} mm (jeu ${shaftClearanceMm.toFixed(1)} mm < 3 mm).`,
    });
  } else if (shaftClearanceMm < 6) {
    diagnostics.push({
      id: 'shaft_clearance',
      level: 'warning',
      label: 'Jeu sur arbre réduit',
      detail: `Jeu radial faible (${shaftClearanceMm.toFixed(1)} mm en tension maximale). Privilégier un Ø intérieur supérieur.`,
    });
  } else {
    diagnostics.push({
      id: 'shaft_clearance',
      level: 'ok',
      label: 'Jeu sur arbre conforme',
      detail: `Ø int. tendu ${woundInnerDiameterMm.toFixed(1)} mm — jeu libre de ${shaftClearanceMm.toFixed(1)} mm sur arbre Ø${door.shaftDiameterMm} mm.`,
    });
  }

  if (totalShaftOccupancyMm > door.widthMm - 100) {
    diagnostics.push({
      id: 'shaft_width',
      level: 'error',
      label: 'Encombrement arbre dépassé',
      detail: `Longueur totale occupée ${Math.round(totalShaftOccupancyMm)} mm > largeur utile ${door.widthMm - 100} mm (allongement +${Math.round(lengthGrowthMm)} mm/ressort).`,
    });
  } else {
    diagnostics.push({
      id: 'shaft_width',
      level: 'ok',
      label: 'Encombrement arbre validé',
      detail: `Occupation estimée ${Math.round(totalShaftOccupancyMm)} mm sur ${door.widthMm} mm disponibles (marge ${Math.round(door.widthMm - totalShaftOccupancyMm)} mm).`,
    });
  }

  if (stressRatioPct > 94) {
    diagnostics.push({
      id: 'stress',
      level: 'error',
      label: 'Contrainte de flexion excessive',
      detail: `Taux de travail ${stressRatioPct.toFixed(1)}% de Rm (${Math.round(maxStressMPa)} / ${Math.round(tensileStrengthMPa)} MPa). Risque de rupture prématurée.`,
    });
  } else if (estimatedCycles < door.targetCycles * 0.85) {
    diagnostics.push({
      id: 'stress',
      level: 'warning',
      label: 'Durée de vie inférieure à la cible',
      detail: `${estimatedCycles.toLocaleString('fr-FR')} cycles estimés (objectif ${door.targetCycles.toLocaleString('fr-FR')} cycles). Augmenter le diamètre de fil ou Ø intérieur.`,
    });
  } else {
    diagnostics.push({
      id: 'stress',
      level: 'ok',
      label: 'Endurance mécanique atteinte',
      detail: `${estimatedCycles.toLocaleString('fr-FR')} cycles estimés · taux de travail ${stressRatioPct.toFixed(1)}% (${Math.round(maxStressMPa)} MPa).`,
    });
  }

  if (preTensionTurns < 0.35) {
    diagnostics.push({
      id: 'cable_tension',
      level: 'error',
      label: 'Risque de détente des câbles en haut',
      detail: `Pré-tension résiduelle ${preTensionTurns.toFixed(2)} tr (< 0,35 tr). Les câbles risquent de sortir des gorges du tambour.`,
    });
  } else {
    diagnostics.push({
      id: 'cable_tension',
      level: 'ok',
      label: 'Maintien des câbles assuré',
      detail: `Pré-tension porte ouverte : ${preTensionTurns.toFixed(2)} tours (${(minTorquePerSpringNm * nSprings).toFixed(1)} N·m résiduels).`,
    });
  }

  if (!en12604Compliant) {
    diagnostics.push({
      id: 'balance',
      level: 'error',
      label: 'Déséquilibre hors norme EN 12604',
      detail: `Effort manuel max ${Math.round(maxAbsHandleForceN)} N (${maxAbsHandleForceKg.toFixed(1)} kg) > limite ${en12604LimitN} N.`,
    });
  } else if (maxAbsHandleForceN > 65) {
    diagnostics.push({
      id: 'balance',
      level: 'warning',
      label: 'Équilibrage perfectible',
      detail: `Effort résiduel max ${Math.round(maxAbsHandleForceN)} N (${maxAbsHandleForceKg.toFixed(1)} kg) — conforme EN 12604 (< ${en12604LimitN} N) mais ajustement conseillé.`,
    });
  } else {
    diagnostics.push({
      id: 'balance',
      level: 'ok',
      label: 'Équilibrage optimal EN 12604',
      detail: `Effort manuel résiduel ≤ ${Math.round(maxAbsHandleForceN)} N (${maxAbsHandleForceKg.toFixed(1)} kg) sur toute la course.`,
    });
  }

  if (springIndex < 5.0 || springIndex > 16.5) {
    diagnostics.push({
      id: 'spring_index',
      level: 'warning',
      label: 'Indice d’enroulement atypique',
      detail: `Rapport Dm/d = ${springIndex.toFixed(1)} (plage idéale 6,0 à 14,5).`,
    });
  }

  const hasError = diagnostics.some((x) => x.level === 'error');
  const hasWarning = diagnostics.some((x) => x.level === 'warning');
  const overallStatus: SpringAnalysis['overallStatus'] = hasError
    ? 'critical'
    : hasWarning
      ? 'warning'
      : maxAbsHandleForceN <= 50 && estimatedCycles >= door.targetCycles
        ? 'optimal'
        : 'acceptable';

  let score = 100;
  if (hasError) score -= 60;
  if (estimatedCycles < door.targetCycles) {
    score -= Math.min(35, ((door.targetCycles - estimatedCycles) / door.targetCycles) * 40);
  } else {
    const ratio = estimatedCycles / door.targetCycles;
    if (ratio > 3) score -= Math.min(12, (ratio - 3) * 2.5);
  }
  score -= Math.min(25, maxAbsHandleForceN * 0.15);
  if (springIndex < 6.5 || springIndex > 14.5) score -= 10;
  if (l0 < 320 || l0 > 1350) score -= 18;
  score -= Math.min(12, springWeightKg * 0.45);

  return {
    geometry,
    meanDiameterMm,
    outerDiameterMm,
    springIndex,
    activeCoils,
    ratePerTurnNm,
    totalRatePerTurnNm,
    ipptLbIn,
    activeTurnsTravel: req.activeTurnsTravel,
    preTensionTurns,
    totalWindingTurns,
    quarterTurns,
    maxTorquePerSpringNm,
    minTorquePerSpringNm,
    totalTorqueBottomNm,
    requiredTorqueBottomNm: req.torqueBottomNm,
    maxStressMPa,
    minStressMPa,
    tensileStrengthMPa,
    stressRatioPct,
    wahlFactor,
    estimatedCycles,
    woundLengthMm,
    lengthGrowthMm,
    woundInnerDiameterMm,
    shaftClearanceMm,
    totalShaftOccupancyMm,
    springWeightKg,
    balanceCurve,
    maxAbsHandleForceN,
    maxAbsHandleForceKg,
    balanceErrorBottomPct,
    en12604Compliant,
    en12604LimitN,
    overallStatus,
    diagnostics,
    score,
  };
}

/**
 * Auto-sizes and ranks candidate standard torsion springs for the given door configuration.
 */
export function findCandidateSprings(door: DoorInput): SpringAnalysis[] {
  const req = computeDoorTorqueRequirements(door);
  const innerDias =
    door.preferredInnerDiameterMm === 'auto'
      ? STANDARD_INNER_DIAMETERS_MM.filter((di) => di >= (door.shaftDiameterMm === 31.75 ? 67 : 51))
      : [door.preferredInnerDiameterMm];

  const candidates: SpringAnalysis[] = [];

  for (const di of innerDias) {
    for (const d of STANDARD_WIRE_DIAMETERS_MM) {
      const dm = di + d;
      const springIndex = dm / d;
      if (springIndex < 4.5 || springIndex > 19) continue;

      const rawLengthMm = getRequiredLengthForRateMm(
        req.requiredRatePerSpringNm,
        d,
        di,
        door.steelGrade
      );

      const lengthFreeMm = Math.round(rawLengthMm / 5) * 5;
      if (lengthFreeMm < 240 || lengthFreeMm > 1850) continue;

      const analysis = analyzeSpringOnDoor(
        door,
        {
          wireDiameterMm: d,
          innerDiameterMm: di,
          lengthFreeMm,
          springCount: door.springCount,
          steelGrade: door.steelGrade,
        },
        req.requiredTotalTurns
      );

      if (analysis.stressRatioPct > 105) continue;
      if (analysis.shaftClearanceMm < 1.5) continue;
      if (analysis.totalShaftOccupancyMm > door.widthMm + 250) continue;

      candidates.push(analysis);
    }
  }

  candidates.sort((a, b) => {
    const aError = a.overallStatus === 'critical' ? 1 : 0;
    const bError = b.overallStatus === 'critical' ? 1 : 0;
    if (aError !== bError) return aError - bError;

    const aMeetsCycles = a.estimatedCycles >= door.targetCycles * 0.95 ? 1 : 0;
    const bMeetsCycles = b.estimatedCycles >= door.targetCycles * 0.95 ? 1 : 0;
    if (aMeetsCycles !== bMeetsCycles) return bMeetsCycles - aMeetsCycles;

    return b.score - a.score;
  });

  if (candidates.length === 0) {
    const fallbackDi = door.preferredInnerDiameterMm === 'auto' ? 67 : door.preferredInnerDiameterMm;
    const fallbackWire = 6.5;
    const rawLen = Math.max(
      300,
      Math.min(
        1500,
        Math.round(
          getRequiredLengthForRateMm(
            req.requiredRatePerSpringNm,
            fallbackWire,
            fallbackDi,
            door.steelGrade
          ) / 5
        ) * 5
      )
    );
    candidates.push(
      analyzeSpringOnDoor(
        door,
        {
          wireDiameterMm: fallbackWire,
          innerDiameterMm: fallbackDi,
          lengthFreeMm: rawLen,
          springCount: door.springCount,
          steelGrade: door.steelGrade,
        },
        req.requiredTotalTurns
      )
    );
  }

  return candidates.slice(0, 12);
}

/**
 * Spring equivalence / conversion solver
 */
export function convertSpringEquivalence(params: {
  sourceWireMm: number;
  sourceInnerDiaMm: number;
  sourceLengthMm: number;
  sourceCount: number;
  sourceGrade: SteelGradeId;
  workingTurns: number;
  shaftDiameterMm: number;
  targetWireMm: number;
  targetInnerDiaMm: number;
  targetCount: number;
  targetGrade: SteelGradeId;
}): ConversionResult {
  const srcCoils = getActiveCoils(params.sourceLengthMm, params.sourceWireMm);
  const sourceRateNm = getSpringRatePerTurnNm(
    params.sourceWireMm,
    params.sourceInnerDiaMm,
    srcCoils,
    params.sourceGrade
  );
  const sourceTotalRateNm = sourceRateNm * params.sourceCount;
  const sourceIppt = sourceRateNm * NM_TO_LBIN;

  const srcDm = params.sourceInnerDiaMm + params.sourceWireMm;
  const srcKi = getWahlTorsionFactor(srcDm / params.sourceWireMm);
  const srcMaxTorque = sourceRateNm * params.workingTurns;
  const srcMinTorque = sourceRateNm * Math.max(0.5, params.workingTurns * 0.1);
  const srcRm = getTensileStrengthMPa(params.sourceWireMm, params.sourceGrade);
  const srcStress = srcKi * ((32 * srcMaxTorque * 1000) / (Math.PI * Math.pow(params.sourceWireMm, 3)));
  const srcMinStress = srcKi * ((32 * srcMinTorque * 1000) / (Math.PI * Math.pow(params.sourceWireMm, 3)));
  const sourceStressPct = (srcStress / srcRm) * 100;
  const sourceCycles = estimateFatigueCycles(srcStress, srcMinStress, srcRm);

  const neededTargetRatePerSpring = sourceTotalRateNm / params.targetCount;
  const rawTargetLength = getRequiredLengthForRateMm(
    neededTargetRatePerSpring,
    params.targetWireMm,
    params.targetInnerDiaMm,
    params.targetGrade
  );
  const targetLengthMm = Math.max(150, Math.round(rawTargetLength / 5) * 5);
  const targetActiveCoils = getActiveCoils(targetLengthMm, params.targetWireMm);
  const targetRateNm = getSpringRatePerTurnNm(
    params.targetWireMm,
    params.targetInnerDiaMm,
    targetActiveCoils,
    params.targetGrade
  );
  const targetTotalRateNm = targetRateNm * params.targetCount;
  const targetIppt = targetRateNm * NM_TO_LBIN;

  const tgtDm = params.targetInnerDiaMm + params.targetWireMm;
  const springIndex = tgtDm / params.targetWireMm;
  const tgtKi = getWahlTorsionFactor(springIndex);
  const tgtMaxTorque = targetRateNm * params.workingTurns;
  const tgtMinTorque = targetRateNm * Math.max(0.5, params.workingTurns * 0.1);
  const tgtRm = getTensileStrengthMPa(params.targetWireMm, params.targetGrade);
  const tgtStress = tgtKi * ((32 * tgtMaxTorque * 1000) / (Math.PI * Math.pow(params.targetWireMm, 3)));
  const tgtMinStress = tgtKi * ((32 * tgtMinTorque * 1000) / (Math.PI * Math.pow(params.targetWireMm, 3)));
  const targetStressPct = (tgtStress / tgtRm) * 100;
  const targetCycles = estimateFatigueCycles(tgtStress, tgtMinStress, tgtRm);

  const targetWoundLengthMm = targetLengthMm + params.workingTurns * params.targetWireMm;
  const targetWoundInnerDiaMm =
    (targetActiveCoils / (targetActiveCoils + params.workingTurns)) * tgtDm - params.targetWireMm;
  const shaftClearanceMm = targetWoundInnerDiaMm - params.shaftDiameterMm;

  const warnings: string[] = [];
  if (targetLengthMm > 1650) {
    warnings.push(
      `Longueur libre très élevée (${targetLengthMm} mm) : vérifier la place disponible sur l’arbre.`
    );
  }
  if (targetLengthMm < 260) {
    warnings.push(
      `Longueur très courte (${targetLengthMm} mm) : risque de contrainte excessive ou d’enroulement difficile.`
    );
  }
  if (shaftClearanceMm < 4) {
    warnings.push(
      `Jeu sur arbre insuffisant (${shaftClearanceMm.toFixed(1)} mm en tension maximale).`
    );
  }
  if (targetStressPct > 92) {
    warnings.push(
      `Taux de contrainte élevé (${targetStressPct.toFixed(1)}%) : choisir un fil plus gros ou Ø intérieur plus grand.`
    );
  }
  if (springIndex < 5.5 || springIndex > 15.5) {
    warnings.push(`Indice d’enroulement Dm/d = ${springIndex.toFixed(1)} hors plage standard (6 à 15).`);
  }

  const feasible = warnings.length === 0 && targetStressPct <= 92 && shaftClearanceMm >= 4;

  return {
    sourceRateNm,
    sourceTotalRateNm,
    sourceIppt,
    sourceCycles,
    sourceStressPct,
    targetLengthMm,
    targetActiveCoils,
    targetRateNm,
    targetTotalRateNm,
    targetIppt,
    targetCycles,
    targetStressPct,
    cycleGainFactor: targetCycles / Math.max(1, sourceCycles),
    targetWoundLengthMm,
    targetWoundInnerDiaMm,
    shaftClearanceMm,
    springIndex,
    feasible,
    warnings,
  };
}

/**
 * Computes torsion spring wear rate (taux d'usure) based on cumulative turns added (ΔT)
 * over successive maintenances relative to the initial installation turns (T0).
 *
 * Physical basis:
 * - Up to 0.25 turn (~1/4 tour) is normal initial break-in / seating relaxation (tassement de rodage, ~0-12% wear).
 * - Beyond 0.25 turn, permanent creep / plastic stress relaxation of EN 10270-1 wire accelerates nonlinearly
 *   toward fatigue failure around ΔT_crit ≈ 14.5% of T0 (bounded between 1.00 and 2.00 turns).
 * - Additionally evaluates current bending stress ratio (σ/Rm) and inner diameter contraction on the shaft
 *   at T_current = T0 + ΔT to flag imminent rupture or shaft binding risks.
 */
export function analyzeSpringWear(params: {
  geometry: SpringGeometry;
  door: DoorInput;
  initialTurns: number;
  addedTurns: number;
}): WearAnalysis {
  const { geometry, door } = params;
  const initialTurns = Math.max(3, params.initialTurns);
  const addedTurns = Math.max(0, params.addedTurns);
  const currentTotalTurns = initialTurns + addedTurns;
  const addedQuarterTurns = Math.round(addedTurns * 4);

  const d = geometry.wireDiameterMm;
  const di = geometry.innerDiameterMm;
  const l0 = geometry.lengthFreeMm;
  const nSprings = geometry.springCount;

  const dm = di + d;
  const springIndex = dm / d;
  const activeCoils = getActiveCoils(l0, d);
  const ratePerTurnNm = getSpringRatePerTurnNm(d, di, activeCoils, geometry.steelGrade);
  const totalRateNm = ratePerTurnNm * nSprings;

  const wahlFactor = getWahlTorsionFactor(springIndex);
  const rmMPa = getTensileStrengthMPa(d, geometry.steelGrade);

  // Initial nominal cycles at T0
  const initMaxTorque = ratePerTurnNm * initialTurns;
  const initMinTorque = ratePerTurnNm * Math.max(0.5, door.preTensionTurns);
  const initMaxStress = wahlFactor * ((32 * initMaxTorque * 1000) / (Math.PI * Math.pow(d, 3)));
  const initMinStress = wahlFactor * ((32 * initMinTorque * 1000) / (Math.PI * Math.pow(d, 3)));
  const initialCycles = estimateFatigueCycles(initMaxStress, initMinStress, rmMPa);

  // Critical cumulative relaxation threshold ΔT_crit (turns)
  // Typically ~1.05 to 1.65 turns depending on door height / initial turns (≈14.5% of T0)
  const criticalAddedTurns = Math.max(1.0, Math.min(2.0, Number((initialTurns * 0.145).toFixed(2))));

  const evaluateWearAtDelta = (delta: number): { rawWear: number; stressRatio: number } => {
    const tNow = initialTurns + delta;
    const torqueNow = ratePerTurnNm * tNow;
    const stressNow = wahlFactor * ((32 * torqueNow * 1000) / (Math.PI * Math.pow(d, 3)));
    const stressRatio = (stressNow / rmMPa) * 100;

    let relaxationWear = 0;
    if (delta <= 0) {
      relaxationWear = 0;
    } else if (delta <= 0.25) {
      // Initial seating / break-in phase (rodage normal)
      relaxationWear = (delta / 0.25) * 12;
    } else {
      const progress = (delta - 0.25) / Math.max(0.5, criticalAddedTurns - 0.25);
      relaxationWear = 12 + 88 * Math.pow(Math.max(0, progress), 1.15);
    }

    // Over-stress penalty if spring is pushed past 88% of Rm
    const stressPenalty = stressRatio > 88 ? (stressRatio - 88) * 2.4 : 0;
    return {
      rawWear: Math.max(0, relaxationWear + stressPenalty),
      stressRatio,
    };
  };

  const currentEval = evaluateWearAtDelta(addedTurns);
  const rawWearPct = currentEval.rawWear;
  const wearPct = Math.min(100, Math.round(rawWearPct));
  const currentStressRatioPct = currentEval.stressRatio;
  const currentStressMPa = (currentStressRatioPct / 100) * rmMPa;

  const relaxationPct = (addedTurns / initialTurns) * 100;

  // Torque & equivalent weight lost by creep that the maintenance retension had to compensate
  const drum = getDrumById(door.drumId);
  const bottomRadiusMm = drum.profile === 'flat' ? drum.radiusFlatMm : drum.radiusMaxMm;
  const compensatedTorqueLossNm = totalRateNm * addedTurns;
  const compensatedMassLossKg = compensatedTorqueLossNm / (GRAVITY * (bottomRadiusMm / 1000));

  // Mechanical geometry at current total turns
  const currentWoundLengthMm = l0 + currentTotalTurns * d;
  const currentWoundInnerDiaMm =
    (activeCoils / (activeCoils + currentTotalTurns)) * dm - d;
  const currentShaftClearanceMm = currentWoundInnerDiaMm - door.shaftDiameterMm;

  const remainingCycles = Math.max(
    0,
    Math.round((initialCycles * Math.max(0, 1 - wearPct / 100)) / 500) * 500
  );

  // Build wear progression curve from 0 to max(2.0, criticalAddedTurns * 1.35) turns
  const maxPlotDelta = Math.max(2.0, Math.ceil(Math.max(addedTurns + 0.25, criticalAddedTurns * 1.25) * 4) / 4);
  const curveSteps = 32;
  const curvePoints: WearCurvePoint[] = [];
  for (let i = 0; i <= curveSteps; i++) {
    const dt = (i / curveSteps) * maxPlotDelta;
    const ev = evaluateWearAtDelta(dt);
    curvePoints.push({
      addedTurns: dt,
      wearPct: Math.min(100, ev.rawWear),
      stressRatioPct: ev.stressRatio,
    });
  }

  // Maintenance decision tier & alerts
  const alerts: string[] = [];
  if (currentShaftClearanceMm < 3.5) {
    alerts.push(
      `Risque de serrage sur l’arbre : jeu réduit à ${currentShaftClearanceMm.toFixed(1)} mm à ${currentTotalTurns.toFixed(2)} tours.`
    );
  }
  if (currentStressRatioPct > 92) {
    alerts.push(
      `Contrainte de flexion critique (${currentStressRatioPct.toFixed(1)} % de Rm) : risque élevé de rupture brutale du fil.`
    );
  }
  if (addedTurns >= criticalAddedTurns) {
    alerts.push(
      `Seuil critique de fluage atteint (+${addedTurns.toFixed(2)} tr ≥ +${criticalAddedTurns.toFixed(2)} tr) : ne plus retendre, remplacer la paire complète.`
    );
  }

  let level: WearAnalysis['level'];
  let statusLabel: string;
  let recommendation: string;

  if (wearPct <= 25 && alerts.length === 0) {
    level = 'healthy';
    statusLabel = addedTurns <= 0.25 ? 'État sain · Rodage normal' : 'État sain';
    recommendation =
      addedTurns === 0
        ? 'Aucune retension cumulée : le ressort conserve son couple nominal d’origine.'
        : 'Tassement normal de mise en service (≤ ¼ tour). Poursuivre la surveillance standard lors des visites annuelles.';
  } else if (wearPct <= 55 && alerts.length === 0) {
    level = 'moderate';
    statusLabel = 'Usure modérée en cours';
    recommendation =
      'Relaxation progressive attendue après plusieurs années de service. Consigner les quarts de tour ajoutés dans le carnet de maintenance et surveiller l’accélération à la prochaine visite.';
  } else if (wearPct <= 80 && alerts.length === 0) {
    level = 'advanced';
    statusLabel = 'Fatigue avancée · À planifier';
    recommendation =
      'Le fluage de l’acier s’accélère. Planifier le remplacement préventif de l’ensemble des ressorts sous 6 à 12 mois avant rupture en exploitation.';
  } else {
    level = 'critical';
    statusLabel = 'Fin de vie critique · Remplacer';
    recommendation =
      'Ressort en fin de vie mécanique (perte d’élasticité critique ou surcontrainte). Ne plus ajouter de tours : programmer le remplacement immédiat de la paire complète.';
  }

  return {
    initialTurns,
    addedTurns,
    currentTotalTurns,
    addedQuarterTurns,
    criticalAddedTurns,
    relaxationPct,
    wearPct,
    rawWearPct,
    compensatedTorqueLossNm,
    compensatedMassLossKg,
    initialCycles,
    remainingCycles,
    currentStressMPa,
    currentStressRatioPct,
    currentWoundLengthMm,
    currentShaftClearanceMm,
    level,
    statusLabel,
    recommendation,
    alerts,
    curvePoints,
  };
}

