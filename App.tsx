
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Hammer, 
  Layers, 
  Maximize2, 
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
  Factory,
  Droplets,
  ThermometerSnowflake,
  Cpu,
  MapPin,
  RefreshCw,
  Coins,
  Map as MapIcon,
  Sun,
  Activity,
  ExternalLink,
  Flame,
  Snowflake,
  Fan,
  Box
} from 'lucide-react';
import Greenhouse3D from './components/Greenhouse3D';
import GreenhouseFloorPlan from './components/GreenhouseFloorPlan';
import { 
  ConstructionStage, 
  GreenhouseDimensions, 
  MaterialType, 
  RoofStyle, 
  MaterialItem, 
  IntegrityReport, 
  Severity, 
  LightType, 
  LightingConfig, 
  DoorConfig, 
  WallPlacement, 
  VentilationConfig, 
  VentType, 
  OptimizationReport, 
  WindowConfig,
  GreenhouseScale,
  CoolingConfig,
  HydroponicSystem,
  PriceReport,
  LayoutObject,
  SolarConfig,
  SolarPanelType,
  LayoutObjectType,
  EnvironmentData,
  HVACConfig,
  HeaterType,
  ACType
} from './types';
import { getDesignAdvice, getMaterialOptimization, getLocalizedPrices, getEnvironmentData } from './services/geminiService';

const App: React.FC = () => {
  const safeParse = (val: string, fallback: number = 0): number => {
    const n = parseFloat(val);
    return isNaN(n) ? fallback : n;
  };

  const [dimensions, setDimensions] = useState<GreenhouseDimensions>({
    length: 12.0,
    width: 8.0,
    height: 4.5,
    roofPitch: 1.5,
    spanCount: 1,
    layout: []
  });
  
  const [scale, setScale] = useState<GreenhouseScale>(GreenhouseScale.RESIDENTIAL);
  
  const [cooling, setCooling] = useState<CoolingConfig>({
    wetPadEnabled: false,
    fanCount: 2,
    padThickness: 15
  });

  const [hvac, setHvac] = useState<HVACConfig>({
    heatingType: HeaterType.NONE,
    heatingPower: 20,
    coolingType: ACType.NONE,
    coolingCapacity: 12000,
    circulationFans: 2
  });

  const [solar, setSolar] = useState<SolarConfig>({
    enabled: false,
    type: SolarPanelType.THIN_FILM,
    coverage: 30
  });

  const [hydroponics, setHydroponics] = useState<HydroponicSystem>(HydroponicSystem.NONE);
  const [lighting, setLighting] = useState<LightingConfig>({
    enabled: true,
    type: LightType.LED,
    intensity: 0.8,
    colorTemperature: 5000
  });
  const [door, setDoor] = useState<DoorConfig>({
    width: 2.0,
    height: 2.5,
    wall: 'front',
    offset: 0
  });
  const [windows, setWindows] = useState<WindowConfig>({
    enabled: false,
    width: 1.5,
    height: 1.5,
    wall: 'right',
    count: 4,
    elevation: 2.0,
    offset: 0
  });
  const [ventilation, setVentilation] = useState<VentilationConfig>({
    enabled: true,
    type: VentType.ROOF,
    quantity: 4
  });

  const [stage, setStage] = useState<ConstructionStage>(ConstructionStage.FINISH);
  const [material, setMaterial] = useState<MaterialType>(MaterialType.STEEL);
  const [aiReport, setAiReport] = useState<IntegrityReport | null>(null);
  const [optReport, setOptReport] = useState<OptimizationReport | null>(null);
  const [priceReport, setPriceReport] = useState<PriceReport | null>(null);
  const [envData, setEnvData] = useState<EnvironmentData | null>(null);
  
  const [isAdviceLoading, setIsAdviceLoading] = useState(false);
  const [isOptLoading, setIsOptLoading] = useState(false);
  const [isPriceLoading, setIsPriceLoading] = useState(false);
  const [isEnvLoading, setIsEnvLoading] = useState(false);
  
  const [activeTab, setActiveTab] = useState<'design' | 'materials' | 'advice'>('design');
  const [isPreview, setIsPreview] = useState(false);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');

  const [coords, setCoords] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      }, (err) => {
        console.warn("Geolocation blocked or failed:", err);
      });
    }
  }, []);

  const energyMetrics = useMemo(() => {
    if (!solar.enabled) return { generation: 0, offset: 0 };
    const roofArea = dimensions.length * dimensions.width * dimensions.spanCount * 1.2; 
    const panelArea = (roofArea * solar.coverage) / 100;
    const efficiency = solar.type === SolarPanelType.MONO ? 0.22 : 0.12;
    const sunHours = envData?.peakSunHours || 4.5; 
    const dailyKWh = panelArea * efficiency * sunHours;
    return {
      generation: dailyKWh,
      offset: dailyKWh * 0.15 * 365 
    };
  }, [solar, dimensions, envData]);

  const baseMaterialsList = useMemo((): MaterialItem[] => {
    const { length, width, height, spanCount, layout } = dimensions;
    const totalArea = Math.max(0, length * width * Math.max(1, spanCount));
    const steelWeight = (totalArea * (scale === GreenhouseScale.COMMERCIAL ? 15 : 8)); 

    const items: MaterialItem[] = [
      { name: `Galvanized Structural Steel`, quantity: Math.ceil(steelWeight), unit: 'kg', category: 'Structure' },
      { name: `Polycarbonate (Twin-Wall)`, quantity: Math.ceil(totalArea * 1.4), unit: 'm²', category: 'Glazing' },
      { name: `Concrete Foundation`, quantity: Math.ceil(totalArea * 0.15), unit: 'm³', category: 'Foundation' },
    ];

    if (solar.enabled) {
      const roofArea = totalArea * 1.2;
      const count = Math.ceil((roofArea * solar.coverage / 100) / 1.6); 
      items.push({ name: `${solar.type} Solar Panels`, quantity: count, unit: 'pcs', category: 'Energy' });
      items.push({ name: 'Solar Mounting Rails', quantity: Math.ceil(count * 2.5), unit: 'm', category: 'Energy' });
    }

    if (hvac.heatingType !== HeaterType.NONE) {
      items.push({ name: `${hvac.heatingType} System`, quantity: 1, unit: 'unit', category: 'HVAC' });
    }

    if (hvac.coolingType !== ACType.NONE) {
      items.push({ name: `${hvac.coolingType} System`, quantity: 1, unit: 'unit', category: 'HVAC' });
    }

    if (hvac.circulationFans > 0) {
      items.push({ name: `HAF Circulation Fan`, quantity: hvac.circulationFans, unit: 'pcs', category: 'HVAC' });
    }

    const benches = layout.filter(l => l.type === LayoutObjectType.BENCH).length;
    if (benches > 0) {
      items.push({ name: 'Aluminum Bench Frames', quantity: benches, unit: 'sets', category: 'Internal' });
    }

    const irrigationLines = layout.filter(l => l.type === LayoutObjectType.IRRIGATION);
    if (irrigationLines.length > 0) {
      const totalIrrigationLen = irrigationLines.reduce((acc, curr) => acc + curr.length, 0);
      items.push({ name: 'Drip Irrigation Tubing (16mm)', quantity: Math.ceil(totalIrrigationLen * 1.1), unit: 'm', category: 'Irrigation' });
      items.push({ name: 'Pressure Compensated Emitters', quantity: Math.ceil(totalIrrigationLen * 2), unit: 'pcs', category: 'Irrigation' });
    }

    const pathways = layout.filter(l => l.type === LayoutObjectType.PATHWAY);
    if (pathways.length > 0) {
       const totalPathArea = pathways.reduce((acc, curr) => acc + (curr.length * curr.width), 0);
       items.push({ name: 'Pathway Gravel / Concrete', quantity: Math.ceil(totalPathArea * 0.05), unit: 'm³', category: 'Internal' });
    }

    if (cooling.wetPadEnabled) {
      items.push({ name: 'Cellulose Cooling Pad', quantity: Math.ceil(length * height * 0.8), unit: 'm²', category: 'Cooling' });
      items.push({ name: 'Recirculating Pump System', quantity: 1, unit: 'unit', category: 'Cooling' });
    }

    if (cooling.fanCount > 0) {
      items.push({ name: 'Industrial Exhaust Fan (50")', quantity: cooling.fanCount, unit: 'pcs', category: 'Cooling' });
    }

    if (hydroponics !== HydroponicSystem.NONE) {
      items.push({ name: `${hydroponics} Hardware Kit`, quantity: Math.max(1, spanCount), unit: 'sets', category: 'Production' });
    }

    return items;
  }, [dimensions, scale, cooling, hvac, hydroponics, solar]);

  const materialsList = useMemo(() => {
    if (!priceReport) return baseMaterialsList;
    return baseMaterialsList.map(item => {
      const priceEntry = priceReport.prices.find(p => p.name === item.name);
      return {
        ...item,
        unitCost: priceEntry ? priceEntry.cost : 0
      };
    });
  }, [baseMaterialsList, priceReport]);

  const totalEstimatedCost = useMemo(() => {
    return materialsList.reduce((sum, item) => sum + (item.quantity * (item.unitCost || 0)), 0);
  }, [materialsList]);

  const handleUpdatePrices = async () => {
    if (!coords) {
      alert("Location access required for local pricing.");
      return;
    }
    setIsPriceLoading(true);
    const materialNames = baseMaterialsList.map(m => m.name);
    const result = await getLocalizedPrices(coords.lat, coords.lng, materialNames);
    if (typeof result !== 'string') setPriceReport(result);
    setIsPriceLoading(false);
  };

  const handleFetchEnvData = async () => {
    if (!coords) return;
    setIsEnvLoading(true);
    const result = await getEnvironmentData(coords.lat, coords.lng);
    if (typeof result !== 'string') setEnvData(result);
    setIsEnvLoading(false);
  };

  useEffect(() => {
    if (coords && !priceReport && !isPriceLoading) {
      handleUpdatePrices();
    }
    if (coords && !envData && !isEnvLoading) {
      handleFetchEnvData();
    }
  }, [coords]);

  const handleDimChange = (key: keyof GreenhouseDimensions, val: any) => {
    if (key === 'layout') {
      setDimensions(prev => ({ ...prev, layout: val }));
      return;
    }
    let num = safeParse(val);
    if (key === 'spanCount') num = Math.max(1, Math.round(num));
    setDimensions(prev => ({ ...prev, [key]: num }));
  };

  const handleGetAdvice = async () => {
    setIsAdviceLoading(true);
    const result = await getDesignAdvice(dimensions, material);
    if (typeof result !== 'string') setAiReport(result);
    setIsAdviceLoading(false);
    setActiveTab('advice');
  };

  const handleGetOptimization = async () => {
    setIsOptLoading(true);
    const result = await getMaterialOptimization(dimensions, material, materialsList);
    if (typeof result !== 'string') setOptReport(result);
    setIsOptLoading(false);
  };

  return (
    <div className="flex h-screen w-full bg-slate-950 overflow-hidden text-slate-100">
      <aside className={`w-80 flex-shrink-0 border-r border-slate-800 flex flex-col z-20 bg-slate-900/95 backdrop-blur-xl transition-all duration-500 ${isPreview ? '-translate-x-full absolute' : 'translate-x-0 relative'}`}>
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Factory className="text-emerald-400" size={24} />
            <h1 className="text-lg font-black tracking-tighter text-white uppercase italic">AgroScale Pro</h1>
          </div>
        </div>

        <nav className="flex p-2 gap-1 border-b border-slate-800 bg-slate-950/50">
          <button onClick={() => setActiveTab('design')} className={`flex-1 py-2 text-xs font-bold rounded transition ${activeTab === 'design' ? 'bg-slate-800 text-emerald-400' : 'text-slate-500 hover:text-white'}`}>Structure</button>
          <button onClick={() => setActiveTab('materials')} className={`flex-1 py-2 text-xs font-bold rounded transition ${activeTab === 'materials' ? 'bg-slate-800 text-emerald-400' : 'text-slate-500 hover:text-white'}`}>Inventory</button>
          <button onClick={() => setActiveTab('advice')} className={`flex-1 py-2 text-xs font-bold rounded transition ${activeTab === 'advice' ? 'bg-slate-800 text-emerald-400' : 'text-slate-500 hover:text-white'}`}>Structural AI</button>
        </nav>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-thin scrollbar-thumb-slate-700">
          {activeTab === 'design' && (
            <>
              <section className="space-y-3">
                <h3 className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-2"><Maximize2 size={14} /> Operation Scale</h3>
                <div className="grid grid-cols-2 gap-2">
                  {[GreenhouseScale.RESIDENTIAL, GreenhouseScale.COMMERCIAL].map(s => (
                    <button key={s} onClick={() => setScale(s)} className={`py-2 text-xs rounded border transition ${scale === s ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-800 text-slate-500'}`}>{s}</button>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-2"><Cpu size={14} /> Engineering Parameters</h3>
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(dimensions).filter(([k]) => k !== 'layout').map(([key, val]) => (
                    <div key={key}>
                      <label className="block text-[10px] text-slate-400 mb-1 capitalize">{key === 'spanCount' ? 'Number of Spans' : key}</label>
                      <input 
                        type="number" 
                        value={val as any} 
                        onChange={(e) => handleDimChange(key as any, e.target.value)} 
                        className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-xs text-white focus:border-emerald-500 outline-none"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-2"><DoorOpen size={14} /> Primary Access (Doors)</h3>
                <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800 space-y-4">
                   <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[9px] text-slate-500 mb-1 uppercase tracking-wider font-bold">Placement Wall</label>
                        <select 
                          value={door.wall} 
                          onChange={e => setDoor(d => ({...d, wall: e.target.value as WallPlacement}))} 
                          className="w-full bg-slate-800 border border-slate-700 rounded p-1.5 text-xs text-white focus:border-emerald-500/50 outline-none"
                        >
                           <option value="front">Front</option>
                           <option value="back">Back</option>
                           <option value="left">Left</option>
                           <option value="right">Right</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] text-slate-500 mb-1 uppercase tracking-wider font-bold">Wall Offset (m)</label>
                        <input 
                          type="number" step="0.1" 
                          value={door.offset} 
                          onChange={e => setDoor(d => ({...d, offset: parseFloat(e.target.value) || 0}))} 
                          className="w-full bg-slate-800 border border-slate-700 rounded p-1.5 text-xs text-white focus:border-emerald-500/50 outline-none font-mono" 
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] text-slate-500 mb-1 uppercase tracking-wider font-bold">Width (m)</label>
                        <input 
                          type="number" step="0.1" 
                          value={door.width} 
                          onChange={e => setDoor(d => ({...d, width: parseFloat(e.target.value) || 0.1}))} 
                          className="w-full bg-slate-800 border border-slate-700 rounded p-1.5 text-xs text-white focus:border-emerald-500/50 outline-none font-mono" 
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] text-slate-500 mb-1 uppercase tracking-wider font-bold">Height (m)</label>
                        <input 
                          type="number" step="0.1" 
                          value={door.height} 
                          onChange={e => setDoor(d => ({...d, height: parseFloat(e.target.value) || 0.1}))} 
                          className="w-full bg-slate-800 border border-slate-700 rounded p-1.5 text-xs text-white focus:border-emerald-500/50 outline-none font-mono" 
                        />
                      </div>
                   </div>
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-2"><Box size={14} /> Secondary Apertures (Windows)</h3>
                <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800 space-y-5">
                   <div className="space-y-3">
                      <div className="flex items-center justify-between">
                         <span className="text-[10px] text-slate-300 font-bold uppercase tracking-wider flex items-center gap-1"><Layers size={10} className="text-sky-500" /> Glazing Apertures</span>
                         <button onClick={() => setWindows(w => ({...w, enabled: !w.enabled}))} className={`w-8 h-4 rounded-full relative transition ${windows.enabled ? 'bg-sky-500' : 'bg-slate-700'}`}>
                            <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${windows.enabled ? 'right-1' : 'left-1'}`} />
                         </button>
                      </div>
                      {windows.enabled && (
                        <div className="grid grid-cols-2 gap-2 animate-in fade-in slide-in-from-top-1">
                           <div>
                              <label className="block text-[9px] text-slate-500 mb-1 font-bold uppercase tracking-wider">Wall</label>
                              <select value={windows.wall} onChange={e => setWindows(w => ({...w, wall: e.target.value as WallPlacement}))} className="w-full bg-slate-800 border border-slate-700 rounded p-1.5 text-xs text-white outline-none">
                                 <option value="front">Front</option>
                                 <option value="back">Back</option>
                                 <option value="left">Left</option>
                                 <option value="right">Right</option>
                              </select>
                           </div>
                           <div>
                              <label className="block text-[9px] text-slate-500 mb-1 font-bold uppercase tracking-wider">Elevation (m)</label>
                              <input type="number" step="0.1" value={windows.elevation} onChange={e => setWindows(w => ({...w, elevation: parseFloat(e.target.value) || 0}))} className="w-full bg-slate-800 border border-slate-700 rounded p-1.5 text-xs text-white font-mono outline-none" />
                           </div>
                           <div>
                              <label className="block text-[9px] text-slate-500 mb-1 font-bold uppercase tracking-wider">Count</label>
                              <input type="number" value={windows.count} onChange={e => setWindows(w => ({...w, count: parseInt(e.target.value) || 1}))} className="w-full bg-slate-800 border border-slate-700 rounded p-1.5 text-xs text-white font-mono outline-none" />
                           </div>
                           <div>
                              <label className="block text-[9px] text-slate-500 mb-1 font-bold uppercase tracking-wider">Offset (m)</label>
                              <input type="number" step="0.1" value={windows.offset} onChange={e => setWindows(w => ({...w, offset: parseFloat(e.target.value) || 0}))} className="w-full bg-slate-800 border border-slate-700 rounded p-1.5 text-xs text-white font-mono outline-none" />
                           </div>
                        </div>
                      )}
                   </div>
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-2"><ThermometerSnowflake size={14} /> Climate Control (HVAC)</h3>
                <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800 space-y-5">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-1 uppercase tracking-tighter flex items-center gap-1">
                        <Flame size={10} className="text-orange-500" /> Heating System
                      </label>
                      <select 
                        value={hvac.heatingType} 
                        onChange={e => setHvac(h => ({...h, heatingType: e.target.value as HeaterType}))}
                        className="w-full bg-slate-800 border border-slate-700 rounded p-1 text-[10px] text-white outline-none"
                      >
                        {Object.values(HeaterType).map(v => <option key={v} value={v}>{v}</option>)}
                      </select>
                    </div>
                    {hvac.heatingType !== HeaterType.NONE && (
                      <div className="animate-in fade-in zoom-in-95">
                        <div className="flex justify-between text-[9px] text-slate-400 mb-1 font-bold uppercase tracking-wider">
                          <span>Heating Power</span>
                          <span className="text-orange-400">{hvac.heatingPower} kW</span>
                        </div>
                        <input 
                          type="range" min="5" max="500" step="5"
                          value={hvac.heatingPower} 
                          onChange={e => setHvac(h => ({...h, heatingPower: parseInt(e.target.value)}))} 
                          className="w-full accent-orange-500" 
                        />
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-3 pt-2 border-t border-slate-800/50">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-1 uppercase tracking-tighter flex items-center gap-1">
                        <Snowflake size={10} className="text-sky-500" /> AC / Cooling
                      </label>
                      <select 
                        value={hvac.coolingType} 
                        onChange={e => setHvac(h => ({...h, coolingType: e.target.value as ACType}))}
                        className="w-full bg-slate-800 border border-slate-700 rounded p-1 text-[10px] text-white outline-none"
                      >
                        {Object.values(ACType).map(v => <option key={v} value={v}>{v}</option>)}
                      </select>
                    </div>
                    {hvac.coolingType !== ACType.NONE && (
                      <div className="animate-in fade-in zoom-in-95">
                        <div className="flex justify-between text-[9px] text-slate-400 mb-1 font-bold uppercase tracking-wider">
                          <span>Cooling Capacity</span>
                          <span className="text-sky-400">{hvac.coolingCapacity.toLocaleString()} BTU/h</span>
                        </div>
                        <input 
                          type="range" min="6000" max="240000" step="6000"
                          value={hvac.coolingCapacity} 
                          onChange={e => setHvac(h => ({...h, coolingCapacity: parseInt(e.target.value)}))} 
                          className="w-full accent-sky-500" 
                        />
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-800/50">
                    <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                      <span className="flex items-center gap-1"><Fan size={10} className="text-emerald-500" /> Circulation Fans</span>
                      <span className="text-emerald-400 font-bold">{hvac.circulationFans} Units</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="12" 
                      step="1"
                      value={hvac.circulationFans} 
                      onChange={e => setHvac(h => ({...h, circulationFans: parseInt(e.target.value)}))} 
                      className="w-full accent-emerald-500" 
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-2"><Sun size={14} /> Solar & Environment</h3>
                <div className="p-4 bg-slate-950/50 rounded-lg border border-slate-800 space-y-4">
                  {isEnvLoading ? (
                    <div className="flex items-center gap-2 text-xs text-slate-500 italic animate-pulse">
                      <RefreshCw size={14} className="animate-spin" /> Fetching Solar Indices...
                    </div>
                  ) : envData ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <span className="text-[9px] text-slate-500 uppercase font-black tracking-widest flex items-center gap-1"><Activity size={10} className="text-amber-500" /> UV Index</span>
                          <p className="text-xl font-black text-amber-400">{envData.uvIndex}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[9px] text-slate-500 uppercase font-black tracking-widest flex items-center gap-1"><Sun size={10} className="text-amber-500" /> Peak Sun</span>
                          <p className="text-xl font-black text-amber-400">{envData.peakSunHours}h<span className="text-[10px] text-slate-500 ml-0.5">/day</span></p>
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-400 italic leading-relaxed border-t border-slate-800 pt-2">
                        {envData.summary}
                      </p>
                      {envData.sources && envData.sources.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {envData.sources.map((src, i) => (
                            <a 
                              key={i} 
                              href={src.uri} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="flex items-center gap-1 text-[8px] text-emerald-500 hover:text-emerald-400 transition bg-emerald-500/5 px-2 py-0.5 rounded border border-emerald-500/20"
                            >
                              <ExternalLink size={8} /> {src.title.length > 15 ? src.title.slice(0, 15) + '...' : src.title}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-[10px] text-slate-500 italic">
                      Enable geolocation to fetch real-time solar indices.
                    </div>
                  )}

                  <div className="h-[1px] bg-slate-800 w-full" />

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-300">Active Roof Array</span>
                    <button onClick={() => setSolar(s => ({...s, enabled: !s.enabled}))} className={`w-10 h-5 rounded-full relative transition ${solar.enabled ? 'bg-amber-500' : 'bg-slate-700'}`}>
                      <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${solar.enabled ? 'right-1' : 'left-1'}`} />
                    </button>
                  </div>
                  {solar.enabled && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-1 uppercase tracking-tighter">Panel Tech</label>
                        <select 
                          value={solar.type} 
                          onChange={e => setSolar(s => ({...s, type: e.target.value as SolarPanelType}))}
                          className="w-full bg-slate-800 border border-slate-700 rounded p-1 text-[10px] text-white outline-none"
                        >
                          {Object.values(SolarPanelType).map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                          <span>Roof Coverage</span>
                          <span className="text-amber-400 font-bold">{solar.coverage}%</span>
                        </div>
                        <input 
                          type="range" 
                          min="0" 
                          max="90" 
                          value={solar.coverage} 
                          onChange={e => setSolar(s => ({...s, coverage: parseInt(e.target.value)}))} 
                          className="w-full accent-amber-500" 
                        />
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <button onClick={handleGetAdvice} disabled={isAdviceLoading} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-4 rounded-xl uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-3">
                {isAdviceLoading ? 'Generating Audit...' : <><ShieldCheck size={18} /> Structural Audit</>}
              </button>
            </>
          )}

          {activeTab === 'materials' && (
            <div className="space-y-6">
               <div className="flex items-center justify-between">
                <h3 className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-2"><Calculator size={14} /> Industrial BOM</h3>
                <button onClick={handleGetOptimization} disabled={isOptLoading} className="text-[10px] text-emerald-400 flex items-center gap-1 hover:underline">
                  <Sparkles size={12} /> Optimize Capex
                </button>
              </div>

              {priceReport ? (
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase">
                      <MapPin size={12} className="text-emerald-500" />
                      {priceReport.locationName}
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500 uppercase font-black">Estimated Budget</span>
                    <span className="text-2xl font-black text-emerald-400 tracking-tighter">
                      {priceReport.currency} {totalEstimatedCost.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                    </span>
                  </div>
                </div>
              ) : (
                <button onClick={handleUpdatePrices} disabled={isPriceLoading || !coords} className="w-full py-4 bg-slate-800 border border-slate-700 rounded-xl flex flex-col items-center justify-center gap-2">
                  <Coins size={24} className="text-emerald-400" />
                  <span className="text-[10px] font-black uppercase text-slate-300">Estimating Costs</span>
                </button>
              )}

              <div className="space-y-2">
                {materialsList.map((item, idx) => (
                  <div key={idx} className="p-3 bg-slate-800/50 rounded-lg border border-slate-800 flex justify-between items-center">
                    <div className="flex-1">
                      <p className="text-xs font-bold">{item.name}</p>
                      <p className="text-[9px] text-slate-500 uppercase">{item.category} • {item.quantity} {item.unit}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'advice' && (
            <div className="space-y-4">
              <h3 className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-2"><FileText size={14} /> Structural Intelligence</h3>
              {aiReport ? (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-950 border-l-4 border-emerald-500 rounded-r-lg text-xs italic text-slate-300">
                    "{aiReport.summary}"
                  </div>
                </div>
              ) : <div className="py-20 text-center text-slate-600 text-[10px] uppercase font-bold">Awaiting Data...</div>}
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 relative">
        <div className="absolute top-6 left-6 z-30 flex gap-2">
          <button 
            onClick={() => setIsPreview(!isPreview)} 
            className={`flex items-center gap-2 px-6 py-2.5 rounded-full font-black uppercase text-[10px] tracking-widest shadow-2xl transition-all border ${isPreview ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-900/80 text-slate-300 border-slate-700 backdrop-blur'}`}
          >
            {isPreview ? <><EyeOff size={16} /> Edit View</> : <><Eye size={16} /> Visual Simulation</>}
          </button>
          <button 
            onClick={() => setViewMode(viewMode === '3d' ? '2d' : '3d')} 
            className={`flex items-center gap-2 px-6 py-2.5 rounded-full font-black uppercase text-[10px] tracking-widest shadow-2xl transition-all border bg-slate-900/80 text-slate-300 border-slate-700 backdrop-blur hover:bg-slate-800`}
          >
            {viewMode === '3d' ? <><MapIcon size={16} /> Floor Plan</> : <><Layers size={16} /> 3D Model</>}
          </button>
        </div>

        <div className="w-full h-full">
          {viewMode === '3d' ? (
            <Greenhouse3D 
              dimensions={dimensions} 
              stage={isPreview ? ConstructionStage.FINISH : stage} 
              material={material} 
              scale={scale}
              cooling={cooling}
              hvac={hvac}
              hydroponics={hydroponics}
              lighting={lighting} 
              door={door} 
              ventilation={ventilation} 
              windows={windows}
              solar={solar}
            />
          ) : (
            <GreenhouseFloorPlan 
              dimensions={dimensions} 
              onUpdateLayout={(newLayout) => handleDimChange('layout', newLayout)}
              ventilation={ventilation}
              onUpdateVentilation={setVentilation}
            />
          )}
        </div>
        
        {!isPreview && viewMode === '3d' && (
          <div className="absolute top-6 right-6 flex flex-col gap-3 pointer-events-none">
            <div className="bg-slate-900/80 backdrop-blur border border-slate-800 p-5 rounded-2xl shadow-2xl min-w-[160px]">
              <p className="text-[10px] text-slate-500 uppercase font-black mb-1">Production Area</p>
              <p className="text-3xl font-black text-white tracking-tighter">{(dimensions.length * dimensions.width * dimensions.spanCount).toFixed(0)}<span className="text-xs text-emerald-500 ml-1">M²</span></p>
            </div>
            {solar.enabled && (
               <div className="bg-slate-900/80 backdrop-blur border border-amber-800/50 p-5 rounded-2xl shadow-2xl min-w-[160px] animate-in fade-in zoom-in">
                  <p className="text-[10px] text-amber-500 uppercase font-black mb-1">Solar Offset (Est.)</p>
                  <p className="text-3xl font-black text-white tracking-tighter">${energyMetrics.offset.toFixed(0)}<span className="text-xs text-amber-500 ml-1">/YR</span></p>
               </div>
            )}
          </div>
        )}

        {viewMode === '3d' && (
          <div className={`absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-6 bg-slate-900/90 backdrop-blur-2xl border border-slate-800 p-4 rounded-3xl shadow-2xl transition-all duration-500 ${isPreview ? 'opacity-0 translate-y-20' : 'opacity-100 translate-y-0'}`}>
            {Object.values(ConstructionStage).map((s, idx) => (
              <React.Fragment key={s}>
                <button onClick={() => setStage(s)} className={`flex flex-col items-center gap-2 group transition-all ${stage === s ? 'scale-110 opacity-100' : 'opacity-40 hover:opacity-80'}`}>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border-2 text-xs font-black transition-all ${stage === s ? 'bg-emerald-600 border-emerald-400' : 'bg-slate-800 border-slate-700'}`}>{idx + 1}</div>
                  <span className="text-[10px] font-black uppercase tracking-tight text-white">{s}</span>
                </button>
              </React.Fragment>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
