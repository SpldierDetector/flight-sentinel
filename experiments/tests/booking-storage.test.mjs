import test from 'node:test';
import assert from 'node:assert/strict';

import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { JsonBookingRepository } from '../../src/storage/json-booking-repository.ts';
import { loadBooking } from '../aeroflot-booking.mjs';

async function setup(t) {
    const directory = await mkdtemp(
        join(tmpdir(), 'flight-sentinel-')
    );

    t.after(() => rm(directory, {
        recursive: true,
        force: true
    }));

    const filePath = join(directory, 'bookings.json');
    const repository = new JsonBookingRepository(filePath);

    return { filePath, repository };
}

async function createBooking(id = 'booking-1') {
    const snapshot = await loadBooking(
        fileURLToPath(
            new URL('../fixtures/booking-original.json', import.meta.url)
        )
    );

    return {
        id,
        provider: 'aeroflot',
        snapshot,
        createdAt: '2026-12-01T00:00:00Z',
        lastCheckedAt: '2026-12-01T00:00:00Z'
    };
}

test('Missing storage file represents empty storage', async (t) => {
    const { repository } = await setup(t);

    assert.deepEqual(await repository.findAll(), []);
    assert.equal(await repository.findById('unknown'), null);
    assert.equal(await repository.remove('unknown'), false);
});

test('Save and reload booking from disk', async (t) => {
    const { repository, filePath } = await setup(t);
    const booking = await createBooking();

    await repository.save(booking);

    const reopened = new JsonBookingRepository(filePath);

    assert.deepEqual(await reopened.findById(booking.id), booking);
});

test('Update existing booking without duplication', async (t) => {
    const { repository } = await setup(t);
    const booking = await createBooking();

    await repository.save(booking);

    booking.lastCheckedAt = '2026-12-02T00:00:00Z';

    await repository.save(booking);

    assert.deepEqual(await repository.findAll(), [booking]);
});

test('Store multiple bookings', async (t) => {
    const { repository } = await setup(t);

    const first = await createBooking('booking-1');
    const second = await createBooking('booking-2');

    await repository.save(first);
    await repository.save(second);

    assert.deepEqual(await repository.findAll(), [first, second]);
});

test('Remove existing booking', async (t) => {
    const { repository } = await setup(t);
    const booking = await createBooking();

    await repository.save(booking);

    assert.equal(await repository.remove(booking.id), true);
    assert.equal(await repository.findById(booking.id), null);
    assert.deepEqual(await repository.findAll(), []);
});

test('Reject corrupted JSON without overwriting it', async (t) => {
    const { repository, filePath } = await setup(t);

    await writeFile(filePath, '{', 'utf8');

    const booking = await createBooking();

    await assert.rejects(repository.findAll(), SyntaxError);
    await assert.rejects(repository.save(booking), SyntaxError);

    assert.equal(await readFile(filePath, 'utf8'), '{');
});

test('Reject unsupported storage version', async (t) => {
    const { repository, filePath } = await setup(t);

    await writeFile(
        filePath,
        JSON.stringify({ version: 999, bookings: [] }),
        'utf8'
    );

    await assert.rejects(
        repository.findAll(),
        /Invalid booking storage format/
    );
});