import React from 'react';
import { Play, Pause, FastForward, Activity, ShieldAlert, Train as TrainIcon, Navigation } from 'lucide-react';
import type { LiveTrainTelemetry, TrainAlert } from '../../types/train';

interface DashboardSidebarProps {
  telemetries: LiveTrainTelemetry[];
  alerts: TrainAlert[];
  selectedTrainId: number | null;
  onSelectTrain: (id: number) => void;
  isSimulating: boolean;
  onToggleSimulate: () => void;
  onStepSimulation: () => void;
  isLoading: boolean;
}

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  telemetries,
  alerts,
  selectedTrainId,
  onSelectTrain,
  isSimulating,
  onToggleSimulate,
  onStepSimulation,
  isLoading,
}) => {
  return (
    <div className="flex flex-col h-full bg-slate-900 border-l border-slate-800 text-slate-100 shadow-2xl">
      {/* 1. Header & Quick Controls */}
      <div className="p-4 border-b border-slate-800 bg-slate-950/70">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-600/20 text-blue-400 rounded-lg border border-blue-500/30">
              <TrainIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">Coimbatore Junction</h1>
              <p className="text-xs text-slate-400">Live Traffic Control System</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs rounded-full font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            LIVE
          </div>
        </div>

        {/* Simulation Controls */}
        <div className="bg-slate-900/90 rounded-xl p-2.5 border border-slate-800 flex items-center justify-between gap-2">
          <div className="text-xs">
            <div className="text-slate-400 font-medium">Telemetry Feed</div>
            <div className="text-slate-200 font-semibold flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-blue-400" />
              {isSimulating ? 'Simulating Movement' : 'Paused'}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onToggleSimulate}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                isSimulating
                  ? 'bg-amber-600/30 text-amber-300 hover:bg-amber-600/40 border border-amber-500/40'
                  : 'bg-emerald-600 text-white hover:bg-emerald-500'
              }`}
            >
              {isSimulating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isSimulating ? 'Pause' : 'Play Live'}
            </button>
            <button
              onClick={onStepSimulation}
              disabled={isLoading}
              title="Step train movement forward"
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700 transition disabled:opacity-50"
            >
              <FastForward className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Scrollable Body: Alerts + Train List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Active Alerts */}
        {alerts.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 uppercase tracking-wider mb-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              Active System Advisories ({alerts.length})
            </div>
            <div className="space-y-2">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="bg-amber-950/30 border border-amber-500/30 p-2.5 rounded-lg text-xs"
                >
                  <div className="flex items-center justify-between font-semibold text-amber-200">
                    <span>{alert.title}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 uppercase">
                      {alert.severity}
                    </span>
                  </div>
                  <p className="text-slate-300 text-[11px] mt-1 leading-relaxed">
                    {alert.message}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Trains List */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Monitored Trains ({telemetries.length})
            </span>
          </div>

          <div className="space-y-2.5">
            {telemetries.map((train) => {
              const isSelected = selectedTrainId === train.id;
              const isVandeBharat = train.train_type === 'VANDE_BHARAT';

              return (
                <div
                  key={train.id}
                  onClick={() => onSelectTrain(train.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-blue-950/60 border-blue-500 ring-1 ring-blue-500/50 shadow-lg'
                      : 'bg-slate-950/50 border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                        isVandeBharat ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'bg-slate-800 text-slate-300'
                      }`}>
                        {train.train_number}
                      </span>
                      <h3 className="font-semibold text-sm text-slate-100 truncate max-w-[170px]">
                        {train.train_name}
                      </h3>
                    </div>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      train.delay_minutes > 0
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    }`}>
                      {train.delay_minutes > 0 ? `+${train.delay_minutes}m` : 'On Time'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 mt-2">
                    <span className="font-mono text-slate-300">
                      {train.source_station_code} ➔ {train.dest_station_code}
                    </span>
                    <span className="text-emerald-400 font-semibold font-mono">
                      {train.speed_kmh} km/h
                    </span>
                  </div>

                  {train.next_station_name && (
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-800/70">
                      <Navigation className="w-3 h-3 text-blue-400" />
                      <span>Next:</span>
                      <span className="text-slate-200 font-medium">{train.next_station_name}</span>
                      <span className="text-slate-500">({train.eta_next_station})</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Footer */}
      <div className="p-3 border-t border-slate-800 text-[11px] text-slate-500 text-center bg-slate-950">
        Salem Division • Southern Railway Live Dispatch
      </div>
    </div>
  );
};
