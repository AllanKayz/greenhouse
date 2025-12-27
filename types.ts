
export enum ConstructionStage {
  FOUNDATION = 'Foundation',
  FRAMING = 'Framing',
  GLAZING = 'Glazing',
  FINISH = 'Finish'
}

export enum MaterialType {
  WOOD = 'Wood',
  ALUMINUM = 'Aluminum',
  STEEL = 'Galvanized Steel'
}

export enum GreenhouseScale {
  RESIDENTIAL = 'Residential',
  COMMERCIAL = 'Commercial Range'
}

export enum HydroponicSystem {
  NONE = 'None',
  NFT = 'NFT Gutters',
  FLOOD_TABLE = 'Ebb & Flow Tables',
  DRIP = 'Drip Irrigation'
}

export interface CoolingConfig {
  wetPadEnabled: boolean;
  fanCount: number;
  padThickness: number; // in cm
}

export enum HeaterType {
  NONE = 'None',
  GAS_FORCED = 'Gas Forced Air',
  ELECTRIC = 'Electric Radiant',
  BIOMASS = 'Biomass Boiler'
}

export enum ACType {
  NONE = 'None',
  SPLIT_SYSTEM = 'Split System',
  CENTRAL_AC = 'Industrial Central AC'
}

export interface HVACConfig {
  heatingType: HeaterType;
  heatingPower: number; // kW
  coolingType: ACType;
  coolingCapacity: number; // BTU/h or kW
  circulationFans: number;
}

export enum LayoutObjectType {
  BENCH = 'Bench',
  PATHWAY = 'Pathway',
  IRRIGATION = 'Irrigation Line',
  HVAC_UNIT = 'HVAC Unit'
}

export interface LayoutObject {
  id: string;
  type: LayoutObjectType;
  x: number; // relative to center 0-1 or absolute meters
  z: number;
  width: number;
  length: number;
  rotation?: number; // in degrees
}

export interface GreenhouseDimensions {
  length: number;
  width: number;
  height: number;
  roofPitch: number;
  spanCount: number; // For commercial multi-span
  layout: LayoutObject[];
}

export interface MaterialItem {
  name: string;
  quantity: number;
  unit: string;
  category: string;
  unitCost?: number;
}

export interface PriceEntry {
  name: string;
  cost: number;
}

export interface PriceReport {
  locationName: string;
  currency: string;
  prices: PriceEntry[];
}

export enum Severity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high'
}

export interface IntegrityFlag {
  severity: Severity;
  title: string;
  description: string;
}

export interface IntegrityReport {
  summary: string;
  flags: IntegrityFlag[];
  recommendations: string[];
}

export interface OptimizationReport {
  suggestions: string[];
  estimatedSavings: string;
  wasteReductionTips: string[];
}

export enum RoofStyle {
  GABLE = 'Gable',
  ARC = 'Arc',
  LEAN_TO = 'Lean-to'
}

export enum LightType {
  LED = 'LED',
  HPS = 'High Pressure Sodium',
  CMH = 'Ceramic Metal Halide'
}

export interface LightingConfig {
  enabled: boolean;
  type: LightType;
  intensity: number;
  colorTemperature: number;
}

export type WallPlacement = 'front' | 'back' | 'left' | 'right';

export interface DoorConfig {
  width: number;
  height: number;
  wall: WallPlacement;
  offset: number;
}

export enum VentType {
  ROOF = 'Roof',
  SIDE_WALL = 'Side Wall'
}

export interface VentilationConfig {
  enabled: boolean;
  type: VentType;
  quantity: number;
}

export interface WindowConfig {
  enabled: boolean;
  width: number;
  height: number;
  wall: WallPlacement;
  count: number;
  elevation: number;
  offset: number;
}

export enum SolarPanelType {
  MONO = 'Monocrystalline',
  THIN_FILM = 'Semi-Transparent Thin Film',
  BIFACIAL = 'Bifacial'
}

export interface SolarConfig {
  enabled: boolean;
  type: SolarPanelType;
  coverage: number;
}

export interface GroundingSource {
  uri: string;
  title: string;
}

export interface EnvironmentData {
  uvIndex: number;
  peakSunHours: number;
  summary: string;
  sources: GroundingSource[];
}
