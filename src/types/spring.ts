export type LiftType = 'standard' | 'low_headroom' | 'high_lift' | 'vertical';

export type SteelGradeId = 'en10270_sm_galva' | 'en10270_sh' | 'astm_a229_ot';

export type DrumProfile = 'flat' | 'semi_conical' | 'conical';

export type PanelTypeId =
  | 'steel_40_insulated'
  | 'steel_60_insulated'
  | 'steel_80_cold'
  | 'steel_single_skin'
  | 'alu_glazed'
  | 'wood_solid';

export interface SteelGrade {
  id: SteelGradeId;
  name: string;
  standard: string;
  modulusGPa: number; // Young's modulus E in GPa
  modulusMPa: number; // E in MPa
  rmCoeff: number; // Rm = rmCoeff * d^(rmExp)
  rmExp: number;
  description: string;
}

export interface DrumSpec {
  id: string;
  code: string; // GTP Web reference (e.g. TPV218, TLV188, TCN120)
  flexiforceRef: string; // Equivalent Flexiforce code (e.g. FF-VL-11)
  name: string;
  profile: DrumProfile;
  compatibleLifts: LiftType[];
  outerDiameterMm: number; // Nominal outer flange diameter (mm)
  radiusFlatMm: number; // Effective cable pitch radius on flat groove (mm)
  radiusMinMm: number; // Smallest conical pitch radius (mm)
  radiusMaxMm: number; // Largest conical pitch radius (mm)
  conicalTurns: number; // Number of turns on conical spiral (0 for flat)
  maxDoorHeightMm: number;
  maxHighLiftMm: number;
  maxWeightKg: number;
  cableDiameterMm: number;
  shaftDiameterMm: number; // Standard 25.4 (1") or 31.75 (1-1/4")
  description: string;
}

export interface DrumSuitability {
  level: 'optimal' | 'warning' | 'error';
  summary: string;
  details: string[];
  recommendedDrumId: string;
}

export interface PanelTypeSpec {
  id: PanelTypeId;
  name: string;
  densityKgM2: number;
  thicknessMm: number;
  typicalUsage: string;
}

export interface DoorInput {
  widthMm: number;
  heightMm: number;
  weightKg: number;
  liftType: LiftType;
  highLiftMm: number; // Used when liftType === 'high_lift'
  trackRadiusMm: number; // Horizontal bend radius (typically 305 or 380 mm)
  panelCount: number;
  drumId: string;
  springCount: 1 | 2 | 3 | 4;
  steelGrade: SteelGradeId;
  shaftDiameterMm: 25.4 | 31.75;
  targetCycles: number;
  preTensionTurns: number; // Extra turns at top (open) position to keep cables taut
  preferredInnerDiameterMm: number | 'auto';
  usageCategory: 'residential' | 'industrial';
}

export interface SpringGeometry {
  wireDiameterMm: number; // d
  innerDiameterMm: number; // Di
  lengthFreeMm: number; // L0 (body length without cones)
  springCount: number;
  steelGrade: SteelGradeId;
}

export interface DiagnosticItem {
  id: string;
  level: 'ok' | 'warning' | 'error';
  label: string;
  detail: string;
}

export interface BalanceSample {
  heightMm: number;
  progressPct: number;
  suspendedWeightKg: number;
  drumRadiusMm: number;
  turnsUnwound: number;
  remainingTurns: number;
  doorTorqueNm: number;
  springTorqueNm: number;
  handleForceN: number; // Positive = door feels heavy (pulls down), Negative = pulls up
  handleForceKg: number;
}

export interface SpringAnalysis {
  geometry: SpringGeometry;
  meanDiameterMm: number; // Dm = Di + d
  outerDiameterMm: number; // De = Di + 2d
  springIndex: number; // c = Dm / d
  activeCoils: number; // na
  ratePerTurnNm: number; // k (N·m / tour) per spring
  totalRatePerTurnNm: number; // N * k
  ipptLbIn: number; // US Inch-Pounds Per Turn equivalent for cross-reference
  activeTurnsTravel: number; // Turns needed for full door height
  preTensionTurns: number; // Residual turns when open
  totalWindingTurns: number; // Turns applied when closed (T_total)
  quarterTurns: number; // In 1/4 turns for winding bar setting
  maxTorquePerSpringNm: number;
  minTorquePerSpringNm: number;
  totalTorqueBottomNm: number;
  requiredTorqueBottomNm: number;
  maxStressMPa: number;
  minStressMPa: number;
  tensileStrengthMPa: number; // Rm(d)
  stressRatioPct: number; // sigma_max / Rm (%)
  wahlFactor: number; // Ki
  estimatedCycles: number;
  woundLengthMm: number; // L0 + T * d
  lengthGrowthMm: number; // T * d
  woundInnerDiameterMm: number; // Contracted Di when wound
  shaftClearanceMm: number; // Di_wound - D_shaft
  totalShaftOccupancyMm: number; // All springs + cones + center bracket
  springWeightKg: number; // Weight of 1 spring coil
  balanceCurve: BalanceSample[];
  maxAbsHandleForceN: number;
  maxAbsHandleForceKg: number;
  balanceErrorBottomPct: number;
  en12604Compliant: boolean;
  en12604LimitN: number;
  overallStatus: 'optimal' | 'acceptable' | 'warning' | 'critical';
  diagnostics: DiagnosticItem[];
  score: number; // Ranking score for candidate selection
}

export interface DoorPreset {
  id: string;
  name: string;
  category: 'Résidentiel' | 'Industriel';
  summary: string;
  input: DoorInput;
}

export interface ConversionResult {
  sourceRateNm: number;
  sourceTotalRateNm: number;
  sourceIppt: number;
  sourceCycles: number;
  sourceStressPct: number;
  targetLengthMm: number;
  targetActiveCoils: number;
  targetRateNm: number;
  targetTotalRateNm: number;
  targetIppt: number;
  targetCycles: number;
  targetStressPct: number;
  cycleGainFactor: number;
  targetWoundLengthMm: number;
  targetWoundInnerDiaMm: number;
  shaftClearanceMm: number;
  springIndex: number;
  feasible: boolean;
  warnings: string[];
}

export interface MaintenanceRetensionEntry {
  id: string;
  label: string;
  addedTurns: number; // Tours rajoutés lors de cette visite (ex: 0.25, 0.5)
}

export interface WearCurvePoint {
  addedTurns: number;
  wearPct: number;
  stressRatioPct: number;
}

export interface WearAnalysis {
  initialTurns: number;
  addedTurns: number;
  currentTotalTurns: number;
  addedQuarterTurns: number;
  criticalAddedTurns: number; // Seuil critique de retension (tours)
  relaxationPct: number; // ΔT / T0 en %
  wearPct: number; // 0 à 100 % (peut dépasser 100 en affichage brut, borné à 100 pour la jauge)
  rawWearPct: number;
  compensatedTorqueLossNm: number; // Perte de couple compensée (N·m)
  compensatedMassLossKg: number; // Équivalent poids perdu compensé (kg)
  initialCycles: number;
  remainingCycles: number;
  currentStressMPa: number;
  currentStressRatioPct: number;
  currentWoundLengthMm: number;
  currentShaftClearanceMm: number;
  level: 'healthy' | 'moderate' | 'advanced' | 'critical';
  statusLabel: string;
  recommendation: string;
  alerts: string[];
  curvePoints: WearCurvePoint[];
}

