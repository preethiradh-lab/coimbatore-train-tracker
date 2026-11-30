import React from 'react';
import { 
  Clock, 
  Leaf, 
  Calendar,
  CloudSun,
  FileDown,
  Play,
  Pause,
  FastForward,
  ArrowUpRight,
  Train as TrainIcon,
  Maximize2,
  X,
  Compass,
  Navigation,
  ChevronDown
} from 'lucide-react';
import { RailwayMap } from './components/map/RailwayMap';
import {
  fetchStations,
  fetchRoutes,
  fetchLiveTelemetry,
  fetchAlerts,
  stepSimulation,
} from './api/trainApi';
import type { Station, TrackRoute, LiveTrainTelemetry, TrainAlert } from './types/train';

export function App() {
  const [stations, setStations] = React.useState<Station[]>([]);
  const [routes, setRoutes] = React.useState<TrackRoute[]>([]);
  const [telemetries, setTelemetries] = React.useState<LiveTrainTelemetry[]>([]);
  const [alerts, setAlerts] = React.useState<TrainAlert[]>([]);
  void alerts; // kept for alert data lifecycle or future expansion
  
  // Selected Train ID for filtration: null means "All Trains", or number
  const [selectedTrainId, setSelectedTrainId] = React.useState<number | null>(null);

  // Modal State for Expandable Map Popup with transparent backdrop
  const [isMapExpanded, setIsMapExpanded] = React.useState<boolean>(false);

  const [isSimulating, setIsSimulating] = React.useState<boolean>(true);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);

  // Load Initial Railway Network
  React.useEffect(() => {
    const loadStaticData = async () => {
      try {
        const [stationsData, routesData, initialAlerts] = await Promise.all([
          fetchStations(),
          fetchRoutes(),
          fetchAlerts(),
        ]);
        setStations(stationsData);
        setRoutes(routesData);
        setAlerts(initialAlerts);
      } catch (err) {
        console.error('Failed to load railway data:', err);
      }
    };
    loadStaticData();
  }, []);

  // Live Telemetry Loop
  const loadTelemetry = React.useCallback(async () => {
    try {
      const data = await fetchLiveTelemetry();
      setTelemetries(data);
    } catch (err) {
      console.error('Error fetching live train telemetry:', err);
    }
  }, []);

  React.useEffect(() => {
    loadTelemetry();
  }, [loadTelemetry]);

  const handleStepSimulation = async () => {
    setIsLoading(true);
    try {
      const res = await stepSimulation();
      if (res && res.updated) {
        setTelemetries(res.updated);
      } else {
        await loadTelemetry();
      }
    } catch (err) {
      console.error('Failed to step simulation:', err);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    if (!isSimulating) return;
    const interval = setInterval(() => {
      handleStepSimulation();
    }, 3000);
    return () => clearInterval(interval);
  }, [isSimulating]);

  // Telemetries filtered for Map display: if a train is selected, show only that train!
  const displayedTelemetries = React.useMemo(() => {
    if (selectedTrainId === null) return telemetries;
    return telemetries.filter((t) => t.id === selectedTrainId);
  }, [telemetries, selectedTrainId]);

  // Derived metrics for UI
  const totalTrains = telemetries.length;
  const onTimeTrains = telemetries.filter((t) => t.delay_minutes === 0).length;
  const onTimePercent = totalTrains > 0 ? ((onTimeTrains / totalTrains) * 100).toFixed(1) : '94.7';
  const avgSpeed = telemetries.length > 0 
    ? Math.round(telemetries.reduce((acc, t) => acc + t.speed_kmh, 0) / telemetries.length) 
    : 72;

  // Selected or Hero Train details
  const selectedTrain = telemetries.find((t) => t.id === selectedTrainId);
  const heroTrain = selectedTrain || telemetries[0];

  return (
    <div className="w-screen h-screen bg-[#070b13] text-slate-100 flex flex-col overflow-hidden select-none relative">
      {/* ================= TOP BAR (CLEAN & CLASSY) ================= */}
      <header className="h-14 bg-[#0c121e]/90 border-b border-slate-800/80 px-6 flex items-center justify-between shrink-0 z-40">
        {/* Clean Logo */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center font-black text-white text-base shadow-lg shadow-orange-950/40">
            🚆
          </div>
          <div>
            <span className="font-extrabold tracking-tight text-white text-base">
              Railrix
            </span>
            <span className="text-xs text-slate-400 ml-2 hidden sm:inline">
              Coimbatore Live Train Tracker
            </span>
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-3">
          {/* Quick Simulation Toggles */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setIsSimulating(!isSimulating)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition ${
                isSimulating ? 'bg-amber-600/30 text-amber-300 border border-amber-500/30' : 'bg-emerald-600 text-white'
              }`}
            >
              {isSimulating ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {isSimulating ? 'Pause' : 'Live'}
            </button>
            <button
              onClick={handleStepSimulation}
              disabled={isLoading}
              title="Step forward"
              className="p-1 rounded text-slate-300 hover:bg-slate-800"
            >
              <FastForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-6 w-px bg-slate-800 hidden sm:block"></div>

          {/* User Profile */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center text-xs font-bold text-slate-200">
              SM
            </div>
            <div className="hidden sm:block text-left text-xs">
              <div className="font-bold text-slate-200 leading-tight">Station Master</div>
              <div className="text-[10px] text-slate-400">Coimbatore Central</div>
            </div>
          </div>
        </div>
      </header>

      {/* ================= MAIN DASHBOARD GRID ================= */}
      <main className="flex-1 p-3.5 grid grid-cols-12 gap-3.5 overflow-hidden">
        
        {/* ------------ LEFT COLUMN: Performance & Train Selector (3 Cols) ------------ */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-3.5 overflow-y-auto">
          {/* 1. Performance Overview Card */}
          <div className="hud-card p-3.5 rounded-2xl flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-300">Performance Overview</span>
              <span className="text-[10px] text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-700/60 flex items-center gap-1">
                <Calendar className="w-2.5 h-2.5" /> Live Today
              </span>
            </div>

            <div className="text-[11px] text-slate-400">Overall Efficiency</div>
            <div className="flex items-baseline gap-2.5 my-1">
              <span className="text-3xl font-extrabold text-white tracking-tight">96.4%</span>
              <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded flex items-center">
                <ArrowUpRight className="w-3 h-3" /> +4.2%
              </span>
            </div>

            {/* Glowing Orange Area Sparkline (SVG) */}
            <div className="h-16 w-full my-1 relative">
              <svg className="w-full h-full overflow-visible" viewBox="0 0 100 40" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="glowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f97316" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#f97316" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0,28 Q15,10 30,22 T60,12 T85,20 T100,8 L100,40 L0,40 Z"
                  fill="url(#glowGrad)"
                />
                <path
                  d="M0,28 Q15,10 30,22 T60,12 T85,20 T100,8"
                  fill="none"
                  stroke="#f97316"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Mini stat pills */}
            <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-slate-800/80 text-center">
              <div className="bg-slate-900/60 p-1.5 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-400">On-Time</div>
                <div className="text-xs font-bold text-slate-200 mt-0.5">{onTimePercent}%</div>
              </div>
              <div className="bg-slate-900/60 p-1.5 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-400">Avg Speed</div>
                <div className="text-xs font-bold text-emerald-400 mt-0.5">{avgSpeed} km/h</div>
              </div>
              <div className="bg-slate-900/60 p-1.5 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-400">Active</div>
                <div className="text-xs font-bold text-orange-400 mt-0.5">{totalTrains} Trains</div>
              </div>
            </div>
          </div>

          {/* 2. LIVE TRAIN SELECTOR COMBOBOX CARD (Replaced Locomotive Health) */}
          <div className="hud-card p-4 rounded-2xl flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-orange-500/20 text-orange-400 rounded-lg border border-orange-500/30">
                    <TrainIcon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-white">Live Train Selector</span>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Active GPS
                </span>
              </div>

              <label className="text-[11px] text-slate-400 block mb-1.5">
                Choose train to isolate on live map:
              </label>

              {/* Styled Select Dropdown (Combo Box) */}
              <div className="relative">
                <select
                  value={selectedTrainId === null ? '' : selectedTrainId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedTrainId(val === '' ? null : Number(val));
                  }}
                  className="w-full bg-slate-950/90 border border-slate-700/80 rounded-xl px-3 py-2.5 text-xs text-white appearance-none focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 cursor-pointer shadow-inner pr-8 font-medium"
                >
                  <option value="">🌟 Show All Running Trains ({telemetries.length})</option>
                  {telemetries.map((t) => (
                    <option key={t.id} value={t.id}>
                      #{t.train_number} - {t.train_name} ({t.source_station_code} ➔ {t.dest_station_code})
                    </option>
                  ))}
                </select>
                <div className="absolute right-3 top-3 pointer-events-none text-slate-400">
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>

              {/* Selected Train Real-Time Details Card */}
              {selectedTrain ? (
                <div className="mt-3.5 bg-slate-950/70 border border-orange-500/30 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-orange-400">
                      #{selectedTrain.train_number}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                      selectedTrain.delay_minutes > 0 
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' 
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}>
                      {selectedTrain.delay_minutes > 0 ? `+${selectedTrain.delay_minutes}m Late` : 'On Time'}
                    </span>
                  </div>

                  <div className="text-xs font-bold text-slate-100 truncate">
                    {selectedTrain.train_name}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[11px]">
                    <div>
                      <div className="text-slate-400 text-[10px]">Current Speed</div>
                      <div className="font-mono font-bold text-emerald-400 text-sm">
                        {selectedTrain.speed_kmh} km/h
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[10px]">Bearing Angle</div>
                      <div className="font-mono font-bold text-cyan-400 text-sm flex items-center gap-1">
                        <Compass className="w-3.5 h-3.5" />
                        {Math.round(selectedTrain.heading_deg)}°
                      </div>
                    </div>
                  </div>

                  {selectedTrain.next_station_name && (
                    <div className="text-[11px] text-slate-400 pt-1.5 flex items-center gap-1">
                      <Navigation className="w-3 h-3 text-blue-400 shrink-0" />
                      <span>Next:</span>
                      <strong className="text-slate-200">{selectedTrain.next_station_name}</strong>
                      <span className="text-slate-500">({selectedTrain.eta_next_station})</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-3.5 bg-slate-900/40 border border-dashed border-slate-800 rounded-xl p-3 text-center text-xs text-slate-400">
                  Select a train above to isolate its real-time GPS track on the map.
                </div>
              )}
            </div>

            {/* Quick reset button */}
            {selectedTrainId !== null && (
              <button
                onClick={() => setSelectedTrainId(null)}
                className="w-full mt-3 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-semibold transition border border-slate-700"
              >
                Clear Selection (Show All Trains)
              </button>
            )}
          </div>
        </div>

        {/* ------------ CENTER COLUMN: Hero Visual & Expandable Network Map (6 Cols) ------------ */}
        <div className="col-span-12 lg:col-span-6 flex flex-col gap-3.5 overflow-hidden">
          {/* Top Half: Cinematic Hero Train Backdrop */}
          <div className="relative h-60 rounded-2xl overflow-hidden border border-slate-800/80 shadow-2xl group shrink-0">
            <img
              src="https://images.unsplash.com/photo-1515165562839-978bbcf18277?q=80&w=1470&auto=format&fit=crop"
              alt="Electric High-Speed Train"
              className="w-full h-full object-cover object-center brightness-90 contrast-105 group-hover:scale-102 transition duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070b13] via-[#070b13]/40 to-transparent"></div>
            <div className="absolute inset-0 bg-gradient-to-r from-[#070b13]/80 via-transparent to-[#070b13]/80"></div>

            {/* Active Track Notice Pill (Top Floating) */}
            <div className="absolute top-3 left-3 flex items-center gap-2 bg-slate-950/80 backdrop-blur border border-slate-700/60 px-3 py-1.5 rounded-xl shadow-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-xs font-bold text-white">Southern Railway Mainline</span>
              <span className="text-[10px] text-slate-400">Palakkad ➔ CBE ➔ Tiruppur</span>
            </div>

            {/* Hero Train Information Tag (Bottom Floating) */}
            {heroTrain && (
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between bg-slate-950/85 backdrop-blur-md border border-slate-700/60 p-3 rounded-xl shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-orange-500/20 border border-orange-500/40 flex items-center justify-center font-bold text-orange-400 text-lg">
                    🚆
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold px-1.5 py-0.5 rounded bg-orange-600 text-white font-mono">
                        #{heroTrain.train_number}
                      </span>
                      <h2 className="text-sm font-bold text-white tracking-tight">{heroTrain.train_name}</h2>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Next Stop: <span className="text-slate-200 font-semibold">{heroTrain.next_station_name || 'Approaching Hub'}</span> • ETA {heroTrain.eta_next_station}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-slate-400">Live Velocity</div>
                  <div className="text-lg font-black text-emerald-400 font-mono tracking-tight">
                    {heroTrain.speed_kmh} <span className="text-xs font-normal text-slate-400">km/h</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Half: Clickable Expandable Live Network Map */}
          <div 
            className="flex-1 hud-card rounded-2xl overflow-hidden border border-slate-800/80 flex flex-col relative min-h-[220px] group cursor-pointer"
            onClick={() => setIsMapExpanded(true)}
            title="Click to expand map into full popup view"
          >
            {/* Map Header Strip */}
            <div className="h-9 px-3.5 bg-slate-950/70 border-b border-slate-800/80 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                <span className="text-xs font-bold text-slate-200">
                  {selectedTrainId ? `Live Map: Tracking #${selectedTrain?.train_number}` : 'Interactive Rail Network Map'}
                </span>
                <span className="text-[10px] text-slate-500">
                  ({displayedTelemetries.length} train{displayedTelemetries.length !== 1 ? 's' : ''} shown)
                </span>
              </div>

              {/* Click to expand pill button */}
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMapExpanded(true);
                }}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold px-2 py-0.5 rounded border border-slate-700 transition"
              >
                <Maximize2 className="w-3 h-3 text-orange-400" />
                Expand View
              </button>
            </div>

            {/* Embedded Leaflet Map */}
            <div className="flex-1 relative">
              <RailwayMap
                stations={stations}
                routes={routes}
                telemetries={displayedTelemetries}
                selectedTrainId={selectedTrainId}
                onSelectTrain={(id) => setSelectedTrainId(id)}
              />
            </div>
          </div>
        </div>

        {/* ------------ RIGHT COLUMN: Live Train Status & Energy Analytics (3 Cols) ------------ */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-3.5 overflow-y-auto">
          {/* 1. Live Trains Status Feed (Upper Right) */}
          <div className="hud-card p-3.5 rounded-2xl flex flex-col max-h-[300px]">
            <div className="flex items-center justify-between mb-2 shrink-0">
              <span className="text-xs font-bold text-slate-300">Live Train Status</span>
              <span 
                onClick={() => setSelectedTrainId(null)}
                className="text-[10px] text-orange-400 font-semibold cursor-pointer hover:underline"
              >
                {selectedTrainId ? 'Reset Filter' : `Showing All (${telemetries.length})`}
              </span>
            </div>

            <div className="overflow-y-auto space-y-2 pr-1">
              {telemetries.map((train) => {
                const isSelected = selectedTrainId === train.id;
                const isDelayed = train.delay_minutes > 0;
                return (
                  <div
                    key={train.id}
                    onClick={() => setSelectedTrainId(isSelected ? null : train.id)}
                    className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-blue-950/80 border-orange-500 ring-1 ring-orange-500/50 shadow-md'
                        : 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                          #{train.train_number}
                        </span>
                        <span className="text-xs font-bold text-slate-100 truncate max-w-[130px]">
                          {train.train_name}
                        </span>
                      </div>
                      <span className="text-xs font-mono font-bold text-emerald-400">
                        {Math.round(train.speed_kmh)} km/h
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5">
                      <span className="flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${isDelayed ? 'bg-amber-400' : 'bg-emerald-400'}`}></span>
                        {isDelayed ? `Delayed +${train.delay_minutes}m` : 'On Time'}
                      </span>
                      <span className="font-mono text-slate-300">
                        To: {train.dest_station_code}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Traction Energy Card */}
          <div className="hud-card p-3.5 rounded-2xl flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-slate-300">Traction Energy</span>
              <span className="text-[10px] text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-700/60">
                OHE 25kV AC
              </span>
            </div>

            <div className="flex items-center gap-4 my-2">
              <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="3.5"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="3.5"
                    strokeDasharray="87, 100"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-base font-extrabold text-white">87%</span>
                  <span className="text-[8px] text-slate-400 uppercase">Efficiency</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div>
                  <div className="text-[10px] text-slate-400">Total Power Used</div>
                  <div className="text-xs font-bold text-white flex items-center gap-1">
                    1,284 MWh <span className="text-[10px] text-emerald-400 font-semibold">+6.2%</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Regenerative Braking</div>
                  <div className="text-xs font-bold text-cyan-400 flex items-center gap-1">
                    312 MWh <span className="text-[10px] text-emerald-400 font-semibold">+18.7%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Environmental Impact Card */}
          <div className="hud-card p-3 rounded-2xl flex items-center justify-between">
            <div>
              <div className="text-[10px] text-slate-400">Carbon Offset Saved</div>
              <div className="text-lg font-black text-white flex items-baseline gap-1 mt-0.5">
                128.4 <span className="text-xs font-normal text-slate-400">Tons</span>
              </div>
              <div className="text-[10px] font-semibold text-emerald-400 flex items-center gap-1 mt-0.5">
                <Leaf className="w-3 h-3" /> Equivalent to 1,240 Trees
              </div>
            </div>

            <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Leaf className="w-6 h-6" />
            </div>
          </div>
        </div>
      </main>

      {/* ================= BOTTOM STATUS BAR ================= */}
      <footer className="h-10 bg-[#080d17] border-t border-slate-800/80 px-4 flex items-center justify-between text-xs text-slate-400 shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-1.5 text-slate-300 font-mono text-[11px]">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            15:24 IST
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-slate-300 text-[11px]">
            <CloudSun className="w-3.5 h-3.5 text-amber-400" />
            28°C Coimbatore
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span className="text-slate-300 text-[11px]">Network Status: <strong className="text-emerald-400">All Systems Operational</strong></span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-4 text-[11px]">
            <span>Active Trains: <strong className="text-white font-mono">{totalTrains} / 50</strong></span>
            <span>Daily Ridership: <strong className="text-white font-mono">48,392</strong></span>
          </div>

          <button 
            onClick={() => window.print()}
            className="flex items-center gap-1.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold text-[11px] px-3 py-1 rounded-lg shadow transition"
          >
            <FileDown className="w-3.5 h-3.5" />
            Generate Report
          </button>
        </div>
      </footer>

      {/* ================= EXPANDED MAP MODAL WITH TRANSPARENT BACKDROP ================= */}
      {isMapExpanded && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 sm:p-8 animate-in fade-in duration-200"
          onClick={() => setIsMapExpanded(false)}
        >
          {/* Modal Container */}
          <div 
            className="w-full h-full max-w-6xl max-h-[88vh] bg-[#0c121e]/90 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden relative"
            onClick={(e) => e.stopPropagation()} // Prevent modal from closing when clicking inside map
          >
            {/* Modal Header */}
            <div className="h-12 px-5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-orange-500/20 text-orange-400 rounded-lg">
                  <TrainIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    Full Live Rail Network View
                    {selectedTrain && (
                      <span className="text-xs bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded border border-orange-500/30">
                        Tracking #{selectedTrain.train_number}
                      </span>
                    )}
                  </h3>
                </div>
              </div>

              {/* Close Button */}
              <button
                onClick={() => setIsMapExpanded(false)}
                className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition"
                title="Close full view"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Full Map */}
            <div className="flex-1 relative">
              <RailwayMap
                stations={stations}
                routes={routes}
                telemetries={displayedTelemetries}
                selectedTrainId={selectedTrainId}
                onSelectTrain={(id) => setSelectedTrainId(id)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
