import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import {
  parseKhvBoard
} from '../../src/providers/airports/khv/parser.ts';

const html = await readFile(
  new URL('../fixtures/khv-board.html', import.meta.url),
  'utf8'
);

test('Parse departure flight', () => {
  const flights = parseKhvBoard(html);

  assert.equal(flights.length, 2);

  assert.deepEqual(flights[0], {
    direction: 'departure',
    airline: 'Test Airline',
    flightNumber: 'ZZ 100',
    aircraftType: 'Boeing 737-800',
    route: ['ХАБАРОВСК/ХБР', 'ИРКУТСК/ИКТ'],
    date: '29.12.2026',
    scheduledTime: '06:55',
    actualTime: null,
    status: 'Задерживается до 08:30'
  });
});

test('Parse arrival flight', () => {
  const flight = parseKhvBoard(html)[1];

  assert.equal(flight.direction, 'arrival');
  assert.equal(flight.flightNumber, 'ZZ 200');
  assert.equal(flight.actualTime, '29 декабря 10:15');
  assert.equal(flight.aircraftType, null);
  assert.equal(flight.status, 'Прилетел 10:15');
});

test('Reject invalid board structure', () => {
  assert.throws(
    () => parseKhvBoard('<html></html>'),
    /Invalid KHV board structure/
  );
});

test('Reject missing flight number', () => {
  const invalid = html.replace('data-flight="ZZ 100"', '');

  assert.throws(
    () => parseKhvBoard(invalid),
    /Missing flight attribute/
  );
});

test('Reject invalid flight route', () => {
  const invalid = html.replace(
    '["ХАБАРОВСК/ХБР","ИРКУТСК/ИКТ"]',
    '[]'
  );

  assert.throws(
    () => parseKhvBoard(invalid),
    /Invalid KHV flight route/
  );
});

test('Parse empty board', () => {
  const empty = `
    <div id="departure"></div>
    <div id="arrival"></div>
  `;

  assert.deepEqual(parseKhvBoard(empty), []);
});