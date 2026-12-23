import type { TrackedBooking } from '../domain/tracked-booking.ts';

export interface BookingRepository {
  findAll(): Promise<TrackedBooking[]>;
  findById(id: string): Promise<TrackedBooking | null>;
  save(booking: TrackedBooking): Promise<void>;
  remove(id: string): Promise<boolean>;
}