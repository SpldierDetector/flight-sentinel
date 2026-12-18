import { test } from 'node:test';
import assert from 'node:assert/strict';

import { loadBooking } from '../aeroflot-booking.mjs';
import { compareBookings } from '../booking-diff.mjs';
import { formatBookingChanges } from '../booking-notification.mjs';

const original = await loadBooking(
    new URL('../fixtures/booking-original.json', import.meta.url)
);

const updated = await loadBooking(
    new URL('../fixtures/booking-updated.json', import.meta.url)
);

test('Detect changes in updated booking', () => {
    const changes = compareBookings(original, updated);

    assert.equal(changes.length, 10);

    assert.deepEqual(changes.map((change) => change.type), [
        'DEPARTURE_TIME_CHANGED',
        'ARRIVAL_TIME_CHANGED',
        'STATUS_CHANGED',
        'STATUS_CODE_CHANGED',
        'FLIGHT_NUMBER_CHANGED',
        'OPERATING_FLIGHT_NUMBER_CHANGED',
        'DEPARTURE_TIME_CHANGED',
        'ARRIVAL_TIME_CHANGED',
        'STATUS_CHANGED',
        'STATUS_CODE_CHANGED'
    ]);
});

test('Identical bookings produce no changes', () => {
    const current = structuredClone(original);

    assert.deepEqual(compareBookings(original, current), []);
});

test('Equivalent timestamps produce no changes', () => {
    const current = structuredClone(original);

    current.segments[0].departureTime =
        '2026-12-06T00:00:00Z';

    assert.deepEqual(compareBookings(original, current), []);
});

test('Ignore external change flag', () => {
    const current = structuredClone(original);

    current.segments[0].isChanged = true;

    assert.deepEqual(compareBookings(original, current), []);
});

test('Detect added segment', () => {
    const current = structuredClone(original);

    const addedSegment = {
        ...current.segments[1],
        segmentNumber: 3
    };

    current.segments.push(addedSegment);
    current.segmentCount = current.segments.length;

    const changes = compareBookings(original, current);

    assert.deepEqual(changes, [{
        type: 'SEGMENT_ADDED',
        segmentNumber: 3,
        before: null,
        after: addedSegment
    }]);
});

test('Detect removed segment', () => {
    const current = structuredClone(original);

    current.segments.pop();
    current.segmentCount = current.segments.length;

    const changes = compareBookings(original, current);

    assert.deepEqual(changes, [{
        type: 'SEGMENT_REMOVED',
        segmentNumber: 2,
        before: original.segments[1],
        after: null
    }]);
});

test('Reordered segments produce no changes', () => {
    const current = structuredClone(original);

    current.segments.reverse();

    assert.deepEqual(compareBookings(original, current), []);
});

test('Reject duplicate segment numbers', () => {
    const current = structuredClone(original);

    current.segments[1].segmentNumber = 1;

    assert.throws(
        () => compareBookings(original, current),
        /Duplicate segment number/
    );
});

test('Reject invalid departure time', () => {
    const current = structuredClone(original);

    current.segments[0].departureTime = 'invalid-date';

    assert.throws(
        () => compareBookings(original, current),
        /Invalid date/
    );
});

test('Generate booking change notification', () => {
    const changes = compareBookings(original, updated);
    const notification = formatBookingChanges(changes, updated);

    assert.match(notification, /Booking changes detected/);
    assert.match(notification, /SU 1711/);
    assert.match(notification, /SU 2132/);
    assert.match(notification, /Flight number: 2130 → 2132/);
});

test('No changes produce an empty notification', () => {
    const changes = compareBookings(original, original);

    assert.equal(formatBookingChanges(changes, original), '');
});

test('Generate added segment notification', () => {
    const current = structuredClone(original);

    const addedSegment = {
        ...current.segments[1],
        segmentNumber: 3
    };

    current.segments.push(addedSegment);
    current.segmentCount = current.segments.length;

    const changes = compareBookings(original, current);
    const notification = formatBookingChanges(changes, current);

    assert.match(notification, /Segment added: SU 2130/);
});

test('Generate removed segment notification', () => {
    const current = structuredClone(original);

    current.segments.pop();
    current.segmentCount = current.segments.length;

    const changes = compareBookings(original, current);
    const notification = formatBookingChanges(changes, current);

    assert.match(notification, /Segment removed: SU 2130/);
});