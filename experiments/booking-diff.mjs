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
};

function indexSegments(segments) {
  const index = new Map();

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

function valuesEqual(field, before, after) {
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

export function compareBookings(previous, current) {
  const changes = [];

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

    for (const [field, type] of Object.entries(TRACKED_FIELDS)) {
      if (!valuesEqual(field, before[field], after[field])) {
        changes.push({
          type,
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