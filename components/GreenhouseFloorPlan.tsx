
import React, { useState, useRef, useMemo } from 'react';
import { GreenhouseDimensions, LayoutObject, LayoutObjectType, VentilationConfig, VentType } from '../types';
import { 
  Trash2, 
  Move, 
  Droplets, 
  Grid3x3, 
  Footprints, 
  Wind, 
  ArrowUpToLine, 
  Columns, 
  Plus, 
  Minus, 
  Info, 
  ThermometerSnowflake, 
  RotateCcw, 
  RotateCw, 
  X, 
  Scissors, 
  MousePointer2, 
  Magnet, 
  Maximize2,
  Layers,
  Eye,
  EyeOff,
  Ruler
} from 'lucide-react';

interface GreenhouseFloorPlanProps {
  dimensions: GreenhouseDimensions;
  onUpdateLayout: (layout: LayoutObject[]) => void;
  ventilation: VentilationConfig;
  onUpdateVentilation: (config: VentilationConfig) => void;
}

const GreenhouseFloorPlan: React.FC<GreenhouseFloorPlanProps> = ({ dimensions, onUpdateLayout, ventilation, onUpdateVentilation }) => {
  const { length, width, spanCount, layout } = dimensions;
  const totalWidth = width * spanCount;
  
  const padding = 4;
  const vbWidth = length + padding * 2;
  const vbHeight = totalWidth + padding * 2;
  const minX = -length / 2 - padding;
  const minY = -totalWidth / 2 - padding;

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resizingId, setResizingId] = useState<string | null>(null);
  const [resizeHandle, setResizeHandle] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, z: 0 });
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [snapLines, setSnapLines] = useState<{ x?: number; z?: number } | null>(null);
  
  const [visibleLayers, setVisibleLayers] = useState<Record<LayoutObjectType, boolean>>({
    [LayoutObjectType.BENCH]: true,
    [LayoutObjectType.PATHWAY]: true,
    [LayoutObjectType.IRRIGATION]: true,
    [LayoutObjectType.HVAC_UNIT]: true
  });
  const [showLayerPanel, setShowLayerPanel] = useState(false);

  const svgRef = useRef<SVGSVGElement>(null);

  const GRID_SNAP = 0.5; 
  const SNAP_THRESHOLD = 0.2; 

  const handleRemove = (id: string) => {
    onUpdateLayout(layout.filter(l => l.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleAddObjectAtPos = (type: LayoutObjectType, x: number, z: number) => {
    if (!visibleLayers[type]) toggleLayer(type);

    const newObj: LayoutObject = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      x,
      z,
      width: type === LayoutObjectType.IRRIGATION ? 0.2 : type === LayoutObjectType.PATHWAY ? 0.8 : 1.2,
      length: type === LayoutObjectType.IRRIGATION ? length : type === LayoutObjectType.HVAC_UNIT ? 1.0 : length * 0.4,
      rotation: 0
    };
    onUpdateLayout([...layout, newObj]);
    setSelectedId(newObj.id);
  };

  const toggleLayer = (type: LayoutObjectType) => {
    setVisibleLayers(prev => ({ ...prev, [type]: !prev[type] }));
    if (selectedId) {
      const obj = layout.find(o => o.id === selectedId);
      if (obj && obj.type === type && visibleLayers[type]) setSelectedId(null);
    }
  };

  const handleUpdateObj = (id: string, updates: Partial<LayoutObject>) => {
    onUpdateLayout(layout.map(l => l.id === id ? { ...l, ...updates } : l));
  };

  const getSvgCoords = (e: any) => {
    if (!svgRef.current) return { x: 0, z: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * vbWidth + minX;
    const z = ((e.clientY - rect.top) / rect.height) * vbHeight + minY;
    return { x, z };
  };

  const onMouseDown = (e: React.MouseEvent, obj: LayoutObject) => {
    if (!visibleLayers[obj.type]) return;
    e.stopPropagation();
    setSelectedId(obj.id);
    const coords = getSvgCoords(e);
    setDraggingId(obj.id);
    setDragOffset({ x: coords.x - obj.x, z: coords.z - obj.z });
  };

  const onResizeStart = (e: React.MouseEvent, id: string, handle: string) => {
    e.stopPropagation();
    setResizingId(id);
    setResizeHandle(handle);
  };

  const onMouseMove = (e: React.MouseEvent) => {
    const coords = getSvgCoords(e);

    if (resizingId && resizeHandle) {
      const obj = layout.find(o => o.id === resizingId);
      if (!obj) return;

      const dx = coords.x - obj.x;
      const dz = coords.z - obj.z;
      const angleRad = -((obj.rotation || 0) * Math.PI) / 180;
      const localX = dx * Math.cos(angleRad) - dz * Math.sin(angleRad);
      const localZ = dx * Math.sin(angleRad) + dz * Math.cos(angleRad);

      let newLength = obj.length;
      let newWidth = obj.width;

      if (resizeHandle.includes('r') || resizeHandle.includes('l')) {
        newLength = Math.max(0.2, Math.abs(localX) * 2);
      }
      if (resizeHandle.includes('t') || resizeHandle.includes('b')) {
        newWidth = Math.max(0.2, Math.abs(localZ) * 2);
      }

      if (snapEnabled) {
        newLength = Math.round(newLength / GRID_SNAP) * GRID_SNAP;
        newWidth = Math.round(newWidth / GRID_SNAP) * GRID_SNAP;
      }

      handleUpdateObj(resizingId, { 
        length: Math.max(0.2, newLength), 
        width: Math.max(0.2, newWidth) 
      });
      return;
    }

    if (draggingId === null) return;
    
    let targetX = coords.x - dragOffset.x;
    let targetZ = coords.z - dragOffset.z;
    
    let activeSnapLines: { x?: number; z?: number } | null = null;

    if (snapEnabled) {
      const dragged = layout.find(o => o.id === draggingId);
      if (dragged) {
        // Collect all potential snap points (X and Z guidelines)
        const guidelinesX = new Set<number>();
        const guidelinesZ = new Set<number>();

        // 1. Grid Guidelines
        for (let i = Math.floor(minX); i <= Math.ceil(minX + vbWidth); i += GRID_SNAP) {
          guidelinesX.add(i);
        }
        for (let i = Math.floor(minY); i <= Math.ceil(minY + vbHeight); i += GRID_SNAP) {
          guidelinesZ.add(i);
        }

        // 2. Greenhouse Boundary Guidelines
        guidelinesX.add(-length / 2);
        guidelinesX.add(length / 2);
        guidelinesX.add(0);
        guidelinesZ.add(-totalWidth / 2);
        guidelinesZ.add(totalWidth / 2);
        guidelinesZ.add(0);

        // 3. Other Object Guidelines
        layout.forEach(other => {
          if (other.id === draggingId || !visibleLayers[other.type]) return;
          guidelinesX.add(other.x);
          guidelinesX.add(other.x - other.length / 2);
          guidelinesX.add(other.x + other.length / 2);
          guidelinesZ.add(other.z);
          guidelinesZ.add(other.z - other.width / 2);
          guidelinesZ.add(other.z + other.width / 2);
        });

        // Test all points of the dragged object (min, mid, max) against guidelines
        const testPointsX = [targetX - dragged.length / 2, targetX, targetX + dragged.length / 2];
        const testPointsZ = [targetZ - dragged.width / 2, targetZ, targetZ + dragged.width / 2];

        let bestDeltaX = Infinity;
        let bestSnapX = targetX;

        testPointsX.forEach((pt, idx) => {
          guidelinesX.forEach(guide => {
            const delta = pt - guide;
            if (Math.abs(delta) < SNAP_THRESHOLD && Math.abs(delta) < Math.abs(bestDeltaX)) {
              bestDeltaX = delta;
              // Resulting center targetX is guide - (relative position of pt to targetX)
              const offsetFromCenter = idx === 0 ? -dragged.length / 2 : idx === 1 ? 0 : dragged.length / 2;
              bestSnapX = guide - offsetFromCenter;
              activeSnapLines = { ...activeSnapLines, x: guide };
            }
          });
        });

        let bestDeltaZ = Infinity;
        let bestSnapZ = targetZ;

        testPointsZ.forEach((pt, idx) => {
          guidelinesZ.forEach(guide => {
            const delta = pt - guide;
            if (Math.abs(delta) < SNAP_THRESHOLD && Math.abs(delta) < Math.abs(bestDeltaZ)) {
              bestDeltaZ = delta;
              const offsetFromCenter = idx === 0 ? -dragged.width / 2 : idx === 1 ? 0 : dragged.width / 2;
              bestSnapZ = guide - offsetFromCenter;
              activeSnapLines = { ...activeSnapLines, z: guide };
            }
          });
        });

        if (bestDeltaX !== Infinity) targetX = bestSnapX;
        if (bestDeltaZ !== Infinity) targetZ = bestSnapZ;
      }
    }

    targetX = Math.max(-length/2, Math.min(length/2, targetX));
    targetZ = Math.max(-totalWidth/2, Math.min(totalWidth/2, targetZ));

    setSnapLines(activeSnapLines);
    handleUpdateObj(draggingId, { x: targetX, z: targetZ });
  };

  const onMouseUp = () => {
    setDraggingId(null);
    setResizingId(null);
    setResizeHandle(null);
    setSnapLines(null);
  };

  const handleRotate = (id: string, delta: number = 45) => {
    const obj = layout.find(l => l.id === id);
    if (obj) {
      const currentRotation = obj.rotation || 0;
      const nextRotation = (currentRotation + delta) % 360;
      handleUpdateObj(id, { rotation: nextRotation < 0 ? 360 + nextRotation : nextRotation });
    }
  };

  const selectedObject = useMemo(() => layout.find(o => o.id === selectedId), [layout, selectedId]);

  return (
    <div className="w-full h-full bg-[#050505] flex flex-col items-center p-12 overflow-hidden select-none">
      <div className="mb-8 flex flex-col items-center gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
        <div className="flex p-2 bg-white/5 backdrop-blur-3xl rounded-[28px] border border-white/5 shadow-2xl items-center">
          {[
            { type: LayoutObjectType.BENCH, icon: Grid3x3, label: 'Bench', color: 'text-emerald-400' },
            { type: LayoutObjectType.PATHWAY, icon: Footprints, label: 'Path', color: 'text-slate-400' },
            { type: LayoutObjectType.IRRIGATION, icon: Droplets, label: 'Drip', color: 'text-sky-400' },
            { type: LayoutObjectType.HVAC_UNIT, icon: ThermometerSnowflake, label: 'HVAC', color: 'text-orange-400' }
          ].map((item) => (
            <button 
              key={item.type}
              onClick={() => handleAddObjectAtPos(item.type, 0, 0)}
              className="flex items-center gap-3 px-6 py-4 hover:bg-white/5 rounded-2xl transition-all active:scale-95 group"
            >
              <item.icon size={18} className={`${item.color} group-hover:scale-110 transition-transform`} />
              <span className="text-[10px] font-black uppercase text-slate-300 tracking-widest">{item.label}</span>
            </button>
          ))}
          
          <div className="w-[1px] h-8 bg-white/10 mx-3" />
          
          <button 
            disabled={!selectedId}
            onClick={() => selectedId && handleRotate(selectedId, 45)}
            className={`flex items-center gap-3 px-6 py-4 rounded-2xl transition-all active:scale-90 group ${selectedId ? 'text-amber-400 hover:bg-white/5' : 'text-slate-700 opacity-50 cursor-not-allowed'}`}
          >
            <RotateCw size={18} className="group-hover:rotate-45 transition-transform" />
            <span className="text-[10px] font-black uppercase tracking-widest">Rotate</span>
          </button>

          <div className="w-[1px] h-8 bg-white/10 mx-3" />
          
          <button 
            onClick={() => setSnapEnabled(!snapEnabled)}
            className={`flex items-center gap-3 px-6 py-4 rounded-2xl transition-all active:scale-95 ${snapEnabled ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-500 hover:text-white'}`}
          >
            <Magnet size={18} className={!snapEnabled ? 'opacity-40 rotate-12' : ''} />
            <span className="text-[10px] font-black uppercase tracking-widest">{snapEnabled ? 'Snap On' : 'Snap Off'}</span>
          </button>

          <div className="w-[1px] h-8 bg-white/10 mx-3" />

          <button 
            onClick={() => setShowLayerPanel(!showLayerPanel)}
            className={`flex items-center gap-3 px-6 py-4 rounded-2xl transition-all active:scale-95 ${showLayerPanel ? 'text-sky-400 bg-sky-500/10' : 'text-slate-500 hover:text-white'}`}
          >
            <Layers size={18} />
            <span className="text-[10px] font-black uppercase tracking-widest">Layers</span>
          </button>
        </div>
        <p className="text-[9px] text-slate-600 font-bold uppercase tracking-[0.3em]">Precision Engineering • Pro-Snap Active</p>
      </div>

      <div className="relative flex-1 w-full bg-[#080808] border border-white/5 rounded-[48px] shadow-inner overflow-hidden flex items-center justify-center">
        <svg 
          ref={svgRef}
          viewBox={`${minX} ${minY} ${vbWidth} ${vbHeight}`}
          className="max-h-[85%] max-w-[85%] overflow-visible"
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
          onClick={() => setSelectedId(null)}
        >
          <defs>
            <pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse">
              <path d="M 1 0 L 0 0 0 1" fill="none" stroke="#ffffff0a" strokeWidth="0.05"/>
            </pattern>
            <pattern id="subgrid" width="0.2" height="0.2" patternUnits="userSpaceOnUse">
              <path d="M 0.2 0 L 0 0 0 0.2" fill="none" stroke="#ffffff04" strokeWidth="0.02"/>
            </pattern>
            <filter id="selectionGlow">
                <feGaussianBlur stdDeviation="0.15" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>
          
          <rect x={minX} y={minY} width={vbWidth} height={vbHeight} fill="url(#subgrid)" />
          <rect x={minX} y={minY} width={vbWidth} height={vbHeight} fill="url(#grid)" />

          {snapLines && (
            <g className="pointer-events-none transition-opacity duration-150">
              {snapLines.x !== undefined && (
                <>
                  <line x1={snapLines.x} y1={minY} x2={snapLines.x} y2={minY + vbHeight} stroke="#10b981" strokeWidth="0.02" strokeDasharray="0.1 0.1" />
                  <text x={snapLines.x + 0.1} y={minY + 0.5} fontSize="0.2" fill="#10b981" fontWeight="bold">X: {snapLines.x.toFixed(2)}m</text>
                </>
              )}
              {snapLines.z !== undefined && (
                <>
                  <line x1={minX} y1={snapLines.z} x2={minX + vbWidth} y2={snapLines.z} stroke="#10b981" strokeWidth="0.02" strokeDasharray="0.1 0.1" />
                  <text x={minX + 0.5} y={snapLines.z - 0.1} fontSize="0.2" fill="#10b981" fontWeight="bold">Z: {snapLines.z.toFixed(2)}m</text>
                </>
              )}
            </g>
          )}

          <rect x={-length/2} y={-totalWidth/2} width={length} height={totalWidth} fill="transparent" stroke="#ffffff10" strokeWidth="0.15" />

          {layout.map((obj) => {
            const isVisible = visibleLayers[obj.type];
            if (!isVisible) return null;

            const isSelected = selectedId === obj.id;
            const isDragging = draggingId === obj.id;
            const isResizing = resizingId === obj.id;
            
            return (
              <g 
                key={obj.id} 
                onMouseDown={(e) => onMouseDown(e, obj)}
                transform={`translate(${obj.x}, ${obj.z}) rotate(${obj.rotation || 0})`}
                className="cursor-move"
              >
                <rect
                  x={-obj.length / 2} y={-obj.width / 2} width={obj.length} height={obj.width}
                  fill={
                    obj.type === LayoutObjectType.BENCH ? "#065f46" : 
                    obj.type === LayoutObjectType.IRRIGATION ? "#0369a1" : 
                    obj.type === LayoutObjectType.HVAC_UNIT ? "#9a3412" : "#334155"
                  }
                  fillOpacity={isSelected || isDragging || isResizing ? 0.95 : 0.4}
                  stroke={isSelected ? "#10b981" : "#ffffff40"}
                  strokeWidth={isSelected ? "0.12" : "0.06"}
                  strokeDasharray={isDragging || isResizing ? "0.15 0.1" : "none"}
                  rx="0.08"
                  filter={isSelected ? "url(#selectionGlow)" : "none"}
                />

                {isSelected && !isDragging && !isResizing && (
                  <g className="animate-in fade-in zoom-in-95 duration-200">
                    <line x1="0" y1={-obj.width / 2} x2="0" y2={-obj.width / 2 - 0.7} stroke="#10b981" strokeWidth="0.04" />
                    <circle cx={0} cy={-obj.width / 2 - 0.7} r="0.22" fill="#10b981" className="cursor-pointer hover:scale-125 transition-transform" onClick={(e) => { e.stopPropagation(); handleRotate(obj.id, 45); }} />
                    
                    {['tl', 'tr', 'bl', 'br'].map(id => {
                      const lx = id.includes('l') ? -obj.length/2 : obj.length/2;
                      const ly = id.includes('t') ? -obj.width/2 : obj.width/2;
                      return (
                        <rect 
                          key={id} x={lx - 0.12} y={ly - 0.12} width="0.24" height="0.24" fill="white" stroke="#10b981" strokeWidth="0.04"
                          style={{ cursor: id === 'tl' || id === 'br' ? 'nwse-resize' : 'nesw-resize' }}
                          onMouseDown={(e) => onResizeStart(e, obj.id, id)}
                          rx="0.04"
                        />
                      );
                    })}
                  </g>
                )}

                <text x={0} y={0} textAnchor="middle" alignmentBaseline="middle" fontSize="0.25" fill="#fff" className={`font-black pointer-events-none uppercase tracking-tighter ${isSelected ? 'opacity-100' : 'opacity-20'}`}>
                  {obj.type.charAt(0)}
                </text>
              </g>
            );
          })}
        </svg>

        {showLayerPanel && (
          <div className="absolute top-10 right-10 p-6 bg-black/90 backdrop-blur-3xl border border-white/10 rounded-[32px] space-y-4 shadow-2xl min-w-[200px] animate-in slide-in-from-right-8 duration-300">
             <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                   <Layers size={14} className="text-sky-400" />
                   <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Layer Management</span>
                </div>
                <button onClick={() => setShowLayerPanel(false)} className="text-slate-500 hover:text-white transition-colors"><X size={14} /></button>
             </div>
             <div className="space-y-1">
                {[
                  { type: LayoutObjectType.BENCH, label: 'Benches', color: 'bg-emerald-500' },
                  { type: LayoutObjectType.PATHWAY, label: 'Pathways', color: 'bg-slate-500' },
                  { type: LayoutObjectType.IRRIGATION, label: 'Irrigation', color: 'bg-sky-500' },
                  { type: LayoutObjectType.HVAC_UNIT, label: 'HVAC Units', color: 'bg-orange-500' }
                ].map(layer => (
                  <button key={layer.type} onClick={() => toggleLayer(layer.type)} className={`w-full flex items-center justify-between p-3 rounded-2xl transition-all ${visibleLayers[layer.type] ? 'bg-white/5 text-white' : 'opacity-40 text-slate-500'}`}>
                    <div className="flex items-center gap-3"><div className={`w-2 h-2 rounded-full ${layer.color}`} /><span className="text-[10px] font-black uppercase tracking-widest">{layer.label}</span></div>
                    {visibleLayers[layer.type] ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                ))}
             </div>
          </div>
        )}

        <div className="absolute top-10 left-10 p-6 bg-black/80 backdrop-blur-3xl border border-white/10 rounded-[32px] space-y-6 shadow-2xl min-w-[220px]">
           <div className="flex items-center gap-3"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" /><span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Spatial Telemetry</span></div>
           <div className="grid grid-cols-2 gap-8">
              <div className="space-y-1.5"><p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">X POS</p><p className="text-xl font-mono font-black text-white">{selectedObject?.x.toFixed(2) || '0.00'}m</p></div>
              <div className="space-y-1.5"><p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Z POS</p><p className="text-xl font-mono font-black text-white">{selectedObject?.z.toFixed(2) || '0.00'}m</p></div>
           </div>
           <div className="pt-4 border-t border-white/5 space-y-2">
              <div className="flex items-center gap-2 text-[9px] text-slate-400 font-bold uppercase"><Maximize2 size={12} className="text-emerald-500" /> Area: {((selectedObject?.length || 0) * (selectedObject?.width || 0)).toFixed(1)} m²</div>
              <div className="flex items-center gap-2 text-[9px] text-slate-400 font-bold uppercase"><Ruler size={12} className="text-sky-500" /> Size: {selectedObject?.length.toFixed(1)}x{selectedObject?.width.toFixed(1)}m</div>
           </div>
        </div>

        {selectedObject && (
          <div className="absolute bottom-10 left-10 p-6 bg-black/95 backdrop-blur-3xl border border-emerald-500/20 rounded-[32px] shadow-2xl min-w-[300px] animate-in slide-in-from-left-8 duration-300">
             <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3"><div className="w-4 h-4 rounded-lg bg-emerald-500/20 flex items-center justify-center"><div className="w-2 h-2 rounded-full bg-emerald-500" /></div><span className="text-xs font-black text-white uppercase tracking-widest">{selectedObject.type}</span></div>
                <button onClick={() => handleRemove(selectedObject.id)} className="p-3 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-2xl transition-all"><Trash2 size={18} /></button>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><label className="text-[9px] text-slate-500 font-black uppercase tracking-wider">Length (M)</label><input type="number" step="0.1" value={selectedObject.length} onChange={(e) => handleUpdateObj(selectedObject.id, { length: parseFloat(e.target.value) || 0.1 })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-xs text-white font-mono outline-none focus:border-emerald-500/50" /></div>
                <div className="space-y-2"><label className="text-[9px] text-slate-500 font-black uppercase tracking-wider">Width (M)</label><input type="number" step="0.1" value={selectedObject.width} onChange={(e) => handleUpdateObj(selectedObject.id, { width: parseFloat(e.target.value) || 0.1 })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-xs text-white font-mono outline-none focus:border-emerald-500/50" /></div>
             </div>
             <div className="mt-6 flex gap-3">
                <button onClick={() => handleRotate(selectedObject.id, 45)} className="flex-1 flex items-center justify-center gap-3 py-4 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all"><RotateCw size={16} /> Rotate 45°</button>
                <button onClick={() => setSelectedId(null)} className="px-6 py-4 bg-white/5 rounded-2xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"><X size={16} /></button>
             </div>
          </div>
        )}
      </div>

      <div className="mt-10 flex gap-10 items-center animate-in fade-in slide-in-from-bottom-4 duration-700">
         <div className="flex items-center gap-3 text-[10px] font-black text-slate-600 uppercase tracking-[0.4em]"><Info size={14} /> Workspace Index</div>
         <div className="flex gap-6">
            {[{ color: 'bg-emerald-500', label: 'Benches' }, { color: 'bg-sky-500', label: 'Irrigation' }, { color: 'bg-orange-500', label: 'HVAC Units' }, { color: 'bg-slate-500', label: 'Pathways' }].map(sym => (
              <div key={sym.label} className="flex items-center gap-2.5"><div className={`w-2.5 h-2.5 rounded-full ${sym.color}`} /><span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{sym.label}</span></div>
            ))}
         </div>
      </div>
    </div>
  );
};

export default GreenhouseFloorPlan;
