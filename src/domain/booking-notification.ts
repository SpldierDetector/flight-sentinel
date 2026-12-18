import type {
    BookingChange,
    BookingSnapshot,
    FlightSegment,
    FieldChangeType
} from './booking.ts';

const EVENT_LABELS: Record<FieldChangeType, string> = {
    CARRIER_CHANGED: 'Carrier',
    FLIGHT_NUMBER_CHANGED: 'Flight number',
    OPERATING_CARRIER_CHANGED: 'Operating carrier',
    OPERATING_FLIGHT_NUMBER_CHANGED: 'Operating flight number',
    AIRCRAFT_TYPE_CHANGED: 'Aircraft type',
    DEPARTURE_AIRPORT_CHANGED: 'Departure airport',
    ARRIVAL_AIRPORT_CHANGED: 'Arrival airport',
    DEPARTURE_TIME_CHANGED: 'Departure time',
    ARRIVAL_TIME_CHANGED: 'Arrival time',
    STATUS_CHANGED: 'Segment status',
    STATUS_CODE_CHANGED: 'Status code'
};

function describeSegment(segment: FlightSegment): string {
    return (
        `${segment.carrier} ${segment.flightNumber} | ` +
        `${segment.departureAirport} → ${segment.arrivalAirport}`
    );
}

function formatChange(change: BookingChange): string {
    if (change.type === 'SEGMENT_ADDED') {
        return `Segment added: ${describeSegment(change.after)}`;
    }

    if (change.type === 'SEGMENT_REMOVED') {
        return `Segment removed: ${describeSegment(change.before)}`;
    }

    const label = EVENT_LABELS[change.type] ?? change.type;

    return `${label}: ${change.before} → ${change.after}`;
}

export function formatBookingChanges(
    changes: BookingChange[],
    currentBooking: BookingSnapshot
): string {
    if (changes.length === 0) {
        return '';
    }

    const groupedChanges = new Map<number, BookingChange[]>();

    for (const change of changes) {
        const events = groupedChanges.get(change.segmentNumber) ?? [];

        events.push(change);
        groupedChanges.set(change.segmentNumber, events);
    }

    const lines = ['⚠️ Booking changes detected'];

    for (const [segmentNumber, events] of groupedChanges) {
        const segment = currentBooking.segments.find(
            (item) => item.segmentNumber === segmentNumber
        );

        const heading = segment
            ? describeSegment(segment)
            : `Segment ${segmentNumber}`;

        lines.push('');
        lines.push(`✈️ ${heading}`);

        for (const event of events) {
            lines.push(`• ${formatChange(event)}`);
        }
    }

    return lines.join('\n');
}