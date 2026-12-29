export type FlightStatus =
  | 'scheduled'
  | 'delayed'
  | 'boarding'
  | 'departed'
  | 'airborne'
  | 'landed'
  | 'cancelled'
  | 'diverted'
  | 'unknown';

export type PassengerTransferMethod =
  | 'jet_bridge'
  | 'bus'
  | 'walk'
  | 'mixed'
  | 'unknown';

export interface FlightQuery {
  flightNumber: string;
  departureDate: string;
  departureAirport: string;
  arrivalAirport: string;
}

export interface FlightEndpoint {
  airport: string;
  terminal: string | null;
  gate: string | null;
  stand: string | null;
  scheduledTime: string | null;
  estimatedTime: string | null;
  actualTime: string | null;
  delayMinutes: number | null;
  passengerTransferMethod: PassengerTransferMethod;
}

export interface FlightAircraft {
  registration: string | null;
  type: string | null;
}

export interface FlightSnapshot {
  source: string;
  flightNumber: string;
  departureDate: string | null;
  status: FlightStatus;
  departure: FlightEndpoint;
  arrival: FlightEndpoint;
  aircraft: FlightAircraft;
  observedAt: string;
}