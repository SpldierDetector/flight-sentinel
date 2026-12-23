import type { BookingSnapshot } from './booking.ts';

export interface TrackedBooking {
  id: string;
  provider: 'aeroflot';
  snapshot: BookingSnapshot;
  createdAt: string;
  lastCheckedAt: string;
}