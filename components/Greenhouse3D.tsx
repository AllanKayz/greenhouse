
import React, { useMemo } from 'react';
import { Canvas, ThreeElements } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Grid, Stars } from '@react-three/drei';
import { 
  ConstructionStage, 
  GreenhouseDimensions, 
  MaterialType, 
  RoofStyle, 
  LightingConfig, 
  DoorConfig, 
  WallPlacement, 
  VentilationConfig, 
  VentType, 
  WindowConfig, 
  GreenhouseScale, 
  CoolingConfig, 
  HydroponicSystem, 
  LayoutObjectType,
  SolarConfig,
  SolarPanelType,
  HVACConfig,
  HeaterType,
  ACType
} from '../types';

// Fix for JSX intrinsic element type errors.
// Augment the React.JSX namespace to include Three.js elements from @react-three/fiber.
// This ensures that both Three.js tags (like <mesh>) and standard HTML/SVG tags (like <div>, <svg>) are recognized
// correctly across the entire project by merging with the existing React types instead of shadowing them.
declare global {
  namespace React {
    namespace JSX {
      interface IntrinsicElements extends ThreeElements {}
    }
  }
}

interface Greenhouse3DProps {
  dimensions: GreenhouseDimensions;
  stage: ConstructionStage;
  material: MaterialType;
  scale: GreenhouseScale;
  cooling: CoolingConfig;
  hvac: HVACConfig;
  hydroponics: HydroponicSystem;
  lighting: LightingConfig;
  door: DoorConfig;
  ventilation: VentilationConfig;
  windows: WindowConfig;
  solar: SolarConfig;
}

const GreenhouseModel: React.FC<Greenhouse3DProps> = ({ dimensions, stage, material, scale, cooling, hvac, hydroponics, lighting, door, ventilation, windows, solar }) => {
  const length = Math.max(0.1, dimensions.length);
  const width = Math.max(0.1, dimensions.width);
  const height = Math.max(0.1, dimensions.height);
  const roofPitch = Math.max(0, dimensions.roofPitch);
  const spanCount = Math.max(1, dimensions.spanCount);
  const totalWidth = width * spanCount;
  const layout = dimensions.layout || [];

  const isWood = material === MaterialType.WOOD;
  const frameColor = isWood ? '#8B4513' : material === MaterialType.ALUMINUM ? '#A9A9A9' : '#475569';
  const beamWidth = scale === GreenhouseScale.COMMERCIAL ? 0.15 : 0.1;

  const showFoundation = stage !== undefined;
  const showFraming = stage === ConstructionStage.FRAMING || stage === ConstructionStage.GLAZING || stage === ConstructionStage.FINISH;
  const showGlazing = stage === ConstructionStage.GLAZING || stage === ConstructionStage.FINISH;
  const showFinish = stage === ConstructionStage.FINISH;

  const spans = useMemo(() => Array.from({ length: spanCount }), [spanCount]);

  const roofAngle = useMemo(() => {
    const w2 = width / 2;
    if (w2 <= 0) return 0;
    return Math.atan(roofPitch / w2);
  }, [roofPitch, width]);

  const rafterLength = useMemo(() => {
    return Math.sqrt(Math.pow(roofPitch, 2) + Math.pow(width / 2, 2));
  }, [roofPitch, width]);

  const renderAperture = (type: 'door' | 'window', config: any, index: number = 0, total: number = 1) => {
    const isWindow = type === 'window';
    const apertureWidth = config.width || 1.0;
    const apertureHeight = config.height || 2.0;
    const wall = config.wall;
    const elevation = isWindow ? config.elevation : 0;
    const offset = config.offset || 0;

    let position: [number, number, number] = [0, elevation + apertureHeight/2, 0];
    let rotation: [number, number, number] = [0, 0, 0];

    const wallDim = (wall === 'front' || wall === 'back') ? totalWidth : length;
    const spacing = wallDim / (total + 1);
    const centerPos = (index + 1) * spacing - wallDim/2;

    switch(wall) {
      case 'front':
        position = [length/2, elevation + apertureHeight/2, centerPos + offset];
        rotation = [0, Math.PI/2, 0];
        break;
      case 'back':
        position = [-length/2, elevation + apertureHeight/2, centerPos + offset];
        rotation = [0, -Math.PI/2, 0];
        break;
      case 'right':
        position = [centerPos + offset, elevation + apertureHeight/2, totalWidth/2];
        rotation = [0, 0, 0];
        break;
      case 'left':
        position = [centerPos + offset, elevation + apertureHeight/2, -totalWidth/2];
        rotation = [0, Math.PI, 0];
        break;
    }

    return (
      <group position={position} rotation={rotation} key={`${type}-${index}`}>
        <mesh>
          <boxGeometry args={[beamWidth, apertureHeight, apertureWidth]} />
          <meshStandardMaterial color={frameColor} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <planeGeometry args={[apertureWidth - 0.1, apertureHeight - 0.1]} rotation-y={Math.PI/2} />
          <meshPhysicalMaterial color="#93c5fd" transmission={1} opacity={0.6} transparent />
        </mesh>
      </group>
    );
  };

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01}>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>

      {showFinish && layout.map((obj) => (
        <group key={obj.id} position={[obj.x, 0, obj.z]} rotation-y={(obj.rotation || 0) * (Math.PI / 180)}>
          {obj.type === LayoutObjectType.BENCH && (
            <group>
              <mesh position={[0, 0.45, 0]}>
                <boxGeometry args={[obj.length, 0.05, obj.width]} />
                <meshStandardMaterial color="#065f46" roughness={0.9} />
              </mesh>
              {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([lx, lz], i) => (
                <mesh key={i} position={[lx * (obj.length / 2 - 0.1), 0.225, lz * (obj.width / 2 - 0.1)]}>
                  <boxGeometry args={[0.05, 0.45, 0.05]} />
                  <meshStandardMaterial color="#334155" />
                </mesh>
              ))}
            </group>
          )}
          {obj.type === LayoutObjectType.PATHWAY && (
            <mesh position={[0, 0.02, 0]}>
              <boxGeometry args={[obj.length, 0.04, obj.width]} />
              <meshStandardMaterial color="#1e293b" roughness={1} />
            </mesh>
          )}
          {obj.type === LayoutObjectType.IRRIGATION && (
            <group>
              <mesh position={[0, 0.01, 0]}>
                <cylinderGeometry args={[obj.width/2, obj.width/2, obj.length, 8]} rotation={[0, 0, Math.PI/2]} />
                <meshStandardMaterial color="#0ea5e9" metalness={0.4} roughness={0.3} />
              </mesh>
            </group>
          )}
          {obj.type === LayoutObjectType.HVAC_UNIT && (
            <group position={[0, 0.5, 0]}>
               <mesh>
                  <boxGeometry args={[obj.length, 1.0, obj.width]} />
                  <meshStandardMaterial color="#9a3412" metalness={0.5} roughness={0.4} />
               </mesh>
               <mesh position={[0, 0, obj.width/2 + 0.01]}>
                  <planeGeometry args={[obj.length * 0.8, 0.6]} />
                  <meshStandardMaterial color="#1e293b" />
               </mesh>
            </group>
          )}
        </group>
      ))}

      {showFinish && (
        <group>
          {hvac.heatingType !== HeaterType.NONE && (
            <group position={[length / 2 - 0.5, height * 0.8, 0]}>
              <mesh>
                <boxGeometry args={[0.8, 0.6, 0.8]} />
                <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
              </mesh>
            </group>
          )}
        </group>
      )}

      {spans.map((_, spanIdx) => {
        const spanOffset = (spanIdx - (spanCount - 1) / 2) * width;
        
        return (
          <group key={`span-${spanIdx}`} position={[0, 0, spanOffset]}>
            {showFoundation && (
              <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[length + 0.1, 0.1, width + 0.1]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
            )}

            {showFraming && (
              <group>
                {[-length / 2, length / 2].map(x => 
                  [-width / 2, width / 2].map(z => (
                    <mesh key={`post-${x}-${z}`} position={[x, height / 2, z]}>
                      <boxGeometry args={[beamWidth, height, beamWidth]} />
                      <meshStandardMaterial color={frameColor} metalness={0.8} roughness={0.2} />
                    </mesh>
                  ))
                )}
                <mesh position={[0, height, width / 2]}>
                  <boxGeometry args={[length + beamWidth, beamWidth, beamWidth]} />
                  <meshStandardMaterial color={frameColor} />
                </mesh>
                <mesh position={[0, height, -width / 2]}>
                  <boxGeometry args={[length + beamWidth, beamWidth, beamWidth]} />
                  <meshStandardMaterial color={frameColor} />
                </mesh>
                
                <group position={[0, height, 0]}>
                  <mesh position={[0, roofPitch, 0]}>
                    <boxGeometry args={[length, beamWidth, beamWidth]} />
                    <meshStandardMaterial color={frameColor} />
                  </mesh>
                  {[-length/2, 0, length/2].map(x => (
                    <group key={`rafter-${x}`} position={[x, 0, 0]}>
                      <mesh position={[0, roofPitch/2, width/4]} rotation-x={-roofAngle}>
                        <boxGeometry args={[beamWidth * 0.8, Math.max(0.01, rafterLength), beamWidth * 0.8]} />
                        <meshStandardMaterial color={frameColor} />
                      </mesh>
                      <mesh position={[0, roofPitch/2, -width/4]} rotation-x={roofAngle}>
                        <boxGeometry args={[beamWidth * 0.8, Math.max(0.01, rafterLength), beamWidth * 0.8]} />
                        <meshStandardMaterial color={frameColor} />
                      </mesh>
                    </group>
                  ))}
                </group>
              </group>
            )}

            {showGlazing && (
              <group>
                 {(spanIdx === 0 || spanIdx === spanCount - 1) && (
                   <mesh position={[0, height / 2, spanIdx === 0 ? -width/2 : width/2]}>
                      <planeGeometry args={[length, height]} rotation-x={spanIdx === 0 ? Math.PI : 0} />
                      <meshPhysicalMaterial color="#93c5fd" transmission={0.9} transparent opacity={0.3} />
                   </mesh>
                 )}
                <mesh position={[length/2, height/2, 0]} rotation-y={Math.PI/2}>
                  <planeGeometry args={[width, height]} />
                  <meshPhysicalMaterial color="#93c5fd" transmission={0.9} transparent opacity={0.3} />
                </mesh>
                <mesh position={[-length/2, height/2, 0]} rotation-y={-Math.PI/2}>
                  <planeGeometry args={[width, height]} />
                  <meshPhysicalMaterial color="#93c5fd" transmission={0.9} transparent opacity={0.3} />
                </mesh>

                <group position={[0, height, 0]}>
                  <mesh position={[0, roofPitch/2, width/4]} rotation-x={-roofAngle + Math.PI/2}>
                    <planeGeometry args={[length, Math.max(0.01, rafterLength)]} />
                    <meshPhysicalMaterial color="#93c5fd" transmission={0.9} transparent opacity={0.3} />
                  </mesh>
                  <mesh position={[0, roofPitch/2, -width/4]} rotation-x={roofAngle + Math.PI/2}>
                    <planeGeometry args={[length, Math.max(0.01, rafterLength)]} />
                    <meshPhysicalMaterial color="#93c5fd" transmission={0.9} transparent opacity={0.3} />
                  </mesh>
                  
                  {solar.enabled && showFinish && (
                    <group>
                      <mesh position={[0, roofPitch/2 + 0.05, width/4]} rotation-x={-roofAngle + Math.PI/2}>
                        <planeGeometry args={[length * (solar.coverage / 100), Math.max(0.01, rafterLength) * 0.95]} />
                        <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.1} />
                      </mesh>
                    </group>
                  )}
                </group>
              </group>
            )}
          </group>
        );
      })}

      {showFraming && (
        <group>
           {renderAperture('door', door)}
           {windows.enabled && Array.from({ length: windows.count }).map((_, i) => renderAperture('window', windows, i, windows.count))}
        </group>
      )}
    </group>
  );
};

const Greenhouse3D: React.FC<Greenhouse3DProps> = (props) => {
  return (
    <div className="w-full h-full relative cursor-move">
      <Canvas shadows>
        <PerspectiveCamera makeDefault position={[15, 12, 15]} fov={45} />
        <OrbitControls enableDamping minDistance={5} maxDistance={50} />
        <ambientLight intensity={0.5} />
        <pointLight position={[20, 20, 20]} intensity={1.5} castShadow />
        <directionalLight position={[-10, 20, 10]} intensity={1} />
        <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={0.5} />
        <Grid infiniteGrid position={[0, -0.01, 0]} fadeDistance={50} cellColor="#1e293b" sectionColor="#334155" />
        <GreenhouseModel {...props} />
      </Canvas>
    </div>
  );
};

export default Greenhouse3D;
