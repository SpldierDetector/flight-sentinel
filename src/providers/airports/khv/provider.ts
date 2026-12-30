import type {
  FlightQuery,
  FlightSnapshot
} from '../../../domain/flight.ts';

import type {
  FlightProvider
} from '../../flight-provider.ts';

import { parseKhvBoard } from './parser.ts';
import { normalizeKhvEntry } from './normalizer.ts';

export class KhvFlightProvider implements FlightProvider {
  readonly name = 'airport-khv';

  private readonly loadHtml: () => Promise<string>;

  constructor(loadHtml: () => Promise<string>) {
    this.loadHtml = loadHtml;
  }

  async getFlights(): Promise<FlightSnapshot[]> {
    const html = await this.loadHtml();
    const entries = parseKhvBoard(html);
    const observedAt = new Date().toISOString();

    const flights: FlightSnapshot[] = [];

    for (const entry of entries) {
      const flight = normalizeKhvEntry(entry, observedAt);

      if (flight) {
        flights.push(flight);
      }
    }

    return flights;
  }

  async findFlights(query: FlightQuery): Promise<FlightSnapshot[]> {
    const flightNumber = query.flightNumber
      .replace(/\s+/g, '')
      .toUpperCase();

    const departureAirport = query.departureAirport
      .trim()
      .toUpperCase();

    const arrivalAirport = query.arrivalAirport
      .trim()
      .toUpperCase();

    if (departureAirport !== 'KHV') {
      return [];
    }

    const flights = await this.getFlights();

    return flights.filter(flight =>
      flight.flightNumber === flightNumber &&
      flight.departureDate === query.departureDate &&
      flight.departure.airport === departureAirport &&
      flight.arrival.airport === arrivalAirport
    );
  }
}