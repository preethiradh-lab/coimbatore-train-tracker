import React, { useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Polyline,
  Marker,
  Popup,
  Tooltip,
} from 'react-leaflet';
import L from 'leaflet';
import { Layers } from 'lucide-react';
import type { Station, TrackRoute, LiveTrainTelemetry } from '../../types/train';

interface RailwayMapProps {
  stations: Station[];
  routes: TrackRoute[];
  telemetries: LiveTrainTelemetry[];
  selectedTrainId: number | null;
  onSelectTrain: (id: number) => void;
}

const TILE_URLS: Record<string, { url: string; className?: string; attribution: string }> = {
  dark: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    className: 'dark-transit-tiles',
    attribution: '&copy; OpenStreetMap',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri',
  },
  standard: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap',
  },
};

const createStationIcon = (station: Station) => {
  const isMajor = station.is_major_junction;
  const pinColor = isMajor ? '#ef4444' : '#38bdf8';
  const size = isMajor ? 12 : 8;

  const html = `
    <div style="
      width: ${size}px;
      height: ${size}px;
      background: ${pinColor};
      border: 2px solid #ffffff;
      border-radius: 50%;
      box-shadow: 0 0 8px ${pinColor}, 0 2px 4px rgba(0,0,0,0.8);
      cursor: pointer;
    "></div>
  `;

  return L.divIcon({
    html,
    className: 'custom-station-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

const createTrainIcon = (train: LiveTrainTelemetry, isSelected: boolean) => {
  const isVandeBharat = train.train_type === 'VANDE_BHARAT';
  const primaryColor = isVandeBharat ? '#f97316' : '#2563eb';
  const borderRing = isSelected ? '#10b981' : '#ffffff';

  const html = `
    <div style="position: relative; width: 38px; height: 38px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
      <div style="
        position: absolute;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        background: ${primaryColor};
        opacity: ${isSelected ? 0.45 : 0.25};
        animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
      "></div>

      <div style="
        position: absolute;
        width: 36px;
        height: 36px;
        transform: rotate(${train.heading_deg}deg);
        transform-origin: center center;
        display: flex;
        justify-content: center;
        align-items: flex-start;
      ">
        <div style="
          width: 0;
          height: 0;
          border-left: 5px solid transparent;
          border-right: 5px solid transparent;
          border-bottom: 8px solid #38bdf8;
          filter: drop-shadow(0 2px 4px rgba(0,0,0,0.8));
          margin-top: -3px;
        "></div>
      </div>

      <div style="
        position: relative;
        width: 26px;
        height: 26px;
        background: ${primaryColor};
        border: 2px solid ${borderRing};
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(0,0,0,0.8);
        z-index: 20;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <rect width="16" height="16" x="4" y="3" rx="2"/>
          <path d="M4 11h16"/>
          <path d="M12 3v8"/>
          <path d="m8 19-2 3"/>
          <path d="m18 22-2-3"/>
          <circle cx="8" cy="15" r="1"/>
          <circle cx="16" cy="15" r="1"/>
        </svg>
      </div>

      <div style="
        position: absolute;
        bottom: -14px;
        background: rgba(11, 15, 23, 0.95);
        color: #f1f5f9;
        font-family: ui-monospace, monospace;
        font-weight: 700;
        font-size: 9px;
        padding: 0.5px 4px;
        border-radius: 3px;
        border: 1px solid rgba(255,255,255,0.2);
        white-space: nowrap;
        box-shadow: 0 2px 6px rgba(0,0,0,0.6);
        z-index: 25;
      ">
        ${Math.round(train.speed_kmh)} km/h
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-train-marker',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -20],
  });
};

export const RailwayMap: React.FC<RailwayMapProps> = ({
  stations,
  routes,
  telemetries,
  selectedTrainId,
  onSelectTrain,
}) => {
  const cbeCenter: [number, number] = [10.9950, 77.0100];
  const [currentLayer, setCurrentLayer] = useState<'dark' | 'satellite' | 'standard'>('dark');

  return (
    <div className="w-full h-full relative rounded-xl overflow-hidden">
      {/* Top Controls Overlay */}
      <div className="absolute top-2.5 right-2.5 z-[1000] flex items-center bg-slate-950/85 backdrop-blur border border-slate-700/60 rounded-lg p-1 shadow-xl">
        <div className="flex items-center gap-1 text-[11px] text-slate-300 px-1.5 py-0.5">
          <Layers className="w-3.5 h-3.5 text-blue-400" />
          <span className="font-semibold text-slate-400">View:</span>
        </div>
        <button
          onClick={() => setCurrentLayer('dark')}
          className={`px-2 py-0.5 text-[10px] rounded font-semibold transition ${
            currentLayer === 'dark' ? 'bg-orange-500 text-white shadow' : 'text-slate-300 hover:text-white'
          }`}
        >
          Dark
        </button>
        <button
          onClick={() => setCurrentLayer('satellite')}
          className={`px-2 py-0.5 text-[10px] rounded font-semibold transition ${
            currentLayer === 'satellite' ? 'bg-orange-500 text-white shadow' : 'text-slate-300 hover:text-white'
          }`}
        >
          Satellite
        </button>
        <button
          onClick={() => setCurrentLayer('standard')}
          className={`px-2 py-0.5 text-[10px] rounded font-semibold transition ${
            currentLayer === 'standard' ? 'bg-orange-500 text-white shadow' : 'text-slate-300 hover:text-white'
          }`}
        >
          Street
        </button>
      </div>

      {/* Map Legend Overlay */}
      <div className="absolute bottom-2.5 left-2.5 z-[1000] bg-slate-950/85 backdrop-blur border border-slate-800 px-2.5 py-1.5 rounded-lg flex items-center gap-3 text-[10px] text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span> On Time
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-400"></span> Delayed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-500"></span> Major Hub
        </span>
      </div>

      <MapContainer
        center={cbeCenter}
        zoom={10}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
      >
        <TileLayer
          key={currentLayer}
          attribution={TILE_URLS[currentLayer].attribution}
          url={TILE_URLS[currentLayer].url}
          className={TILE_URLS[currentLayer].className}
          maxZoom={19}
        />

        {/* Track Corridors */}
        {routes.map((route) => {
          const latLngs: [number, number][] = route.coordinates_json.map(
            ([lng, lat]) => [lat, lng]
          );

          return (
            <React.Fragment key={route.id}>
              <Polyline
                positions={latLngs}
                pathOptions={{
                  color: '#0284c7',
                  weight: 8,
                  opacity: 0.35,
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
              <Polyline
                positions={latLngs}
                pathOptions={{
                  color: '#38bdf8',
                  weight: 4,
                  opacity: 0.95,
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
              <Polyline
                positions={latLngs}
                pathOptions={{
                  color: '#ffffff',
                  weight: 1.2,
                  opacity: 0.75,
                  dashArray: '6, 6',
                }}
              />
            </React.Fragment>
          );
        })}

        {/* Stations - Hover only with transparent backdrop popup */}
        {stations.map((station) => (
          <Marker
            key={station.code}
            position={[station.latitude, station.longitude]}
            icon={createStationIcon(station)}
          >
            <Tooltip
              direction="top"
              offset={[0, -8]}
              opacity={1}
              permanent={false}
              className="custom-station-tooltip"
            >
              <div className="flex items-center gap-1.5 text-xs text-slate-100 font-semibold">
                <span>🚉 {station.name}</span>
                <span className="text-[10px] text-cyan-400 font-mono font-bold">({station.code})</span>
                {station.is_major_junction && (
                  <span className="text-[9px] text-red-400 bg-red-500/20 px-1 rounded border border-red-500/30">
                    Junction
                  </span>
                )}
              </div>
            </Tooltip>
            <Popup>
              <div className="p-1 text-slate-900">
                <div className="font-bold text-xs flex items-center gap-1.5">
                  <span>🚉 {station.name}</span>
                  <span className="bg-slate-200 text-slate-800 text-[10px] px-1 py-0.5 rounded font-mono">
                    {station.code}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1">
                  Zone: {station.zone} | Division: {station.division}
                </div>
                {station.is_major_junction && (
                  <div className="mt-1 inline-block text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-1 py-0.5 rounded">
                    ★ Major Terminal Junction
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Live Moving Trains */}
        {telemetries.map((train) => {
          const isSelected = selectedTrainId === train.id;
          return (
            <Marker
              key={train.id}
              position={[train.latitude, train.longitude]}
              icon={createTrainIcon(train, isSelected)}
              eventHandlers={{
                click: () => onSelectTrain(train.id),
              }}
            >
              <Popup>
                <div className="p-1.5 text-slate-900 min-w-[200px]">
                  <div className="font-bold text-xs flex items-center justify-between gap-2">
                    <span className="truncate">{train.train_name}</span>
                    <span className="text-[10px] bg-blue-100 text-blue-700 font-mono px-1 py-0.5 rounded font-bold">
                      #{train.train_number}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-600 mt-1 flex items-center justify-between">
                    <span>Route:</span>
                    <span className="font-bold font-mono text-slate-800">
                      {train.source_station_code} ➔ {train.dest_station_code}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 mt-2 pt-1.5 border-t border-slate-200 text-[11px]">
                    <div>
                      <span className="text-slate-500">Speed:</span>{' '}
                      <div className="font-bold text-emerald-600 text-xs">{train.speed_kmh} km/h</div>
                    </div>
                    <div>
                      <span className="text-slate-500">Status:</span>{' '}
                      <div className={`font-semibold ${train.delay_minutes > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {train.delay_minutes > 0 ? `+${train.delay_minutes}m late` : 'On Time'}
                      </div>
                    </div>
                  </div>

                  {train.next_station_name && (
                    <div className="text-[10px] text-slate-600 mt-1.5 bg-slate-100 p-1.5 rounded">
                      Next Stop: <strong className="text-slate-800">{train.next_station_name}</strong>
                      <div className="text-slate-500">ETA: {train.eta_next_station}</div>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};
