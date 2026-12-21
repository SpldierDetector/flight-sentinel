import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { normalizeBooking } from '../../src/providers/aeroflot/booking.ts';

const original = JSON.parse(
    await readFile(
        new URL('../fixtures/booking-original.json', import.meta.url),
        'utf8'
    )
);

test('Normalize valid booking', () => {
    const booking = normalizeBooking(original);

    assert.equal(booking.segmentCount, 2);
    assert.equal(booking.segments[0].flightNumber, '1711');
    assert.equal(booking.segments[0].departureAirport, 'KHV');
    assert.equal(booking.segments[0].arrivalAirport, 'SVO');
    assert.equal(booking.segments[0].isChanged, false);
});

test('Reject null booking response', () => {
    assert.throws(
        () => normalizeBooking(null),
        /Invalid booking structure/
    );
});

test('Reject unsuccessful booking response', () => {
    assert.throws(
        () => normalizeBooking({ success: false }),
        /Booking request failed/
    );
});

test('Reject invalid booking structure', () => {
    assert.throws(
        () => normalizeBooking({ success: true, data: {} }),
        /Invalid booking structure/
    );
});

test('Reject invalid leg structure', () => {
    const raw = structuredClone(original);
    raw.data.all_legs[0] = {};

    assert.throws(
        () => normalizeBooking(raw),
        /Invalid leg structure/
    );
});

test('Reject missing departure airport', () => {
    const raw = structuredClone(original);
    delete raw.data.all_legs[0].segments[0].origin;

    assert.throws(
        () => normalizeBooking(raw),
        /Invalid origin/
    );
});

test('Reject invalid segment number', () => {
    const raw = structuredClone(original);
    raw.data.all_legs[0].segments[0].segment_number = 0;

    assert.throws(
        () => normalizeBooking(raw),
        /Invalid segment number/
    );
});

test('Reject duplicate segment numbers', () => {
    const raw = structuredClone(original);
    raw.data.all_legs[0].segments[1].segment_number = 1;

    assert.throws(
        () => normalizeBooking(raw),
        /Duplicate segment number/
    );
});

test('Reject invalid departure timestamp', () => {
    const raw = structuredClone(original);
    raw.data.all_legs[0].segments[0].departure_time = 'invalid-date';

    assert.throws(
        () => normalizeBooking(raw),
        /Invalid date: departure_time/
    );
});

test('Reject timestamp without timezone', () => {
    const raw = structuredClone(original);
    raw.data.all_legs[0].segments[0].departure_time =
        '2026-12-06T10:00:00';

    assert.throws(
        () => normalizeBooking(raw),
        /Invalid date: departure_time/
    );
});

test('Reject invalid change flag', () => {
    const raw = structuredClone(original);
    raw.data.all_legs[0].segments[0].is_changed = 'false';

    assert.throws(
        () => normalizeBooking(raw),
        /Invalid field: is_changed/
    );
});

test('Reject empty booking', () => {
    const raw = structuredClone(original);
    raw.data.all_legs = [];

    assert.throws(
        () => normalizeBooking(raw),
        /Booking contains no segments/
    );
});