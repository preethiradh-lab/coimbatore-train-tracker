export interface Station {
  id: number;
  code: string;
  name: string;
  latitude: number;
  longitude: number;
  zone: string;
  division: string;
  is_major_junction: boolean;
}

export interface TrackRoute {
  id: number;
  name: string;
  description: string;
  coordinates_json: [number, number][]; // [lng, lat] list
}

export interface Train {
  id: number;
  train_number: string;
  name: string;
  train_type: 'VANDE_BHARAT' | 'INTERCITY' | 'EXPRESS' | 'PASSENGER' | 'FREIGHT';
  source_station: number;
  dest_station: number;
  source_station_name: string;
  dest_station_name: string;
  active_in_region: boolean;
}

export interface LiveTrainTelemetry {
  id: number;
  train_number: string;
  train_name: string;
  train_type: 'VANDE_BHARAT' | 'INTERCITY' | 'EXPRESS' | 'PASSENGER' | 'FREIGHT';
  source_station_code: string;
  dest_station_code: string;
  latitude: number;
  longitude: number;
  speed_kmh: number;
  heading_deg: number;
  delay_minutes: number;
  current_status: string;
  next_station_name: string | null;
  eta_next_station: string;
  last_updated: string;
}

export interface TrainAlert {
  id: number;
  train: number;
  train_number: string;
  train_name: string;
  title: string;
  message: string;
  severity: 'INFO' | 'WARNING' | 'DELAY' | 'PLATFORM';
  created_at: string;
  is_active: boolean;
}

