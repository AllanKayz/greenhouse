
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Hammer, 
  Layers, 
  Maximize, 
  Settings2, 
  Trees, 
  ChevronRight, 
  AlertCircle,
  FileText,
  Calculator,
  ShieldCheck,
  Zap,
  DoorOpen,
  Wind,
  TrendingDown,
  Sparkles,
  Layout,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2
} from 'lucide-react';
import Greenhouse3D from './components/Greenhouse3D';
import { ConstructionStage, GreenhouseDimensions, MaterialType, RoofStyle, MaterialItem, IntegrityReport, Severity, LightType, LightingConfig, DoorConfig, WallPlacement, VentilationConfig, VentType, OptimizationReport, WindowConfig } from './types';
import { getDesignAdvice, getMaterialOptimization } from './services/geminiService';

const App: React.FC = () => {
  // State
  const [dimensions, setDimensions] = useState<GreenhouseDimensions>({
    length: 4.0,
    width: 2.5,
    height: 2.2,
    roofPitch: 0.8
  });
  
  const [lighting, setLighting] = useState<LightingConfig>({
    enabled: false,
    type: LightType.LED,
    intensity: 0.8,
    colorTemperature: 4500
  });

  const [door, setDoor] = useState<DoorConfig>({
    width: 0.9,
    height: 2.0,
    wall: 'front',
    offset: 0
  });

  const [windows, setWindows] = useState<WindowConfig>({
    enabled: true,
    width: 0.8,
    height: 1.0,
    wall: 'right',
    count: 2,
    elevation: 0.8
  });

  const [ventilation, setVentilation] = useState<VentilationConfig>({
    enabled: true,
    type: VentType.ROOF,
    quantity: 2
  });

  const [stage, setStage] = useState<ConstructionStage>(ConstructionStage.FOUNDATION);
  const [material, setMaterial] = useState<MaterialType>(MaterialType.WOOD);
  const [roofStyle, setRoofStyle] = useState<RoofStyle>(RoofStyle.GABLED);
  const [aiReport, setAiReport] = useState<IntegrityReport | null>(null);
  const [optReport, setOptReport] = useState<OptimizationReport | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isAdviceLoading, setIsAdviceLoading] = useState(false);
  const [isOptLoading, setIsOptLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'design' | 'materials' | 'advice'>('design');
  const [isPreview, setIsPreview] = useState(false);

  // Calculate Materials
  const materialsList = useMemo((): MaterialItem[] => {
    const { length, width, height, roofPitch } = dimensions;
    const postSpacing = 1.2;
    const postCount = (Math.floor(length / postSpacing) + 1) * 2 + (Math.floor(width / postSpacing) - 1) * 2;
    const roofHypotenuse = Math.sqrt(Math.pow(roofPitch, 2) + Math.pow(width / 2, 2));
    const glazingArea = (2 * length * height) + (2 * width * height) + (2 * length * roofHypotenuse);
    const framingLinearMeters = (postCount * height) + (2 * length) + (2 * width) + (2 * length) + (postCount * roofHypotenuse);

    const items: MaterialItem[] = [
      { name: `${material} Posts (10x10cm)`, quantity: postCount, unit: 'pcs', category: 'Framing' },
      { name: `${material} Rails (5x10cm)`, quantity: Math.ceil(framingLinearMeters / 2.4), unit: '2.4m boards', category: 'Framing' },
      { name: 'Polycarbonate Panels', quantity: Math.ceil(glazingArea * 1.1), unit: 'm²', category: 'Glazing' },
      { name: 'Concrete Mix', quantity: Math.ceil((length * width * 0.1) / 0.02), unit: '25kg bags', category: 'Foundation' },
      { name: 'Structural Screws', quantity: 500, unit: 'pcs', category: 'Hardware' },
      { name: 'Door Handle & Hinges', quantity: 1, unit: 'set', category: 'Hardware' }
    ];

    if (lighting.enabled) {
      items.push({ name: `${lighting.type} Fixtures`, quantity: Math.ceil(length / 2), unit: 'units', category: 'Lighting' });
    }
    if (ventilation.enabled) {
      items.push({ name: `${ventilation.type} Units`, quantity: ventilation.quantity, unit: 'pcs', category: 'Environmental' });
    }
    if (windows.enabled) {
      items.push({ name: `Window Frame Kit`, quantity: windows.count, unit: 'sets', category: 'Framing' });
      items.push({ name: `Window Glass (${windows.width}x${windows.height}m)`, quantity: windows.count, unit: 'pcs', category: 'Glazing' });
    }

    return items;
  }, [dimensions, material, lighting, ventilation, windows]);

  // AI Handlers
  const handleGetAdvice = async () => {
    setIsAdviceLoading(true);
    const result = await getDesignAdvice(dimensions, material);
    if (typeof result === 'string') setErrorText(result);
    else setAiReport(result);
    setIsAdviceLoading(false);
    setActiveTab('advice');
  };

  const handleGetOptimization = async () => {
    setIsOptLoading(true);
    const result = await getMaterialOptimization(dimensions, material, materialsList);
    if (typeof result === 'string') setErrorText(result);
    else setOptReport(result);
    setIsOptLoading(false);
  };

  const handleDimChange = (key: keyof GreenhouseDimensions, val: string) => {
    const n = parseFloat(val);
    if (!isNaN(n)) setDimensions(prev => ({ ...prev, [key]: n }));
  };

  const handleDoorChange = (key: keyof DoorConfig, val: any) => setDoor(prev => ({ ...prev, [key]: val }));
  const handleWindowChange = (key: keyof WindowConfig, val: any) => setWindows(prev => ({ ...prev, [key]: val }));

  return (
    <div className="flex h-screen w-full bg-slate-900 overflow-hidden text-slate-100">
      <aside className={`w-80 flex-shrink-0 border-r border-slate-700 flex flex-col z-20 bg-slate-800/90 backdrop-blur-lg transition-transform duration-500 ${isPreview ? '-translate-x-full absolute' : 'translate-x-0 relative'}`}>
        <div className="p-6 border-b border-slate-700 flex items-center gap-3">
          <Trees className="text-emerald-400" size={28} />
          <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">Architect 3D</h1>
        </div>

        <nav className="flex p-2 gap-1 border-b border-slate-700 bg-slate-900/50">
          <button onClick={() => setActiveTab('design')} className={`flex-1 py-2 px-1 text-xs font-medium rounded transition ${activeTab === 'design' ? 'bg-slate-700 text-emerald-400' : 'text-slate-400 hover:text-white'}`}>Design</button>
          <button onClick={() => setActiveTab('materials')} className={`flex-1 py-2 px-1 text-xs font-medium rounded transition ${activeTab === 'materials' ? 'bg-slate-700 text-emerald-400' : 'text-slate-400 hover:text-white'}`}>Materials</button>
          <button onClick={() => setActiveTab('advice')} className={`flex-1 py-2 px-1 text-xs font-medium rounded transition ${activeTab === 'advice' ? 'bg-slate-700 text-emerald-400' : 'text-slate-400 hover:text-white'}`}>Integrity</button>
        </nav>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {activeTab === 'design' && (
            <>
              <section>
                <h3 className="text-xs uppercase font-bold text-slate-500 mb-4 flex items-center gap-2"><Layers size={14} /> Stage</h3>
                <div className="grid grid-cols-2 gap-2">
                  {Object.values(ConstructionStage).map((s) => (
                    <button key={s} onClick={() => setStage(s)} className={`py-2 px-3 text-sm rounded border transition ${stage === s ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-700 hover:bg-slate-700 text-slate-400'}`}>{s}</button>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="text-xs uppercase font-bold text-slate-500 flex items-center gap-2"><Maximize size={14} /> Dimensions (m)</h3>
                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(dimensions).map(([key, val]) => (
                    <div key={key}>
                      <label className="block text-[10px] text-slate-400 mb-1 capitalize">{key}</label>
                      <input type="number" step="0.1" value={val} onChange={(e) => handleDimChange(key as any, e.target.value)} className="w-full bg-slate-700 border border-slate-600 rounded p-2 text-sm text-white" />
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs uppercase font-bold text-slate-500 flex items-center gap-2"><Layout size={14} /> Windows</h3>
                  <button onClick={() => handleWindowChange('enabled', !windows.enabled)} className={`text-[10px] px-2 py-0.5 rounded border transition ${windows.enabled ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-slate-700 border-slate-600 text-slate-400'}`}>{windows.enabled ? 'On' : 'Off'}</button>
                </div>
                {windows.enabled && (
                   <div className="p-3 bg-slate-900/40 rounded border border-slate-700 space-y-4">
                      <div className="grid grid-cols-4 gap-1">
                        {['front', 'back', 'left', 'right'].map((w) => (
                          <button key={w} onClick={() => handleWindowChange('wall', w)} className={`text-[10px] py-1 rounded border capitalize ${windows.wall === w ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-slate-700 border-slate-600 text-slate-400'}`}>{w}</button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Count</label>
                          <input type="number" min="1" max="5" value={windows.count} onChange={e => handleWindowChange('count', parseInt(e.target.value))} className="w-full bg-slate-700 border border-slate-600 rounded p-1.5 text-xs text-white" />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Elevation (m)</label>
                          <input type="number" step="0.1" value={windows.elevation} onChange={e => handleWindowChange('elevation', parseFloat(e.target.value))} className="w-full bg-slate-700 border border-slate-600 rounded p-1.5 text-xs text-white" />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Width (m)</label>
                          <input type="number" step="0.1" value={windows.width} onChange={e => handleWindowChange('width', parseFloat(e.target.value))} className="w-full bg-slate-700 border border-slate-600 rounded p-1.5 text-xs text-white" />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">Height (m)</label>
                          <input type="number" step="0.1" value={windows.height} onChange={e => handleWindowChange('height', parseFloat(e.target.value))} className="w-full bg-slate-700 border border-slate-600 rounded p-1.5 text-xs text-white" />
                        </div>
                      </div>
                   </div>
                )}
              </section>

              <section className="space-y-4">
                <h3 className="text-xs uppercase font-bold text-slate-500 flex items-center gap-2"><Wind size={14} /> Ventilation</h3>
                <div className="p-3 bg-slate-900/40 rounded border border-slate-700 space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] text-slate-400">Enabled</label>
                    <input type="checkbox" checked={ventilation.enabled} onChange={e => setVentilation(v => ({...v, enabled: e.target.checked}))} />
                  </div>
                  {ventilation.enabled && (
                    <>
                      <select value={ventilation.type} onChange={e => setVentilation(v => ({...v, type: e.target.value as VentType}))} className="w-full bg-slate-700 border border-slate-600 rounded p-1.5 text-xs text-white">
                        {Object.values(VentType).map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400 mb-1"><span>Quantity</span><span>{ventilation.quantity}</span></div>
                        <input type="range" min="1" max="6" step="1" value={ventilation.quantity} onChange={e => setVentilation(v => ({...v, quantity: parseInt(e.target.value)}))} className="w-full accent-emerald-500" />
                      </div>
                    </>
                  )}
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="text-xs uppercase font-bold text-slate-500 flex items-center gap-2"><DoorOpen size={14} /> Entrance</h3>
                <div className="grid grid-cols-2 gap-4 p-3 bg-slate-900/40 rounded border border-slate-700">
                  <div className="col-span-2">
                    <div className="grid grid-cols-4 gap-1">
                      {['front', 'back', 'left', 'right'].map((w) => (
                        <button key={w} onClick={() => handleDoorChange('wall', w)} className={`text-[10px] py-1 rounded border capitalize ${door.wall === w ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-slate-700 border-slate-600 text-slate-400'}`}>{w}</button>
                      ))}
                    </div>
                  </div>
                  <div><input type="number" step="0.1" value={door.width} onChange={(e) => handleDoorChange('width', parseFloat(e.target.value))} className="w-full bg-slate-700 border border-slate-600 rounded p-1.5 text-xs text-white" /></div>
                  <div><input type="number" step="0.1" value={door.height} onChange={(e) => handleDoorChange('height', parseFloat(e.target.value))} className="w-full bg-slate-700 border border-slate-600 rounded p-1.5 text-xs text-white" /></div>
                </div>
              </section>
              
              <button onClick={handleGetAdvice} disabled={isAdviceLoading} className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 font-bold py-3 rounded-lg shadow-lg shadow-emerald-900/20">
                {isAdviceLoading ? 'Analyzing...' : <><ShieldCheck size={18} /> Audit Integrity</>}
              </button>
            </>
          )}

          {activeTab === 'materials' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xs uppercase font-bold text-slate-500 flex items-center gap-2"><Calculator size={14} /> BOM List</h3>
                <button onClick={handleGetOptimization} disabled={isOptLoading} className="flex items-center gap-1 text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-1 rounded border border-emerald-500/20 hover:bg-emerald-500/20 transition">
                  <Sparkles size={12} /> {isOptLoading ? 'Optimizing...' : 'Optimize'}
                </button>
              </div>
              
              {optReport && (
                <div className="p-4 bg-emerald-900/20 border border-emerald-500/30 rounded-lg space-y-3 animate-in fade-in slide-in-from-top-2">
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-bold text-emerald-400 flex items-center gap-1"><TrendingDown size={14} /> Potential Savings</p>
                    <span className="text-sm font-bold text-white bg-emerald-600 px-2 py-0.5 rounded-full">{optReport.estimatedSavings}</span>
                  </div>
                  <ul className="space-y-1">
                    {optReport.suggestions.slice(0, 2).map((s, i) => (
                      <li key={i} className="text-[10px] text-emerald-100/70 leading-relaxed list-disc list-inside">{s}</li>
                    ))}
                  </ul>
                  <button onClick={() => setOptReport(null)} className="text-[10px] text-slate-400 hover:text-white underline">Dismiss</button>
                </div>
              )}

              <div className="space-y-2">
                {materialsList.map((item, idx) => (
                  <div key={idx} className="bg-slate-700/30 p-2.5 rounded border border-slate-700 flex justify-between items-center">
                    <div><p className="text-xs font-medium">{item.name}</p></div>
                    <div className="text-right font-bold text-emerald-400 text-xs">{item.quantity} {item.unit}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'advice' && (
            <div className="space-y-6">
              <h3 className="text-xs uppercase font-bold text-slate-500 flex items-center gap-2"><FileText size={14} /> Report</h3>
              {aiReport ? (
                <div className="space-y-6">
                  <p className="text-xs text-emerald-100/90 italic leading-relaxed">"{aiReport.summary}"</p>
                  <div className="space-y-2">
                    {aiReport.flags.map((flag, i) => (
                      <div key={i} className={`p-3 rounded border text-xs ${flag.severity === 'high' ? 'bg-red-900/20 border-red-900/50 text-red-400' : 'bg-amber-900/20 border-amber-900/50 text-amber-400'}`}>
                        <p className="font-bold">{flag.title}</p>
                        <p className="opacity-70">{flag.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : <div className="text-center py-20 text-slate-500 text-xs">No analysis yet.</div>}
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 relative transition-all duration-500">
        <div className="absolute top-6 left-6 z-30">
          <button 
            onClick={() => setIsPreview(!isPreview)} 
            className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold shadow-2xl transition-all ${isPreview ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-600'}`}
          >
            {isPreview ? <><EyeOff size={18} /> Exit Preview</> : <><Eye size={18} /> Finished Preview</>}
          </button>
        </div>

        <Greenhouse3D 
          dimensions={dimensions} 
          stage={isPreview ? ConstructionStage.FINISH : stage} 
          material={material} 
          roofStyle={roofStyle} 
          lighting={lighting} 
          door={door} 
          ventilation={ventilation} 
          windows={windows} 
        />
        
        <div className={`absolute top-6 right-6 flex gap-3 pointer-events-none transition-opacity duration-500 ${isPreview ? 'opacity-30' : 'opacity-100'}`}>
          <div className="bg-slate-800/80 backdrop-blur border border-slate-700 p-4 rounded-xl shadow-xl">
            <p className="text-[10px] text-slate-400 uppercase font-bold mb-1">Area</p>
            <p className="text-xl font-bold">{(dimensions.length * dimensions.width).toFixed(1)} <span className="text-xs text-slate-500">m²</span></p>
          </div>
          <div className="bg-slate-800/80 backdrop-blur border border-slate-700 p-4 rounded-xl shadow-xl">
            <p className="text-[10px] text-slate-400 uppercase font-bold mb-1">Volume</p>
            <p className="text-xl font-bold">{(dimensions.length * dimensions.width * (dimensions.height + dimensions.roofPitch / 2)).toFixed(1)} <span className="text-xs text-slate-500">m³</span></p>
          </div>
        </div>

        <div className={`absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-slate-800/80 backdrop-blur-xl border border-white/10 p-3 rounded-2xl shadow-2xl transition-all duration-500 ${isPreview ? 'opacity-0 pointer-events-none translate-y-10' : 'opacity-100 translate-y-0'}`}>
          {Object.values(ConstructionStage).map((s, idx) => (
            <React.Fragment key={s}>
              <button onClick={() => setStage(s)} className={`flex flex-col items-center gap-1 transition-all ${stage === s ? 'scale-110 opacity-100' : 'opacity-40 hover:opacity-100'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 text-xs transition ${stage === s ? 'bg-emerald-600 border-emerald-400' : 'bg-slate-700 border-slate-600'}`}>{idx + 1}</div>
                <span className="text-[8px] font-bold uppercase">{s}</span>
              </button>
              {idx < 3 && <ChevronRight className="text-slate-600" size={14} />}
            </React.Fragment>
          ))}
        </div>

        {isPreview && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none border-2 border-emerald-500/10 w-[95%] h-[95%] rounded-[3rem] animate-pulse" />
        )}
      </main>
    </div>
  );
};

export default App;
