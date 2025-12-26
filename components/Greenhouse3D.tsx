
import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Grid, Stars } from '@react-three/drei';
import { ConstructionStage, GreenhouseDimensions, MaterialType, RoofStyle, LightingConfig, DoorConfig, VentilationConfig, VentType, WindowConfig } from '../types';

interface Greenhouse3DProps {
  dimensions: GreenhouseDimensions;
  stage: ConstructionStage;
  material: MaterialType;
  roofStyle: RoofStyle;
  lighting: LightingConfig;
  door: DoorConfig;
  ventilation: VentilationConfig;
  windows: WindowConfig;
}

const kelvinToHex = (kelvin: number) => {
  if (kelvin < 3500) return '#ffaa33';
  if (kelvin < 5000) return '#ffffff';
  return '#ccddff';
};

const GreenhouseModel: React.FC<Greenhouse3DProps> = ({ dimensions, stage, material, roofStyle, lighting, door, ventilation, windows }) => {
  const { length, width, height, roofPitch } = dimensions;
  const isWood = material === MaterialType.WOOD;
  const frameColor = isWood ? '#8B4513' : '#A9A9A9';
  const beamWidth = 0.1;

  const posts = useMemo(() => {
    const p = [];
    const spacing = 1.2;
    for (let x = -length / 2; x <= length / 2; x += spacing) {
      p.push([x, height / 2, -width / 2]);
      p.push([x, height / 2, width / 2]);
    }
    for (let z = -width / 2 + spacing; z < width / 2; z += spacing) {
      p.push([-length / 2, height / 2, z]);
      p.push([length / 2, height / 2, z]);
    }
    return p;
  }, [length, width, height]);

  const showFoundation = stage !== undefined;
  const showFraming = stage === ConstructionStage.FRAMING || stage === ConstructionStage.GLAZING || stage === ConstructionStage.FINISH;
  const showGlazing = stage === ConstructionStage.GLAZING || stage === ConstructionStage.FINISH;
  const showFinish = stage === ConstructionStage.FINISH;

  const lightColor = kelvinToHex(lighting.colorTemperature);

  // Door calculations
  const doorPos: [number, number, number] = useMemo(() => {
    switch (door.wall) {
      case 'front': return [length / 2, door.height / 2, door.offset];
      case 'back': return [-length / 2, door.height / 2, door.offset];
      case 'left': return [door.offset, door.height / 2, -width / 2];
      case 'right': return [door.offset, door.height / 2, width / 2];
      default: return [length / 2, door.height / 2, 0];
    }
  }, [door, length, width]);

  const doorRotY = useMemo(() => {
    switch (door.wall) {
      case 'front': return Math.PI / 2;
      case 'back': return -Math.PI / 2;
      case 'left': return 0;
      case 'right': return Math.PI;
      default: return 0;
    }
  }, [door.wall]);

  // Window calculations
  const windowPositions = useMemo(() => {
    if (!windows.enabled) return [];
    const positions = [];
    const wallDimension = (windows.wall === 'front' || windows.wall === 'back') ? width : length;
    const spacing = wallDimension / (windows.count + 1);

    for (let i = 1; i <= windows.count; i++) {
      const offset = (spacing * i) - (wallDimension / 2);
      let pos: [number, number, number] = [0, 0, 0];
      let rot: number = 0;

      switch (windows.wall) {
        case 'front': pos = [length / 2, windows.elevation + windows.height / 2, offset]; rot = Math.PI / 2; break;
        case 'back': pos = [-length / 2, windows.elevation + windows.height / 2, offset]; rot = -Math.PI / 2; break;
        case 'left': pos = [offset, windows.elevation + windows.height / 2, -width / 2]; rot = 0; break;
        case 'right': pos = [offset, windows.elevation + windows.height / 2, width / 2]; rot = Math.PI; break;
      }
      positions.push({ pos, rot });
    }
    return positions;
  }, [windows, length, width]);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01}>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#1a2e1a" />
      </mesh>

      {showFoundation && (
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[length + 0.15, 0.1, width + 0.15]} />
          <meshStandardMaterial color="#4a5568" />
        </mesh>
      )}

      {showFraming && posts.map((pos, i) => (
        <mesh key={`post-${i}`} position={[pos[0], pos[1], pos[2]]}>
          <boxGeometry args={[beamWidth, height, beamWidth]} />
          <meshStandardMaterial color={frameColor} />
        </mesh>
      ))}

      {showFraming && (
        <>
          <mesh position={[0, height, width / 2]}>
            <boxGeometry args={[length + beamWidth, beamWidth, beamWidth]} />
            <meshStandardMaterial color={frameColor} />
          </mesh>
          <mesh position={[0, height, -width / 2]}>
            <boxGeometry args={[length + beamWidth, beamWidth, beamWidth]} />
            <meshStandardMaterial color={frameColor} />
          </mesh>
          <mesh position={[length / 2, height, 0]}>
            <boxGeometry args={[beamWidth, beamWidth, width]} />
            <meshStandardMaterial color={frameColor} />
          </mesh>
          <mesh position={[-length / 2, height, 0]}>
            <boxGeometry args={[beamWidth, beamWidth, width]} />
            <meshStandardMaterial color={frameColor} />
          </mesh>
        </>
      )}

      {showFraming && (
        <group position={[0, height, 0]}>
          <mesh position={[0, roofPitch, 0]}>
            <boxGeometry args={[length, beamWidth, beamWidth]} />
            <meshStandardMaterial color={frameColor} />
          </mesh>
          {posts.filter(p => p[2] > 0).map((p, i) => (
             <group key={`rafter-group-${i}`} position={[p[0], 0, 0]}>
                <mesh position={[0, roofPitch/2, width/4]} rotation-x={-Math.atan(roofPitch/(width/2))}>
                   <boxGeometry args={[beamWidth * 0.8, Math.sqrt(Math.pow(roofPitch, 2) + Math.pow(width/2, 2)), beamWidth * 0.8]} />
                   <meshStandardMaterial color={frameColor} />
                </mesh>
                <mesh position={[0, roofPitch/2, -width/4]} rotation-x={Math.atan(roofPitch/(width/2))}>
                   <boxGeometry args={[beamWidth * 0.8, Math.sqrt(Math.pow(roofPitch, 2) + Math.pow(width/2, 2)), beamWidth * 0.8]} />
                   <meshStandardMaterial color={frameColor} />
                </mesh>
             </group>
          ))}
        </group>
      )}

      {/* Windows Visualization */}
      {showFraming && windows.enabled && windowPositions.map((win, idx) => (
        <group key={`window-${idx}`} position={win.pos} rotation-y={win.rot}>
           {/* Window Frame */}
           <mesh position={[-windows.width/2, 0, 0]}>
             <boxGeometry args={[0.05, windows.height, 0.05]} />
             <meshStandardMaterial color="#222" />
           </mesh>
           <mesh position={[windows.width/2, 0, 0]}>
             <boxGeometry args={[0.05, windows.height, 0.05]} />
             <meshStandardMaterial color="#222" />
           </mesh>
           <mesh position={[0, -windows.height/2, 0]}>
             <boxGeometry args={[windows.width + 0.05, 0.05, 0.05]} />
             <meshStandardMaterial color="#222" />
           </mesh>
           <mesh position={[0, windows.height/2, 0]}>
             <boxGeometry args={[windows.width + 0.05, 0.05, 0.05]} />
             <meshStandardMaterial color="#222" />
           </mesh>
           {/* Glass pane */}
           {showGlazing && (
             <mesh position={[0,0,0]}>
               <planeGeometry args={[windows.width, windows.height]} />
               <meshPhysicalMaterial color="#add8e6" transmission={1} thickness={0.1} roughness={0.1} />
             </mesh>
           )}
        </group>
      ))}

      {/* Ventilation Visualization */}
      {showFraming && ventilation.enabled && (
        <group>
          {ventilation.type === VentType.ROOF && Array.from({ length: ventilation.quantity }).map((_, i) => (
            <mesh key={`vent-${i}`} position={[((i+1) * length / (ventilation.quantity+1)) - length/2, height + roofPitch/2, width/4]} rotation-x={-Math.atan(roofPitch/(width/2)) + Math.PI/2}>
              <boxGeometry args={[0.5, 0.5, 0.05]} />
              <meshStandardMaterial color="#444" />
            </mesh>
          ))}
          {ventilation.type === VentType.LOUVER && Array.from({ length: ventilation.quantity }).map((_, i) => (
            <mesh key={`louver-${i}`} position={[length/2, height/2, ((i+1) * width / (ventilation.quantity+1)) - width/2]} rotation-y={Math.PI/2}>
              <boxGeometry args={[0.6, 0.6, 0.05]} />
              <meshStandardMaterial color="#444" />
            </mesh>
          ))}
        </group>
      )}

      {showFraming && lighting.enabled && (
        <group position={[0, height - 0.2, 0]}>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[length * 0.8, 0.05, 0.05]} />
            <meshStandardMaterial color="#333" />
          </mesh>
          <mesh position={[0, -0.01, 0]}>
            <boxGeometry args={[length * 0.75, 0.02, 0.04]} />
            <meshStandardMaterial 
              emissive={lightColor} 
              emissiveIntensity={lighting.intensity * 5} 
              color={lightColor}
            />
          </mesh>
          <pointLight 
            position={[0, -0.5, 0]} 
            intensity={lighting.intensity * 3} 
            color={lightColor} 
            distance={10} 
            decay={2}
          />
        </group>
      )}

      {showFraming && (
        <group position={doorPos} rotation-y={doorRotY}>
          <mesh position={[-door.width / 2, 0, 0]}>
            <boxGeometry args={[beamWidth, door.height, beamWidth]} />
            <meshStandardMaterial color={frameColor} />
          </mesh>
          <mesh position={[door.width / 2, 0, 0]}>
            <boxGeometry args={[beamWidth, door.height, beamWidth]} />
            <meshStandardMaterial color={frameColor} />
          </mesh>
          <mesh position={[0, door.height / 2, 0]}>
            <boxGeometry args={[door.width + beamWidth, beamWidth, beamWidth]} />
            <meshStandardMaterial color={frameColor} />
          </mesh>
          
          {showFinish && (
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[door.width - 0.05, door.height - 0.05, 0.05]} />
              <meshStandardMaterial color="#444" metalness={0.5} roughness={0.2} />
            </mesh>
          )}
        </group>
      )}

      {showGlazing && (
        <group>
          <mesh position={[0, height / 2, width / 2]} opacity={0.3} transparent>
            <planeGeometry args={[length, height]} />
            <meshPhysicalMaterial color="#add8e6" transmission={0.9} thickness={0.5} roughness={0} />
          </mesh>
          <mesh position={[0, height / 2, -width / 2]} rotation-y={Math.PI} opacity={0.3} transparent>
            <planeGeometry args={[length, height]} />
            <meshPhysicalMaterial color="#add8e6" transmission={0.9} thickness={0.5} roughness={0} />
          </mesh>
          <mesh position={[length / 2, height / 2, 0]} rotation-y={Math.PI / 2} opacity={0.3} transparent>
            <planeGeometry args={[width, height]} />
            <meshPhysicalMaterial color="#add8e6" transmission={0.9} thickness={0.5} roughness={0} />
          </mesh>
          <mesh position={[-length / 2, height / 2, 0]} rotation-y={-Math.PI / 2} opacity={0.3} transparent>
            <planeGeometry args={[width, height]} />
            <meshPhysicalMaterial color="#add8e6" transmission={0.9} thickness={0.5} roughness={0} />
          </mesh>
          <group position={[0, height, 0]}>
             <mesh position={[0, roofPitch/2, width/4]} rotation-x={-Math.atan(roofPitch/(width/2)) + Math.PI/2} opacity={0.3} transparent>
                <planeGeometry args={[length, Math.sqrt(Math.pow(roofPitch, 2) + Math.pow(width/2, 2))]} />
                <meshPhysicalMaterial color="#add8e6" transmission={0.9} thickness={0.5} roughness={0} />
             </mesh>
             <mesh position={[0, roofPitch/2, -width/4]} rotation-x={Math.atan(roofPitch/(width/2)) + Math.PI/2} opacity={0.3} transparent>
                <planeGeometry args={[length, Math.sqrt(Math.pow(roofPitch, 2) + Math.pow(width/2, 2))]} />
                <meshPhysicalMaterial color="#add8e6" transmission={0.9} thickness={0.5} roughness={0} />
             </mesh>
          </group>
        </group>
      )}

      {showFinish && (
        <group>
          {/* Work Bench */}
          <mesh position={[0, 0.8, -width / 2 + 0.5]}>
            <boxGeometry args={[length - 0.4, 0.05, 0.8]} />
            <meshStandardMaterial color={frameColor} />
          </mesh>
          {/* Interior Shelving */}
          <mesh position={[0, 1.4, -width / 2 + 0.3]}>
            <boxGeometry args={[length - 0.8, 0.03, 0.4]} />
            <meshStandardMaterial color={frameColor} />
          </mesh>
          
          {/* Decorative Plants (Spheres and Cones for stylized look) */}
          {Array.from({ length: 5 }).map((_, i) => (
            <group key={`plant-${i}`} position={[((i+1) * length/6) - length/2, 0.9, -width/2 + 0.5]}>
              <mesh position={[0, 0.1, 0]}>
                <cylinderGeometry args={[0.08, 0.1, 0.15]} />
                <meshStandardMaterial color="#5D4037" />
              </mesh>
              <mesh position={[0, 0.3, 0]}>
                <sphereGeometry args={[0.15]} />
                <meshStandardMaterial color="#2E7D32" />
              </mesh>
            </group>
          ))}
          
          {/* More plants on upper shelf */}
          {Array.from({ length: 3 }).map((_, i) => (
            <group key={`up-plant-${i}`} position={[((i+1) * length/4) - length/2, 1.5, -width/2 + 0.3]}>
              <mesh position={[0, 0.05, 0]}>
                <cylinderGeometry args={[0.05, 0.07, 0.1]} />
                <meshStandardMaterial color="#5D4037" />
              </mesh>
              <mesh position={[0, 0.2, 0]}>
                <coneGeometry args={[0.1, 0.3]} />
                <meshStandardMaterial color="#388E3C" />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
};

const Greenhouse3D: React.FC<Greenhouse3DProps> = (props) => {
  return (
    <div className="w-full h-full relative cursor-move">
      <Canvas shadows>
        <PerspectiveCamera makeDefault position={[10, 10, 10]} fov={50} />
        <OrbitControls enableDamping minDistance={2} maxDistance={30} />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1.5} castShadow />
        <directionalLight position={[-10, 20, 10]} intensity={1} />
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        <Grid infiniteGrid position={[0, -0.01, 0]} fadeDistance={30} cellColor="#334155" sectionColor="#475569" />
        <GreenhouseModel {...props} />
      </Canvas>
    </div>
  );
};

export default Greenhouse3D;
