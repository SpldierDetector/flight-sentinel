import type {
    BookingSnapshot,
    FlightSegment
} from '../../domain/booking.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object'
        && value !== null
        && !Array.isArray(value);
}

function requireRecord(
    value: unknown,
    field: string
): Record<string, unknown> {
    if (!isRecord(value)) {
        throw new Error(`Invalid ${field}`);
    }

    return value;
}

function readString(
    data: Record<string, unknown>,
    field: string
): string {
    const value = data[field];

    if (typeof value !== 'string' || value.trim() === '') {
        throw new Error(`Invalid field: ${field}`);
    }

    return value;
}

function readTimestamp(
    data: Record<string, unknown>,
    field: string
): string {
    const value = readString(data, field);

    if (!Number.isFinite(Date.parse(value))
        || !/(Z|[+-]\d{2}:\d{2})$/.test(value)) {
        throw new Error(`Invalid date: ${field}`);
    }

    return value;
}

function normalizeSegment(raw: unknown): FlightSegment {
    const segment = requireRecord(raw, 'segment structure');
    const origin = requireRecord(segment.origin, 'origin');
    const destination = requireRecord(segment.destination, 'destination');

    const segmentNumber = segment.segment_number;
    const isChanged = segment.is_changed;

    if (
        typeof segmentNumber !== 'number'
        || !Number.isInteger(segmentNumber)
        || segmentNumber < 1
    ) {
        throw new Error('Invalid segment number');
    }

    if (typeof isChanged !== 'boolean') {
        throw new Error('Invalid field: is_changed');
    }

    return {
        segmentNumber,
        carrier: readString(segment, 'airline_code'),
        flightNumber: readString(segment, 'flight_number'),
        operatingCarrier: readString(segment, 'operating_airline_code'),
        operatingFlightNumber: readString(segment, 'operating_flight_number'),
        aircraftType: readString(segment, 'aircraft_type'),
        departureAirport: readString(origin, 'code'),
        arrivalAirport: readString(destination, 'code'),
        departureTime: readTimestamp(segment, 'departure_time'),
        arrivalTime: readTimestamp(segment, 'arrival_time'),
        status: readString(segment, 'segment_status'),
        statusCode: readString(segment, 'status_code'),
        isChanged
    };
}

export function normalizeBooking(raw: unknown): BookingSnapshot {
    const response = requireRecord(raw, 'booking structure');

    if (response.success !== true) {
        throw new Error('Booking request failed');
    }

    const data = requireRecord(response.data, 'booking structure');

    if (!Array.isArray(data.all_legs)) {
        throw new Error('Invalid booking structure');
    }

    const segments: FlightSegment[] = [];
    const segmentNumbers = new Set<number>();

    for (const rawLeg of data.all_legs) {
        const leg = requireRecord(rawLeg, 'leg structure');

        if (!Array.isArray(leg.segments)) {
            throw new Error('Invalid leg structure');
        }

        for (const rawSegment of leg.segments) {
            const segment = normalizeSegment(rawSegment);

            if (segmentNumbers.has(segment.segmentNumber)) {
                throw new Error(
                    `Duplicate segment number: ${segment.segmentNumber}`
                );
            }

            segmentNumbers.add(segment.segmentNumber);
            segments.push(segment);
        }
    }

    if (segments.length === 0) {
        throw new Error('Booking contains no segments');
    }

    return {
        segmentCount: segments.length,
        segments
    };
}