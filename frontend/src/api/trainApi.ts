import axios from 'axios';
import type { Station, TrackRoute, Train, LiveTrainTelemetry, TrainAlert } from '../types/train';

const API_BASE = '/api';

export const fetchStations = async (): Promise<Station[]> => {
  const res = await axios.get(`${API_BASE}/stations/`);
  return res.data;
};

export const fetchRoutes = async (): Promise<TrackRoute[]> => {
  const res = await axios.get(`${API_BASE}/routes/`);
  return res.data;
};

export const fetchTrains = async (): Promise<Train[]> => {
  const res = await axios.get(`${API_BASE}/trains/`);
  return res.data;
};

export const fetchLiveTelemetry = async (): Promise<LiveTrainTelemetry[]> => {
  const res = await axios.get(`${API_BASE}/live/`);
  return res.data;
};

export const fetchAlerts = async (): Promise<TrainAlert[]> => {
  const res = await axios.get(`${API_BASE}/alerts/`);
  return res.data;
};

export const stepSimulation = async (): Promise<{ status: string; updated: LiveTrainTelemetry[] }> => {
  const res = await axios.post(`${API_BASE}/simulation/step/`);
  return res.data;
};
