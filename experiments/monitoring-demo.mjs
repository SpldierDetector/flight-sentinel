import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadBooking } from './aeroflot-booking.mjs';
import { JsonBookingRepository } from '../src/storage/json-booking-repository.ts';
import { BookingMonitor } from '../src/services/booking-monitor.ts';
import { runMonitoringLoop } from '../src/services/monitoring-loop.ts';

async function main() {
  const directory = await mkdtemp(
    join(tmpdir(), 'flight-sentinel-demo-')
  );

  try {
    const repository = new JsonBookingRepository(
      join(directory, 'bookings.json')
    );

    const originalPath = new URL(
      './fixtures/booking-original.json',
      import.meta.url
    );

    const updatedPath = new URL(
      './fixtures/booking-updated.json',
      import.meta.url
    );

    const original = await loadBooking(originalPath);
    const now = new Date().toISOString();

    await repository.save({
      id: 'demo-booking',
      provider: 'aeroflot',
      snapshot: original,
      createdAt: now,
      lastCheckedAt: now
    });

    const controller = new AbortController();
    let cycle = 0;

    const monitor = new BookingMonitor(
      repository,
      async () => loadBooking(
        cycle === 0 ? originalPath : updatedPath
      )
    );

    console.log('=== Flight Sentinel Demo ===');
    console.log('Monitor started');

    await runMonitoringLoop(monitor, {
      intervalMs: 1000,
      signal: controller.signal,

      onResult(result) {
        cycle++;

        console.log(`\n--- Monitoring cycle ${cycle} ---`);

        for (const check of result.successful) {
          console.log(`Booking: ${check.bookingId}`);
          console.log(`Changes: ${check.changes.length}`);

          console.log(
            check.notification || 'No changes detected'
          );
        }

        for (const failure of result.failed) {
          console.error(
            `Booking ${failure.bookingId}: ${failure.error}`
          );
        }

        if (result.failed.length > 0) {
          throw new Error('Demo booking check failed');
        }

        if (cycle >= 3) {
          controller.abort();
        }
      },

      onError(error) {
        throw error;
      }
    });

    console.log('\nMonitoring finished');

  } finally {
    await rm(directory, {
      recursive: true,
      force: true
    });
  }
}

main().catch(error => {
  console.error('Demo failed:', error);
  process.exitCode = 1;
});