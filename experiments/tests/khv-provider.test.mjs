import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import {
  KhvFlightProvider
} from '../../src/providers/airports/khv/provider.ts';

import {
  loadKhvBoardHtml
} from '../../src/providers/airports/khv/http.ts';

const html = await readFile(
  new URL('../fixtures/khv-board.html', import.meta.url),
  'utf8'
);

const query = {
  flightNumber: 'zz 100',
  departureDate: '2026-12-29',
  departureAirport: 'KHV',
  arrivalAirport: 'IKT'
};

test('Load normalized airport flights', async () => {
  const provider = new KhvFlightProvider(async () => html);

  const flights = await provider.getFlights();

  assert.equal(flights.length, 2);
});

test('Find matching departure flight', async () => {
  const provider = new KhvFlightProvider(async () => html);

  const flights = await provider.findFlights(query);

  assert.equal(flights.length, 1);
  assert.equal(flights[0].flightNumber, 'ZZ100');
  assert.equal(flights[0].departure.delayMinutes, 95);
});

test('Reject non-matching flight date and route', async () => {
  const provider = new KhvFlightProvider(async () => html);

  assert.deepEqual(await provider.findFlights({
    ...query,
    departureDate: '2026-12-30'
  }), []);

  assert.deepEqual(await provider.findFlights({
    ...query,
    arrivalAirport: 'SVO'
  }), []);
});

test('Skip unsupported departure airport', async () => {
  const provider = new KhvFlightProvider(async () => {
    throw new Error('Loader must not be called');
  });

  assert.deepEqual(await provider.findFlights({
    ...query,
    departureAirport: 'SVO'
  }), []);
});

test('Propagate provider loading failure', async () => {
  const provider = new KhvFlightProvider(async () => {
    throw new Error('Network failure');
  });

  await assert.rejects(
    () => provider.getFlights(),
    /Network failure/
  );
});

test('Load HTML from HTTP response', async () => {
  const result = await loadKhvBoardHtml(async () =>
    new Response(html, {
      headers: {
        'content-type': 'text/html; charset=utf-8'
      }
    })
  );

  assert.equal(result, html);
});

test('Reject HTTP error', async () => {
  await assert.rejects(
    () => loadKhvBoardHtml(async () =>
      new Response('', { status: 429 })
    ),
    /KHV board HTTP error: 429/
  );
});

test('Reject non-HTML response', async () => {
  await assert.rejects(
    () => loadKhvBoardHtml(async () =>
      new Response('{}', {
        headers: {
          'content-type': 'application/json'
        }
      })
    ),
    /Invalid KHV board content type/
  );
});