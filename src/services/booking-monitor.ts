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

export interface BookingCheckFailure {
    bookingId: string;
    error: string;
}

export interface BatchCheckResult {
    successful: BookingCheckResult[];
    failed: BookingCheckFailure[];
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

  async checkAllBookings(): Promise<BatchCheckResult> {
    const bookings = await this.repository.findAll();

    const successful: BookingCheckResult[] = [];
    const failed: BookingCheckFailure[] = [];

    for (const booking of bookings) {
        try {
            const result = await this.checkBooking(booking.id);

            successful.push(result);
        } catch (error) {
            failed.push({
                bookingId: booking.id,
                error: error instanceof Error
                    ? error.message
                    : String(error)
            });
        }
    }

    return { successful, failed };
  }
}