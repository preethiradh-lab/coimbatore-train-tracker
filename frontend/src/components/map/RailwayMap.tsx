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

// Reliable, 100% free Tile providers with NO API Key watermark
const TILE_URLS: Record<string, { url: string; className?: string; attribution: string }> = {
  dark: {
    // High-resolution real OpenStreetMap with true Google Maps Dark Transit styling (roads, terrain, city labels)
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    className: 'dark-transit-tiles',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
  satellite: {
    // Real Esri World Imagery Satellite View
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
  },
  standard: {
    // Clean standard OpenStreetMap street view
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
};

// Custom Google Maps style Station Pin
const createStationIcon = (station: Station) => {
  const isMajor = station.is_major_junction;
  const pinColor = isMajor ? '#ef4444' : '#3b82f6';
  const size = isMajor ? 14 : 10;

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

// High-visibility Google Maps style Train Marker with Heading Arrow & Speed Badge
const createTrainIcon = (train: LiveTrainTelemetry, isSelected: boolean) => {
  const isVandeBharat = train.train_type === 'VANDE_BHARAT';
  const primaryColor = isVandeBharat ? '#f97316' : '#2563eb';
  const borderRing = isSelected ? '#10b981' : '#ffffff';

  const html = `
    <div style="position: relative; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
      <!-- Glowing pulse ring around train -->
      <div style="
        position: absolute;
        width: 38px;
        height: 38px;
        border-radius: 50%;
        background: ${primaryColor};
        opacity: ${isSelected ? 0.35 : 0.2};
        animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
      "></div>

      <!-- Heading Directional Arrow Pointer -->
      <div style="
        position: absolute;
        width: 42px;
        height: 42px;
        transform: rotate(${train.heading_deg}deg);
        transform-origin: center center;
        display: flex;
        justify-content: center;
        align-items: flex-start;
      ">
        <div style="
          width: 0;
          height: 0;
          border-left: 6px solid transparent;
          border-right: 6px solid transparent;
          border-bottom: 9px solid #38bdf8;
          filter: drop-shadow(0 2px 4px rgba(0,0,0,0.8));
          margin-top: -3px;
        "></div>
      </div>

      <!-- Main Train Circle Badge -->
      <div style="
        position: relative;
        width: 30px;
        height: 30px;
        background: ${primaryColor};
        border: 2.5px solid ${borderRing};
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(0,0,0,0.8);
        z-index: 20;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <rect width="16" height="16" x="4" y="3" rx="2"/>
          <path d="M4 11h16"/>
          <path d="M12 3v8"/>
          <path d="m8 19-2 3"/>
          <path d="m18 22-2-3"/>
          <circle cx="8" cy="15" r="1"/>
          <circle cx="16" cy="15" r="1"/>
        </svg>
      </div>

      <!-- Floating ETA/Speed Tag (like Google Maps transit pill) -->
      <div style="
        position: absolute;
        bottom: -16px;
        background: rgba(15, 23, 42, 0.9);
        color: #e2e8f0;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-weight: 700;
        font-size: 10px;
        padding: 1px 5px;
        border-radius: 4px;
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
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -22],
  });
};

export const RailwayMap: React.FC<RailwayMapProps> = ({
  stations,
  routes,
  telemetries,
  selectedTrainId,
  onSelectTrain,
}) => {
  // Center map on Coimbatore Railway Hub
  const cbeCenter: [number, number] = [10.9950, 77.0100];
  const [currentLayer, setCurrentLayer] = useState<'dark' | 'satellite' | 'standard'>('dark');

  return (
    <div className="w-full h-full relative">
      {/* Google Maps Style Layer Switcher Floating Button */}
      <div className="absolute top-4 right-4 z-[1000] flex items-center bg-slate-900/90 backdrop-blur border border-slate-700/80 rounded-xl p-1 shadow-2xl">
        <div className="flex items-center gap-1 text-xs text-slate-300 px-2 py-1">
          <Layers className="w-4 h-4 text-blue-400" />
          <span className="font-semibold mr-1">Map View:</span>
        </div>
        <button
          onClick={() => setCurrentLayer('dark')}
          className={`px-2.5 py-1 text-xs rounded-lg font-medium transition ${
            currentLayer === 'dark' ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          Dark Transit
        </button>
        <button
          onClick={() => setCurrentLayer('satellite')}
          className={`px-2.5 py-1 text-xs rounded-lg font-medium transition ${
            currentLayer === 'satellite' ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          Satellite
        </button>
        <button
          onClick={() => setCurrentLayer('standard')}
          className={`px-2.5 py-1 text-xs rounded-lg font-medium transition ${
            currentLayer === 'standard' ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          Street
        </button>
      </div>

      {/* Floating Route Distance / Travel Info Pill (Google Maps Style) */}
      <div className="absolute top-4 left-4 z-[1000] bg-slate-900/90 backdrop-blur border border-slate-700/80 rounded-2xl p-3 shadow-2xl max-w-sm flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold text-lg">
          🚆
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-600 text-white">
              SR - SA Division
            </span>
            <span className="text-xs font-mono text-emerald-400 font-bold">115 km Corridor</span>
          </div>
          <div className="text-sm font-bold text-white mt-0.5">
            Palakkad ➔ Coimbatore ➔ Tiruppur
          </div>
          <div className="text-[11px] text-slate-400">
            Active Broad-Gauge Electric Double Track
          </div>
        </div>
      </div>

      <MapContainer
        center={cbeCenter}
        zoom={10}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
      >
        {/* Real OpenStreetMap / Esri TileLayer with NO API Key watermark */}
        <TileLayer
          key={currentLayer}
          attribution={TILE_URLS[currentLayer].attribution}
          url={TILE_URLS[currentLayer].url}
          className={TILE_URLS[currentLayer].className}
          maxZoom={19}
        />

        {/* 1. Track Corridors - Glowing Electric Blue Polyline like Google Maps Navigation */}
        {routes.map((route) => {
          const latLngs: [number, number][] = route.coordinates_json.map(
            ([lng, lat]) => [lat, lng]
          );

          return (
            <React.Fragment key={route.id}>
              {/* Layer A: Broad Outer Glow */}
              <Polyline
                positions={latLngs}
                pathOptions={{
                  color: '#0284c7',
                  weight: 10,
                  opacity: 0.3,
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
              {/* Layer B: Main Vibrant Cyan Transit Line */}
              <Polyline
                positions={latLngs}
                pathOptions={{
                  color: '#38bdf8',
                  weight: 5,
                  opacity: 0.95,
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
              {/* Layer C: Core White Centerline for railway track depth */}
              <Polyline
                positions={latLngs}
                pathOptions={{
                  color: '#ffffff',
                  weight: 1.5,
                  opacity: 0.7,
                  dashArray: '8, 8',
                }}
              />
            </React.Fragment>
          );
        })}

        {/* 2. Railway Stations with Permanent Tooltips like Google Maps Places */}
        {stations.map((station) => (
          <Marker
            key={station.code}
            position={[station.latitude, station.longitude]}
            icon={createStationIcon(station)}
          >
            <Tooltip
              direction="top"
              offset={[0, -8]}
              opacity={0.95}
              permanent={station.is_major_junction}
              className="custom-station-tooltip"
            >
              <div className="font-semibold text-xs px-1 text-slate-900 flex items-center gap-1">
                <span>{station.name}</span>
                <span className="font-mono text-[10px] text-slate-500 font-bold">({station.code})</span>
              </div>
            </Tooltip>
            <Popup>
              <div className="p-1 text-slate-900">
                <div className="font-bold text-sm flex items-center gap-1.5">
                  <span>🚉 {station.name}</span>
                  <span className="bg-slate-200 text-slate-800 text-xs px-1.5 py-0.5 rounded font-mono">
                    {station.code}
                  </span>
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  Zone: {station.zone} | Division: {station.division}
                </div>
                {station.is_major_junction && (
                  <div className="mt-1.5 inline-block text-[11px] font-bold text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">
                    ★ Major Terminal / Junction Hub
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* 3. Live Moving Train Markers */}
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
                <div className="p-1.5 text-slate-900 min-w-[210px]">
                  <div className="font-bold text-sm flex items-center justify-between gap-2">
                    <span className="truncate">{train.train_name}</span>
                    <span className="text-xs bg-blue-100 text-blue-700 font-mono px-1.5 py-0.5 rounded font-bold">
                      #{train.train_number}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 mt-1.5 flex items-center justify-between">
                    <span>Route:</span>
                    <span className="font-bold font-mono text-slate-800">
                      {train.source_station_code} ➔ {train.dest_station_code}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-200 text-xs">
                    <div>
                      <span className="text-slate-500">Live Speed:</span>{' '}
                      <div className="font-bold text-emerald-600 text-sm">{train.speed_kmh} km/h</div>
                    </div>
                    <div>
                      <span className="text-slate-500">Status:</span>{' '}
                      <div className={`font-semibold ${train.delay_minutes > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {train.delay_minutes > 0 ? `+${train.delay_minutes} min late` : 'On Schedule'}
                      </div>
                    </div>
                  </div>

                  {train.next_station_name && (
                    <div className="text-xs text-slate-600 mt-2 bg-slate-100 p-1.5 rounded">
                      Next Stop: <strong className="text-slate-800">{train.next_station_name}</strong>
                      <div className="text-[11px] text-slate-500">ETA: {train.eta_next_station}</div>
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
