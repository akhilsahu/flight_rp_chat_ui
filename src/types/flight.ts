export interface FlightData {
  Airline: string;
  Arrival_City: string;
  Arrival_Time: string;
  Departure_City: string;
  Departure_Time: string;
  Layover_City: string | null;
  Layover_Duration: string | null;
  Duration?: string;
  Offers: string | null;
  Price: string | number;
  flight_no: string;
  flight_type?: string;
  source?: string;
  extra_badges?: string | null;
  search_id?: string;
  data_id?: string;
  travel_option_id?: string;
  fare_id?: string;
  all_details?: Record<string, unknown>;
  navigation_details?: Record<string, unknown>;
}

export interface ClubbedFlightData {
  [flightNo: string]: {
    [source: string]: FlightData | FlightData[];
  };
}

export interface StreamEvent {
  status?: string;
  source?: string;
  progress?: number;
  done?: boolean;
  is_stale?: boolean;
  event?: string;
  data?: ClubbedFlightData;
  results?: ClubbedFlightData;
  error?: string;
}

export interface FlightSearchStartResponse {
  task_id: string;
  stream_url: string;
  stale_data?: ClubbedFlightData;
}
