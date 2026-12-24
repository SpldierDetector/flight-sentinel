import type {
  BookingSnapshot,
  BookingChange
} from '../domain/booking.ts';

import type { TrackedBooking } from '../domain/tracked-booking.ts';
import type { BookingRepository } from '../storage/booking-repository.ts';

import { compareBookings } from '../domain/booking-diff.ts';
import { formatBookingChanges } from '../domain/booking-notification.ts';

export type BookingSnapshotLoader = (
  booking: TrackedBooking
) => Promise<BookingSnapshot>;

export interface BookingCheckResult {
  bookingId: string;
  checkedAt: string;
  changes: BookingChange[];
  notification: string;
}

export class BookingMonitor {
  private readonly repository: BookingRepository;
  private readonly loadSnapshot: BookingSnapshotLoader;

  constructor(
    repository: BookingRepository,
    loadSnapshot: BookingSnapshotLoader
  ) {
    this.repository = repository;
    this.loadSnapshot = loadSnapshot;
  }

  async checkBooking(id: string): Promise<BookingCheckResult> {
    const booking = await this.repository.findById(id);

    if (!booking) {
      throw new Error(`Booking not found: ${id}`);
    }

    const currentSnapshot = await this.loadSnapshot(booking);

    const changes = compareBookings(
      booking.snapshot,
      currentSnapshot
    );

    const notification = formatBookingChanges(
      changes,
      currentSnapshot
    );

    const checkedAt = new Date().toISOString();

    await this.repository.save({
      ...booking,
      snapshot: currentSnapshot,
      lastCheckedAt: checkedAt
    });

    return {
      bookingId: id,
      checkedAt,
      changes,
      notification
    };
  }
}