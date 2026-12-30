import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import {
  parseKhvBoard
} from '../../src/providers/airports/khv/parser.ts';

import {
  normalizeKhvEntry
} from '../../src/providers/airports/khv/normalizer.ts';

const html = await readFile(
  new URL('../fixtures/khv-board.html', import.meta.url),
  'utf8'
);

const [departure, arrival] = parseKhvBoard(html);
const observedAt = '2026-12-29T00:00:00Z';

test('Normalize departure flight', () => {
  const flight = normalizeKhvEntry(departure, observedAt);

  assert.equal(flight.source, 'airport-khv');
  assert.equal(flight.flightNumber, 'ZZ100');
  assert.equal(flight.departureDate, '2026-12-29');
  assert.equal(flight.departure.airport, 'KHV');
  assert.equal(flight.arrival.airport, 'IKT');
  assert.equal(flight.status, 'delayed');
  assert.equal(flight.departure.scheduledTime,
    '2026-12-29T06:55:00+10:00');
  assert.equal(flight.departure.estimatedTime,
    '2026-12-29T08:30:00+10:00');
  assert.equal(flight.departure.delayMinutes, 95);
  assert.equal(flight.aircraft.type, 'Boeing 737-800');
  assert.equal(flight.arrival.scheduledTime, null);
  assert.equal(flight.departure.passengerTransferMethod, 'unknown');
});

test('Normalize arrival flight', () => {
  const flight = normalizeKhvEntry(arrival, observedAt);

  assert.equal(flight.departure.airport, 'SVO');
  assert.equal(flight.arrival.airport, 'KHV');
  assert.equal(flight.departureDate, null);
  assert.equal(flight.status, 'landed');
  assert.equal(flight.arrival.actualTime,
    '2026-12-29T10:15:00+10:00');
  assert.equal(flight.arrival.delayMinutes, 15);
});

test('Normalize actual time across New Year', () => {
  const flight = normalizeKhvEntry({
    ...departure,
    date: '31.12.2026',
    scheduledTime: '23:50',
    actualTime: '1 января (Пятница) 00:30',
    status: 'Вылетел в 00:30'
  }, observedAt);

  assert.equal(flight.departure.actualTime,
    '2027-01-01T00:30:00+10:00');
  assert.equal(flight.departure.delayMinutes, 40);
});

test('Normalize explicit overnight delay', () => {
  const flight = normalizeKhvEntry({
    ...departure,
    date: '31.12.2026',
    scheduledTime: '23:50',
    status: 'Задерживается до 01.01.2027 00:30'
  }, observedAt);

  assert.equal(flight.departure.delayMinutes, 40);
});

test('Do not guess ambiguous overnight delay', () => {
  const flight = normalizeKhvEntry({
    ...departure,
    scheduledTime: '23:50',
    status: 'Задерживается до 00:30'
  }, observedAt);

  assert.equal(flight.departure.estimatedTime, null);
  assert.equal(flight.departure.delayMinutes, null);
});

test('Normalize cancelled flight', () => {
  const flight = normalizeKhvEntry({
    ...departure,
    status: 'Отменён'
  }, observedAt);

  assert.equal(flight.status, 'cancelled');
  assert.equal(flight.departure.delayMinutes, null);
});

test('Skip unsupported airport code', () => {
  assert.equal(normalizeKhvEntry({
    ...departure,
    route: ['ХАБАРОВСК/ХБР', 'ТЕСТ/ТСТ']
  }, observedAt), null);
});

test('Skip multi-stop flight', () => {
  assert.equal(normalizeKhvEntry({
    ...departure,
    route: [
      'ХАБАРОВСК/ХБР',
      'ИРКУТСК/ИКТ',
      'МОСКВА/ШРМ'
    ]
  }, observedAt), null);
});

test('Reject invalid flight date', () => {
  assert.throws(() => normalizeKhvEntry({
    ...departure,
    date: '31.02.2026'
  }, observedAt), /Invalid KHV flight date/);
});