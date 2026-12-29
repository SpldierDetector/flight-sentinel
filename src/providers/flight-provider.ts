import type {
  FlightQuery,
  FlightSnapshot
} from '../domain/flight.ts';

export interface FlightProvider {
  readonly name: string;

  findFlights(query: FlightQuery): Promise<FlightSnapshot[]>;
}