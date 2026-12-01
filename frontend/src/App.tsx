import React from 'react';
import {
  Clock,
  CloudSun,
  FileDown,
  Play,
  Pause,
  FastForward,
  Train as TrainIcon,
  Maximize2,
  X,
  Navigation,
  Search,
  AlertCircle,
  Radio,
  CheckCircle2,
  AlertTriangle,
  StopCircle,
  HelpCircle,
  Bell,
  MapPin,
  RefreshCw,
  Gauge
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

// Status Badge Visual Helper
const getStatusBadge = (train: LiveTrainTelemetry) => {
  const isStopped = train.speed_kmh === 0;
  const isDelayed = train.delay_minutes > 0;

  if (isStopped) {
    return {
      label: 'Stopped',
      color: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      icon: StopCircle,
      dot: 'bg-rose-500',
    };
  }
  if (isDelayed) {
    return {
      label: `Delayed +${train.delay_minutes}m`,
      color: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      icon: AlertTriangle,
      dot: 'bg-amber-400',
    };
  }
  if (train.current_status && train.current_status.toLowerCase().includes('completed')) {
    return {
      label: 'Completed',
      color: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
      icon: CheckCircle2,
      dot: 'bg-blue-400',
    };
  }
  if (train.speed_kmh > 0) {
    return {
      label: 'Running',
      color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      icon: Radio,
      dot: 'bg-emerald-400',
    };
  }
  return {
    label: 'Unknown',
    color: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
    icon: HelpCircle,
    dot: 'bg-slate-400',
  };
};

export function App() {
  const [stations, setStations] = React.useState<Station[]>([]);
  const [routes, setRoutes] = React.useState<TrackRoute[]>([]);
  const [telemetries, setTelemetries] = React.useState<LiveTrainTelemetry[]>([]);
  const [alerts, setAlerts] = React.useState<TrainAlert[]>([]);

  // Navigation active tab
  const [activeNav, setActiveNav] = React.useState<'Dashboard' | 'Live Trains' | 'Train Search' | 'Alerts'>('Dashboard');

  // Search State
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  const [isSearching, setIsSearching] = React.useState<boolean>(false);
  const [searchError, setSearchError] = React.useState<string | null>(null);

  // Selected Train ID for isolation
  const [selectedTrainId, setSelectedTrainId] = React.useState<number | null>(null);

  // Modal State for Expandable Map Popup
  const [isMapExpanded, setIsMapExpanded] = React.useState<boolean>(false);

  // Last Refresh Timestamp
  const [lastRefreshed, setLastRefreshed] = React.useState<string>('');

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
        setLastRefreshed(new Date().toLocaleTimeString());
      } catch (err) {
        console.error('Failed to load railway data:', err);
        setSearchError('Network error connecting to API');
      }
    };
    loadStaticData();
  }, []);

  // Live Telemetry Loop
  const loadTelemetry = React.useCallback(async () => {
    try {
      const data = await fetchLiveTelemetry();
      setTelemetries(data);
      setLastRefreshed(new Date().toLocaleTimeString());
    } catch (err) {
      console.error('Error fetching live train telemetry:', err);
      setSearchError('Failed to refresh telemetry feed');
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
      setLastRefreshed(new Date().toLocaleTimeString());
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

  // Filtered Trains based on Search Query
  const matchingTrains = React.useMemo(() => {
    if (!searchQuery.trim()) return telemetries;
    const q = searchQuery.toLowerCase().trim();
    return telemetries.filter(
      (t) => t.train_number.toLowerCase().includes(q) || t.train_name.toLowerCase().includes(q)
    );
  }, [telemetries, searchQuery]);

  // Derived metrics
  const totalTrains = telemetries.length;

  // Selected or Hero Train details
  const selectedTrain = telemetries.find((t) => t.id === selectedTrainId);
  const heroTrain = selectedTrain || telemetries[0];

  return (
    <div className="w-screen h-screen bg-[#070b13] text-slate-100 flex flex-col overflow-hidden select-none relative">

      {/* ================= SECTION A: HEADER ================= */}
      <header className="h-15 bg-[#0c121e]/95 border-b border-slate-800/80 px-5 flex items-center justify-between shrink-0 z-40 backdrop-blur">
        {/* Logo and Name */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-600 via-amber-500 to-amber-400 flex items-center justify-center font-black text-white text-lg shadow-lg shadow-orange-950/40">
              🚆
            </div>
            <div>
              <span className="font-extrabold tracking-tight text-white text-base">
                Coimbatore Live Train Tracker
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 ml-2">
            {[
              { id: 'Dashboard', icon: Radio },
              { id: 'Live Trains', icon: TrainIcon },
              { id: 'Train Search', icon: Search },
              { id: 'Alerts', icon: Bell },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeNav === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveNav(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${isActive
                      ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                    }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.id}
                  {tab.id === 'Alerts' && alerts.length > 0 && (
                    <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-300 text-[9px] flex items-center justify-center font-mono font-bold ml-0.5">
                      {alerts.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Live Monitoring Indicator & Refresh Timestamp */}
        <div className="flex items-center gap-4">
          {/* Live Monitoring Status Indicator */}
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs">
            <span className="relative flex h-2.5 w-2.5">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isSimulating ? 'bg-emerald-400' : 'bg-amber-400'
                }`}></span>
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isSimulating ? 'bg-emerald-500' : 'bg-amber-500'
                }`}></span>
            </span>
            <span className="font-semibold text-slate-300 text-[11px]">
              {isSimulating ? 'Live Monitoring Active' : 'Monitoring Paused'}
            </span>
          </div>

          {/* Last Refresh Timestamp */}
          <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-400 bg-slate-900/60 px-2.5 py-1 rounded-lg border border-slate-800/60">
            <RefreshCw className="w-3 h-3 text-cyan-400" />
            <span>Refreshed:</span>
            <strong className="text-slate-200 font-mono text-[11px]">{lastRefreshed || 'Just now'}</strong>
          </div>

          {/* Simulation Toggles */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setIsSimulating(!isSimulating)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition ${isSimulating ? 'bg-amber-600/30 text-amber-300 border border-amber-500/30' : 'bg-emerald-600 text-white'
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
        </div>
      </header>

      {/* ================= MAIN DASHBOARD GRID ================= */}
      <main className="flex-1 p-3.5 grid grid-cols-12 gap-3.5 overflow-hidden">

        {/* ------------ LEFT COLUMN: Train Search & Train Information Card (3.5 Cols) ------------ */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-3.5 overflow-y-auto">

          {/* ================= SECTION B: TRAIN SEARCH ================= */}
          <div className="hud-card p-3.5 rounded-2xl flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Search className="w-4 h-4 text-orange-400" /> Train Search
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {matchingTrains.length} Available
              </span>
            </div>

            {/* Search Input Bar */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search by train number or name (e.g. 20643, Vande Bharat)..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearching(true);
                  setTimeout(() => setIsSearching(false), 200);
                }}
                className="w-full bg-slate-950/90 border border-slate-700/80 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs p-0.5"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Results Container with Loading, Empty & Error States */}
            <div className="mt-2.5 space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {/* Error State */}
              {searchError && (
                <div className="p-2.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{searchError}</span>
                </div>
              )}

              {/* Loading State */}
              {isSearching && (
                <div className="p-3 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-orange-400" />
                  Searching train database...
                </div>
              )}

              {/* Empty State */}
              {!isSearching && matchingTrains.length === 0 && (
                <div className="p-4 rounded-xl bg-slate-900/60 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                  <TrainIcon className="w-5 h-5 mx-auto mb-1 text-slate-500 opacity-60" />
                  No matching trains found for "<strong className="text-slate-300">{searchQuery}</strong>".
                </div>
              )}

              {/* Matching Train Results */}
              {!isSearching && matchingTrains.map((train) => {
                const isSelected = selectedTrainId === train.id;
                const statusInfo = getStatusBadge(train);
                return (
                  <div
                    key={train.id}
                    onClick={() => setSelectedTrainId(isSelected ? null : train.id)}
                    className={`p-2 rounded-xl border cursor-pointer transition flex items-center justify-between ${isSelected
                        ? 'bg-orange-500/15 border-orange-500/80 ring-1 ring-orange-500/50'
                        : 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/50'
                      }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-orange-400 shrink-0">
                        #{train.train_number}
                      </span>
                      <div className="truncate">
                        <div className="text-xs font-bold text-slate-100 truncate">{train.train_name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {train.source_station_code} ➔ {train.dest_station_code}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 ml-2">
                      <span className={`text-[9px] px-1.5 py-0.5 rounded border font-semibold inline-flex items-center gap-1 ${statusInfo.color}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`}></span>
                        {statusInfo.label}
                      </span>
                      <div className="text-[10px] font-mono text-emerald-400 font-bold mt-0.5">
                        {train.speed_kmh} km/h
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ================= SECTION C: TRAIN INFORMATION CARD ================= */}
          <div className="hud-card p-4 rounded-2xl flex-1 flex flex-col justify-between">
            {selectedTrain ? (
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold px-2 py-0.5 rounded-md bg-orange-600 text-white font-mono shadow">
                      #{selectedTrain.train_number}
                    </span>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      {selectedTrain.train_type.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Running Status Pill */}
                  {(() => {
                    const status = getStatusBadge(selectedTrain);
                    const StatusIcon = status.icon;
                    return (
                      <span className={`text-xs px-2.5 py-1 rounded-full border font-bold flex items-center gap-1.5 ${status.color}`}>
                        <StatusIcon className="w-3.5 h-3.5" />
                        {status.label}
                      </span>
                    );
                  })()}
                </div>

                {/* Train Name */}
                <div>
                  <h3 className="text-base font-extrabold text-white tracking-tight">
                    {selectedTrain.train_name}
                  </h3>
                  <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                    <span>Operational Status:</span>
                    <strong className="text-slate-200">{selectedTrain.current_status}</strong>
                  </div>
                </div>

                {/* 2x2 Telemetry Grid */}
                <div className="grid grid-cols-2 gap-2.5 bg-slate-950/70 p-3 rounded-xl border border-slate-800/80">
                  {/* Current Speed */}
                  <div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Gauge className="w-3 h-3 text-emerald-400" /> Current Speed
                    </div>
                    <div className="font-mono text-lg font-black text-emerald-400 mt-0.5">
                      {selectedTrain.speed_kmh} <span className="text-xs font-normal text-slate-400">km/h</span>
                    </div>
                  </div>

                  {/* Delay Info */}
                  <div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-400" /> Delay Status
                    </div>
                    <div className={`font-mono text-sm font-bold mt-1 ${selectedTrain.delay_minutes > 0 ? 'text-amber-400' : 'text-emerald-400'
                      }`}>
                      {selectedTrain.delay_minutes > 0 ? `+${selectedTrain.delay_minutes} Mins Late` : 'On Schedule (0m)'}
                    </div>
                  </div>

                  {/* Route: Source & Dest */}
                  <div className="col-span-2 pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-slate-500 text-[10px]">Source:</span>{' '}
                      <strong className="text-white font-mono">{selectedTrain.source_station_code}</strong>
                    </div>
                    <div className="text-slate-600 font-bold">➔</div>
                    <div>
                      <span className="text-slate-500 text-[10px]">Destination:</span>{' '}
                      <strong className="text-white font-mono">{selectedTrain.dest_station_code}</strong>
                    </div>
                  </div>
                </div>

                {/* Next Station & Reported Coordinates */}
                <div className="space-y-1.5 text-xs">
                  {selectedTrain.next_station_name && (
                    <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Navigation className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        <span className="text-slate-400">Next Station:</span>
                        <strong className="text-white">{selectedTrain.next_station_name}</strong>
                      </div>
                      <span className="text-[10px] bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded border border-blue-500/20 font-mono">
                        ETA: {selectedTrain.eta_next_station}
                      </span>
                    </div>
                  )}

                  {/* Current Reported Location */}
                  <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-orange-400" />
                      GPS Coords:
                    </span>
                    <span className="font-mono text-slate-200">
                      {selectedTrain.latitude.toFixed(4)}°N, {selectedTrain.longitude.toFixed(4)}°E
                    </span>
                  </div>

                  {/* Last Updated Timestamp */}
                  <div className="text-[10px] text-slate-500 text-right">
                    Telemetry updated: {new Date(selectedTrain.last_updated).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto text-orange-400 shadow">
                  <TrainIcon className="w-6 h-6" />
                </div>
                <div className="text-sm font-bold text-slate-200">No Train Selected</div>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  Select a train from the search results or the list to view its complete telemetry and isolate its live track on the map.
                </p>
              </div>
            )}

            {/* Deselect / Reset button */}
            {selectedTrain && (
              <button
                onClick={() => setSelectedTrainId(null)}
                className="w-full mt-2 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-semibold transition border border-slate-700"
              >
                Clear Selection & Show All Trains on Map
              </button>
            )}
          </div>
        </div>

        {/* ------------ CENTER COLUMN: Hero Visual & Rail Network Map (5 Cols) ------------ */}
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-3.5 overflow-hidden">
          {/* Top Half: Cinematic Hero Train Backdrop */}
          <div className="relative h-56 rounded-2xl overflow-hidden border border-slate-800/80 shadow-2xl group shrink-0">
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

        {/* ------------ RIGHT COLUMN: Alerts & Live Fleet Feed (3 Cols) ------------ */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-3.5 overflow-y-auto">
          {/* Active Alerts Panel */}
          {alerts.length > 0 && (
            <div className="hud-card p-3 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-amber-400">
                <span className="flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" /> Live Travel Alerts ({alerts.length})
                </span>
              </div>
              <div className="space-y-1.5">
                {alerts.map((a) => (
                  <div key={a.id} className="p-2 rounded-lg bg-amber-950/25 border border-amber-500/30 text-xs">
                    <div className="flex items-center justify-between font-semibold text-amber-200">
                      <span>{a.title}</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 uppercase">
                        {a.severity}
                      </span>
                    </div>
                    <p className="text-slate-300 text-[10px] mt-1 leading-relaxed">
                      {a.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live Train Status Feed */}
          <div className="hud-card p-3.5 rounded-2xl flex-1 flex flex-col min-h-[220px]">
            <div className="flex items-center justify-between mb-2 shrink-0">
              <span className="text-xs font-bold text-slate-300">Live Trains on Route</span>
              <span
                onClick={() => setSelectedTrainId(null)}
                className="text-[10px] text-orange-400 font-semibold cursor-pointer hover:underline"
              >
                {selectedTrainId ? 'Reset Filter' : `All (${telemetries.length})`}
              </span>
            </div>

            <div className="overflow-y-auto space-y-2 pr-1 flex-1">
              {telemetries.map((train) => {
                const isSelected = selectedTrainId === train.id;
                const status = getStatusBadge(train);
                return (
                  <div
                    key={train.id}
                    onClick={() => setSelectedTrainId(isSelected ? null : train.id)}
                    className={`p-2.5 rounded-xl border cursor-pointer transition-all ${isSelected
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
                      <span className={`px-1.5 py-0.2 rounded border font-semibold inline-flex items-center gap-1 ${status.color}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`}></span>
                        {status.label}
                      </span>
                      <span className="font-mono text-slate-300">
                        {train.source_station_code} ➔ {train.dest_station_code}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* ================= BOTTOM STATUS BAR ================= */}
      <footer className="h-9 bg-[#080d17] border-t border-slate-800/80 px-4 flex items-center justify-between text-xs text-slate-400 shrink-0">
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
            className="flex items-center gap-1.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold text-[11px] px-3 py-0.5 rounded-lg shadow transition"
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
          <div
            className="w-full h-full max-w-6xl max-h-[88vh] bg-[#0c121e]/90 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden relative"
            onClick={(e) => e.stopPropagation()}
          >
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

              <button
                onClick={() => setIsMapExpanded(false)}
                className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition"
                title="Close full view"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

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
