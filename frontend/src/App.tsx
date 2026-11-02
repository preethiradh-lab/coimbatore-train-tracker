import { useState, useEffect, useCallback } from 'react';
import { RailwayMap } from './components/map/RailwayMap';
import { DashboardSidebar } from './components/dashboard/DashboardSidebar';
import {
  fetchStations,
  fetchRoutes,
  fetchLiveTelemetry,
  fetchAlerts,
  stepSimulation,
} from './api/trainApi';
import type { Station, TrackRoute, LiveTrainTelemetry, TrainAlert } from './types/train';

export function App() {
  const [stations, setStations] = useState<Station[]>([]);
  const [routes, setRoutes] = useState<TrackRoute[]>([]);
  const [telemetries, setTelemetries] = useState<LiveTrainTelemetry[]>([]);
  const [alerts, setAlerts] = useState<TrainAlert[]>([]);
  const [selectedTrainId, setSelectedTrainId] = useState<number | null>(null);

  const [isSimulating, setIsSimulating] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 1. Initial Load of Static Infrastructure
  useEffect(() => {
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
      } catch (err: any) {
        console.error('Failed to load initial railway network:', err);
        setErrorMessage(
          'Could not connect to Django backend. Ensure the backend server is running on port 8000.'
        );
      }
    };
    loadStaticData();
  }, []);

  // 2. Fetch Live Telemetry
  const loadTelemetry = useCallback(async () => {
    try {
      const data = await fetchLiveTelemetry();
      setTelemetries(data);
    } catch (err) {
      console.error('Error polling live train telemetry:', err);
    }
  }, []);

  // Initial telemetry fetch
  useEffect(() => {
    loadTelemetry();
  }, [loadTelemetry]);

  // 3. Step Simulation Handler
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

  // 4. Background Simulation / Polling loop (Runs every 3 seconds when isSimulating is ON)
  useEffect(() => {
    if (!isSimulating) return;

    const interval = setInterval(async () => {
      await handleStepSimulation();
    }, 3000);

    return () => clearInterval(interval);
  }, [isSimulating]);

  return (
    <div className="flex w-screen h-screen overflow-hidden bg-slate-950 font-sans text-slate-100">
      {/* Left / Center: Interactive Map */}
      <div className="flex-1 h-full relative">
        {errorMessage && (
          <div className="absolute top-4 left-4 right-4 z-50 bg-red-950/90 border border-red-500/50 text-red-200 p-3 rounded-lg text-sm shadow-xl backdrop-blur flex items-center justify-between">
            <span>{errorMessage}</span>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-400 hover:text-white ml-4 font-bold"
            >
              ✕
            </button>
          </div>
        )}

        <RailwayMap
          stations={stations}
          routes={routes}
          telemetries={telemetries}
          selectedTrainId={selectedTrainId}
          onSelectTrain={(id) => setSelectedTrainId(id)}
        />
      </div>

      {/* Right: Dispatcher Dashboard Sidebar */}
      <div className="w-[380px] h-full flex-shrink-0 z-10">
        <DashboardSidebar
          telemetries={telemetries}
          alerts={alerts}
          selectedTrainId={selectedTrainId}
          onSelectTrain={(id) => setSelectedTrainId(id)}
          isSimulating={isSimulating}
          onToggleSimulate={() => setIsSimulating((prev) => !prev)}
          onStepSimulation={handleStepSimulation}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}

export default App;
