import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const FIXTURE_PATH = new URL(
  './fixtures/booking-original.json',
  import.meta.url
);

export function normalizeBooking(data) {
  if (data.success !== true) {
    throw new Error('Booking request failed');
  }

  if (!Array.isArray(data.data?.all_legs)) {
    throw new Error('Invalid booking structure');
  }

  const segments = data.data.all_legs.flatMap((leg) => {
    if (!Array.isArray(leg.segments)) {
      throw new Error('Invalid leg structure');
    }

    return leg.segments.map((segment) => ({
      segmentNumber: segment.segment_number,
      carrier: segment.airline_code,
      flightNumber: segment.flight_number,
      operatingCarrier: segment.operating_airline_code,
      operatingFlightNumber: segment.operating_flight_number,
      aircraftType: segment.aircraft_type,
      departureAirport: segment.origin.code,
      arrivalAirport: segment.destination.code,
      departureTime: segment.departure_time,
      arrivalTime: segment.arrival_time,
      status: segment.segment_status,
      statusCode: segment.status_code,
      isChanged: segment.is_changed
    }));
  });

  return {
    segmentCount: segments.length,
    segments
  };
}

export async function loadBooking(filePath) {
  const content = await readFile(filePath, 'utf8');
  const rawBooking = JSON.parse(content);

  return normalizeBooking(rawBooking);
}

async function main() {
  const booking = await loadBooking(FIXTURE_PATH);

  console.log(JSON.stringify(booking, null, 2));
}

const isMainModule =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  main().catch((error) => {
    console.error('Booking processing failed:', error.message);
    process.exitCode = 1;
  });
}