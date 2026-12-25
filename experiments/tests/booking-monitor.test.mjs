import test from 'node:test';
import assert from 'node:assert/strict';

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { BookingMonitor } from '../../src/services/booking-monitor.ts';
import { JsonBookingRepository } from '../../src/storage/json-booking-repository.ts';
import { loadBooking } from '../aeroflot-booking.mjs';

async function loadFixture(name) {
    return loadBooking(
        fileURLToPath(
            new URL(`../fixtures/${name}`, import.meta.url)
        )
    );
}

async function setup(t) {
    const directory = await mkdtemp(
        join(tmpdir(), 'flight-sentinel-monitor-')
    );

    t.after(() => rm(directory, {
        recursive: true,
        force: true
    }));

    const repository = new JsonBookingRepository(
        join(directory, 'bookings.json')
    );

    const booking = {
        id: 'booking-1',
        provider: 'aeroflot',
        snapshot: await loadFixture('booking-original.json'),
        createdAt: '2026-12-01T00:00:00Z',
        lastCheckedAt: '2026-12-01T00:00:00Z'
    };

    await repository.save(booking);

    return { repository, booking };
}

test('Detect and persist booking changes', async (t) => {
    const { repository, booking } = await setup(t);
    const updated = await loadFixture('booking-updated.json');

    const monitor = new BookingMonitor(
        repository,
        async () => updated
    );

    const result = await monitor.checkBooking(booking.id);
    const saved = await repository.findById(booking.id);

    assert.equal(result.bookingId, booking.id);
    assert.equal(result.changes.length, 10);
    assert.match(result.notification, /Booking changes detected/);

    assert.deepEqual(saved.snapshot, updated);
    assert.equal(saved.lastCheckedAt, result.checkedAt);
    assert.equal(saved.createdAt, booking.createdAt);
});

test('Unchanged booking produces no notification', async (t) => {
    const { repository, booking } = await setup(t);

    const monitor = new BookingMonitor(
        repository,
        async () => booking.snapshot
    );

    const result = await monitor.checkBooking(booking.id);
    const saved = await repository.findById(booking.id);

    assert.deepEqual(result.changes, []);
    assert.equal(result.notification, '');
    assert.equal(saved.lastCheckedAt, result.checkedAt);
    assert.notEqual(saved.lastCheckedAt, booking.lastCheckedAt);
});

test('Do not report the same changes twice', async (t) => {
    const { repository, booking } = await setup(t);
    const updated = await loadFixture('booking-updated.json');

    const monitor = new BookingMonitor(
        repository,
        async () => updated
    );

    const first = await monitor.checkBooking(booking.id);
    const second = await monitor.checkBooking(booking.id);

    assert.equal(first.changes.length, 10);
    assert.equal(second.changes.length, 0);
    assert.equal(second.notification, '');
});

test('Preserve stored booking on provider failure', async (t) => {
    const { repository, booking } = await setup(t);

    const monitor = new BookingMonitor(
        repository,
        async () => {
            throw new Error('Provider unavailable');
        }
    );

    await assert.rejects(
        monitor.checkBooking(booking.id),
        /Provider unavailable/
    );

    assert.deepEqual(
        await repository.findById(booking.id),
        booking
    );
});

test('Preserve stored booking on comparison failure', async (t) => {
    const { repository, booking } = await setup(t);
    const updated = await loadFixture('booking-updated.json');

    updated.segments[0].departureTime = 'invalid-date';

    const monitor = new BookingMonitor(
        repository,
        async () => updated
    );

    await assert.rejects(
        monitor.checkBooking(booking.id),
        /Invalid date/
    );

    assert.deepEqual(
        await repository.findById(booking.id),
        booking
    );
});

test('Reject unknown booking without calling provider', async (t) => {
    const { repository, booking } = await setup(t);

    let providerCalled = false;

    const monitor = new BookingMonitor(
        repository,
        async () => {
            providerCalled = true;
            return booking.snapshot;
        }
    );

    await assert.rejects(
        monitor.checkBooking('unknown'),
        /Booking not found/
    );

    assert.equal(providerCalled, false);
});

test('Check all tracked bookings', async (t) => {
    const { repository, booking } = await setup(t);

    await repository.save({
        ...booking,
        id: 'booking-2'
    });

    const monitor = new BookingMonitor(
        repository,
        async () => booking.snapshot
    );

    const result = await monitor.checkAllBookings();

    assert.equal(result.successful.length, 2);
    assert.deepEqual(result.failed, []);
});

test('Continue batch monitoring after provider failure', async (t) => {
    const { repository, booking } = await setup(t);

    await repository.save({
        ...booking,
        id: 'booking-2'
    });

    const monitor = new BookingMonitor(
        repository,
        async (current) => {
            if (current.id === 'booking-1') {
                throw new Error('Provider unavailable');
            }

            return current.snapshot;
        }
    );

    const result = await monitor.checkAllBookings();

    assert.equal(result.successful.length, 1);
    assert.equal(result.successful[0].bookingId, 'booking-2');

    assert.deepEqual(result.failed, [{
        bookingId: 'booking-1',
        error: 'Provider unavailable'
    }]);

    assert.deepEqual(
        await repository.findById(booking.id),
        booking
    );
});

test('Check empty booking repository', async (t) => {
    const { repository, booking } = await setup(t);

    await repository.remove(booking.id);

    const monitor = new BookingMonitor(
        repository,
        async () => {
            assert.fail('Provider should not be called');
        }
    );

    assert.deepEqual(await monitor.checkAllBookings(), {
        successful: [],
        failed: []
    });
});