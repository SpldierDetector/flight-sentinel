export interface FlightSegment {
    segmentNumber: number;
    carrier: string;
    flightNumber: string;
    operatingCarrier: string;
    operatingFlightNumber: string;
    aircraftType: string;
    departureAirport: string;
    arrivalAirport: string;
    departureTime: string;
    arrivalTime: string;
    status: string;
    statusCode: string;
    isChanged: boolean;
}

export interface BookingSnapshot {
    segmentCount: number;
    segments: FlightSegment[];
}

export type FieldChangeType =
    | 'CARRIER_CHANGED'
    | 'FLIGHT_NUMBER_CHANGED'
    | 'OPERATING_CARRIER_CHANGED'
    | 'OPERATING_FLIGHT_NUMBER_CHANGED'
    | 'AIRCRAFT_TYPE_CHANGED'
    | 'DEPARTURE_AIRPORT_CHANGED'
    | 'ARRIVAL_AIRPORT_CHANGED'
    | 'DEPARTURE_TIME_CHANGED'
    | 'ARRIVAL_TIME_CHANGED'
    | 'STATUS_CHANGED'
    | 'STATUS_CODE_CHANGED';

export type BookingChange =
    | {
        type: FieldChangeType;
        segmentNumber: number;
        before: string;
        after: string;
    }
    | {
        type: 'SEGMENT_ADDED';
        segmentNumber: number;
        before: null;
        after: FlightSegment;
    }
    | {
        type: 'SEGMENT_REMOVED';
        segmentNumber: number;
        before: FlightSegment;
        after: null;
    };