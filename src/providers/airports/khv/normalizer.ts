import type {
  FlightEndpoint,
  FlightSnapshot,
  FlightStatus
} from '../../../domain/flight.ts';

import type { KhvBoardEntry } from './parser.ts';

const AIRPORT_CODES: Record<string, string> = {
  'ХБР': 'KHV',
  'ШРМ': 'SVO',
  'ВВО': 'VVO',
  'ИКТ': 'IKT',
  'ТЛЧ': 'OVB'
};

function normalizeAirport(value: string): string | null {
  const code = value.split('/').at(-1)?.trim().toUpperCase();

  if (!code) {
    return null;
  }

  return AIRPORT_CODES[code] ??
    (/^[A-Z]{3}$/.test(code) ? code : null);
}

function normalizeStatus(value: string): FlightStatus {
  const status = value.toLowerCase().replace(/ё/g, 'е');

  if (status.startsWith('отменен')) {
    return 'cancelled';
  }

  if (status.startsWith('задерживается')) {
    return 'delayed';
  }

  if (status.startsWith('вылетел')) {
    return 'departed';
  }

  if (status.startsWith('прилетел')) {
    return 'landed';
  }

  if (status.startsWith('ожидается')) {
    return 'scheduled';
  }

  return 'unknown';
}

function normalizeDate(value: string): string {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);

  if (!match) {
    throw new Error('Invalid KHV flight date');
  }

  const [, day, month, year] = match;
  const date = `${year}-${month}-${day}`;

  const timestamp = Date.parse(`${date}T00:00:00Z`);

  if (!Number.isFinite(timestamp) ||
      new Date(timestamp).toISOString().slice(0, 10) !== date) {
    throw new Error('Invalid KHV flight date');
  }

  return date;
}

function localTimestamp(date: string, time: string): string {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new Error('Invalid KHV flight time');
  }

  return `${date}T${time}:00+10:00`;
}

const MONTHS = [
  'января', 'февраля', 'марта',
  'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября',
  'октября', 'ноября', 'декабря'
];

function parseReportedTime(
  value: string | null,
  boardDate: string
): string | null {
  if (!value) {
    return null;
  }

  const numeric = /(\d{2}\.\d{2}\.\d{4})\s+(\d{2}:\d{2})$/
    .exec(value.trim());

  if (numeric) {
    try {
      return localTimestamp(
        normalizeDate(numeric[1]),
        numeric[2]
      );
    } catch {
      return null;
    }
  }

  const named = /(\d{1,2})\s+([а-яё]+)(?:\s+\([^)]*\))?\s+(\d{2}:\d{2})$/iu
    .exec(value.trim());

  if (!named) {
    return null;
  }

  const month = MONTHS.indexOf(named[2].toLowerCase()) + 1;

  if (month === 0) {
    return null;
  }

  const year = Number(boardDate.slice(0, 4));
  const candidates: string[] = [];

  for (const candidateYear of [year - 1, year, year + 1]) {
    try {
      const date = normalizeDate(
        `${named[1].padStart(2, '0')}.${String(month).padStart(2, '0')}.${candidateYear}`
      );

      candidates.push(localTimestamp(date, named[3]));
    } catch {
      continue;
    }
  }

  const reference = Date.parse(`${boardDate}T00:00:00+10:00`);

  candidates.sort((a, b) =>
    Math.abs(Date.parse(a) - reference) -
    Math.abs(Date.parse(b) - reference)
  );

  return candidates[0] ?? null;
}

function parseEstimatedTime(
  value: string,
  date: string,
  scheduledTime: string,
  status: FlightStatus
): string | null {
  if (status !== 'delayed' && status !== 'scheduled') {
    return null;
  }

  const explicit = parseReportedTime(value, date);

  if (explicit) {
    return explicit;
  }

  const match = /(?:до|в)\s+((?:[01]\d|2[0-3]):[0-5]\d)$/i
    .exec(value.trim());

  if (!match) {
    return null;
  }

  if (status === 'delayed' && match[1] < scheduledTime) {
    return null;
  }

  return localTimestamp(date, match[1]);
}

function createEndpoint(airport: string): FlightEndpoint {
  return {
    airport,
    terminal: null,
    gate: null,
    stand: null,
    scheduledTime: null,
    estimatedTime: null,
    actualTime: null,
    delayMinutes: null,
    passengerTransferMethod: 'unknown'
  };
}

export function normalizeKhvEntry(
  entry: KhvBoardEntry,
  observedAt: string
): FlightSnapshot | null {

  if (entry.route.length !== 2) {
    return null;
  }

  const origin = normalizeAirport(entry.route[0]);
  const destination = normalizeAirport(entry.route[1]);

  if (!origin || !destination) {
    return null;
  }

  if (
    (entry.direction === 'departure' && origin !== 'KHV') ||
    (entry.direction === 'arrival' && destination !== 'KHV')
  ) {
    return null;
  }

  const date = normalizeDate(entry.date);

  const departure = createEndpoint(origin);
  const arrival = createEndpoint(destination);

  const endpoint = entry.direction === 'departure'
    ? departure
    : arrival;

  endpoint.scheduledTime = localTimestamp(
    date,
    entry.scheduledTime
  );

  const status = normalizeStatus(entry.status);

  endpoint.actualTime = parseReportedTime(
    entry.actualTime,
    date
  );

  endpoint.estimatedTime = parseEstimatedTime(
    entry.status,
    date,
    entry.scheduledTime,
    status
  );

  const updatedTime = endpoint.actualTime ??
    endpoint.estimatedTime;

  if (updatedTime) {
    endpoint.delayMinutes = Math.max(
      0,
      Math.round(
        (Date.parse(updatedTime) -
         Date.parse(endpoint.scheduledTime)) / 60000
      )
    );
  }

  return {
    source: 'airport-khv',
    flightNumber: entry.flightNumber.replace(/\s+/g, '').toUpperCase(),
    departureDate: entry.direction === 'departure' ? date : null,
    status,
    departure,
    arrival,
    aircraft: {
      registration: null,
      type: entry.aircraftType
    },
    observedAt
  };
}