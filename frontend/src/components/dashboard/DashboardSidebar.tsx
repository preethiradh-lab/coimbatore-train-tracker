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

// User-friendly display helpers for passengers
const getSeverityConfig = (severity: string) => {
  switch (severity) {
    case 'PLATFORM':
      return {
        label: 'Platform Change',
        badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
        cardBg: 'bg-purple-950/30 border-purple-500/30 text-purple-200',
      };
    case 'DELAY':
      return {
        label: 'Delayed',
        badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        cardBg: 'bg-amber-950/30 border-amber-500/30 text-amber-200',
      };
    case 'WARNING':
      return {
        label: 'Alert',
        badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
        cardBg: 'bg-rose-950/30 border-rose-500/30 text-rose-200',
      };
    case 'INFO':
    default:
      return {
        label: 'Notice',
        badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
        cardBg: 'bg-blue-950/30 border-blue-500/30 text-blue-200',
      };
  }
};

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
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 tracking-wide mb-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              Live Train Updates & Delays ({alerts.length})
            </div>
            <div className="space-y-2">
              {alerts.map((alert) => {
                const config = getSeverityConfig(alert.severity);
                return (
                  <div
                    key={alert.id}
                    className={`border p-2.5 rounded-lg text-xs ${config.cardBg}`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>{alert.title}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded border font-bold ${config.badgeBg}`}>
                        {config.label}
                      </span>
                    </div>
                    <p className="text-slate-300 text-[11px] mt-1.5 leading-relaxed">
                      {alert.message}
                    </p>
                  </div>
                );
              })}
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
