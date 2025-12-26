
export enum ConstructionStage {
  FOUNDATION = 'Foundation',
  FRAMING = 'Framing',
  GLAZING = 'Glazing',
  FINISH = 'Finish'
}

export enum MaterialType {
  WOOD = 'Wood',
  ALUMINUM = 'Aluminum'
}

export enum RoofStyle {
  GABLED = 'Gabled',
  LEAN_TO = 'Lean-to'
}

export enum LightType {
  LED = 'Full Spectrum LED',
  HPS = 'High Pressure Sodium',
  CMH = 'Ceramic Metal Halide'
}

export interface LightingConfig {
  enabled: boolean;
  type: LightType;
  intensity: number; // 0 to 1
  colorTemperature: number; // 2000 to 7000 (Kelvin)
}

export enum VentType {
  ROOF = 'Roof Vent',
  LOUVER = 'Side Louver',
  FAN = 'Exhaust Fan'
}

export interface VentilationConfig {
  enabled: boolean;
  type: VentType;
  quantity: number;
}

export type WallPlacement = 'front' | 'back' | 'left' | 'right';

export interface DoorConfig {
  width: number;
  height: number;
  wall: WallPlacement;
  offset: number; // Distance from center of the wall
}

export interface WindowConfig {
  enabled: boolean;
  width: number;
  height: number;
  wall: WallPlacement;
  count: number;
  elevation: number; // Height from ground
}

export interface GreenhouseDimensions {
  length: number;
  width: number;
  height: number;
  roofPitch: number;
}

export interface MaterialItem {
  name: string;
  quantity: number;
  unit: string;
  category: string;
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
