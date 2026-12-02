import type { Station, TrackRoute, Train, LiveTrainTelemetry, TrainAlert } from '../types/train';
import {
  STATIC_STATIONS,
  STATIC_ROUTES,
  STATIC_TRAINS,
  INITIAL_STATIC_TELEMETRY,
  STATIC_ALERTS,
  STATIC_ROUTE_COORDINATES,
} from '../data/staticRailData';

let localTelemetryState: LiveTrainTelemetry[] = JSON.parse(
  JSON.stringify(INITIAL_STATIC_TELEMETRY)
);

function calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  const lat1Rad = toRad(lat1);
  const lat2Rad = toRad(lat2);
  const diffLon = toRad(lon2 - lon1);

  const x = Math.sin(diffLon) * Math.cos(lat2Rad);
  const y =
    Math.cos(lat1Rad) * Math.sin(lat2Rad) -
    Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(diffLon);

  const initialBearing = toDeg(Math.atan2(x, y));
  return (initialBearing + 360) % 360;
}

function runClientSideSimulationStep(): LiveTrainTelemetry[] {
  const coords = STATIC_ROUTE_COORDINATES;

  localTelemetryState = localTelemetryState.map((train) => {
    let bestIdx = 0;
    let minDist = Infinity;
    for (let i = 0; i < coords.length; i++) {
      const pt = coords[i]; // [lng, lat]
      const dist = Math.pow(pt[1] - train.latitude, 2) + Math.pow(pt[0] - train.longitude, 2);
      if (dist < minDist) {
        minDist = dist;
        bestIdx = i;
      }
    }

    const direction = parseInt(train.train_number.slice(-1), 10) % 2 === 0 ? 1 : -1;
    const nextIdx = (bestIdx + direction + coords.length) % coords.length;
    const targetPt = coords[nextIdx]; // [lng, lat]

    const prevLat = train.latitude;
    const prevLng = train.longitude;
    const newLng = targetPt[0];
    const newLat = targetPt[1];

    const heading = calculateBearing(prevLat, prevLng, newLat, newLng);
    const newSpeed = Math.round((45 + Math.random() * 50) * 10) / 10;

    return {
      ...train,
      latitude: newLat,
      longitude: newLng,
      heading_deg: heading,
      speed_kmh: newSpeed,
      last_updated: new Date().toISOString(),
    };
  });

  return localTelemetryState;
}

export const fetchStations = async (): Promise<Station[]> => STATIC_STATIONS;

export const fetchRoutes = async (): Promise<TrackRoute[]> => STATIC_ROUTES;

export const fetchTrains = async (): Promise<Train[]> => STATIC_TRAINS;

export const fetchLiveTelemetry = async (): Promise<LiveTrainTelemetry[]> => localTelemetryState;

export const fetchAlerts = async (): Promise<TrainAlert[]> => STATIC_ALERTS;

export const stepSimulation = async (): Promise<{
  status: string;
  updated: LiveTrainTelemetry[];
}> => {
  const updated = runClientSideSimulationStep();
  return { status: 'success', updated };
};
