import type {
    BookingSnapshot,
    BookingChange,
    FlightSegment,
    FieldChangeType
} from './booking.ts';

const TRACKED_FIELDS = {
    carrier: 'CARRIER_CHANGED',
    flightNumber: 'FLIGHT_NUMBER_CHANGED',
    operatingCarrier: 'OPERATING_CARRIER_CHANGED',
    operatingFlightNumber: 'OPERATING_FLIGHT_NUMBER_CHANGED',
    aircraftType: 'AIRCRAFT_TYPE_CHANGED',
    departureAirport: 'DEPARTURE_AIRPORT_CHANGED',
    arrivalAirport: 'ARRIVAL_AIRPORT_CHANGED',
    departureTime: 'DEPARTURE_TIME_CHANGED',
    arrivalTime: 'ARRIVAL_TIME_CHANGED',
    status: 'STATUS_CHANGED',
    statusCode: 'STATUS_CODE_CHANGED'
} as const satisfies Partial<
    Record<keyof FlightSegment, FieldChangeType>
>;

type TrackedField = keyof typeof TRACKED_FIELDS;

function indexSegments(
    segments: FlightSegment[]
): Map<number, FlightSegment> {
    const index = new Map<number, FlightSegment>();

    for (const segment of segments) {
        const number = segment.segmentNumber;

        if (!Number.isInteger(number) || number < 1) {
            throw new Error('Invalid segment number');
        }

        if (index.has(number)) {
            throw new Error(`Duplicate segment number: ${number}`);
        }

        index.set(number, segment);
    }

    return index;
}

function valuesEqual(
    field: TrackedField,
    before: string,
    after: string
): boolean {
    if (field === 'departureTime' || field === 'arrivalTime') {
        const beforeTime = Date.parse(before);
        const afterTime = Date.parse(after);

        if (!Number.isFinite(beforeTime) ||
            !Number.isFinite(afterTime)) {
            throw new Error(`Invalid date in field: ${field}`);
        }

        return beforeTime === afterTime;
    }

    return before === after;
}

export function compareBookings(
    previous: BookingSnapshot,
    current: BookingSnapshot
): BookingChange[] {
    const changes: BookingChange[] = [];

    const previousSegments = indexSegments(previous.segments);
    const currentSegments = indexSegments(current.segments);

    for (const [segmentNumber, before] of previousSegments) {
        const after = currentSegments.get(segmentNumber);

        if (!after) {
            changes.push({
                type: 'SEGMENT_REMOVED',
                segmentNumber,
                before,
                after: null
            });

            continue;
        }

        for (const field of Object.keys(TRACKED_FIELDS) as TrackedField[]) {
            if (!valuesEqual(field, before[field], after[field])) {
                changes.push({
                    type: TRACKED_FIELDS[field],
                    segmentNumber,
                    before: before[field],
                    after: after[field]
                });
            }
        }
    }

    for (const [segmentNumber, after] of currentSegments) {
        if (!previousSegments.has(segmentNumber)) {
            changes.push({
                type: 'SEGMENT_ADDED',
                segmentNumber,
                before: null,
                after
            });
        }
    }

    return changes;
}