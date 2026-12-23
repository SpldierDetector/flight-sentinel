import { mkdir, readFile, writeFile, rename, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

import type { TrackedBooking } from '../domain/tracked-booking.ts';
import type { BookingRepository } from './booking-repository.ts';

interface StorageData {
  version: 1;
  bookings: TrackedBooking[];
}

export class JsonBookingRepository implements BookingRepository {
  private readonly filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  private async read(): Promise<StorageData> {
    let content: string;

    try {
      content = await readFile(this.filePath, 'utf8');
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        return {
          version: 1,
          bookings: []
        };
      }

      throw error;
    }

    const data = JSON.parse(content);

    if (
      !data ||
      data.version !== 1 ||
      !Array.isArray(data.bookings)
    ) {
      throw new Error('Invalid booking storage format');
    }

    return data;
  }

  private async write(data: StorageData): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });

    const tempPath = `${this.filePath}.${randomUUID()}.tmp`;

    try {
      await writeFile(
        tempPath,
        JSON.stringify(data, null, 2),
        { encoding: 'utf8', flag: 'wx', mode: 0o600 }
      );

      await rename(tempPath, this.filePath);
    } catch (error) {
      await rm(tempPath, { force: true }).catch(() => {});
      throw error;
    }
  }

  async findAll(): Promise<TrackedBooking[]> {
    const data = await this.read();

    return data.bookings;
  }

  async findById(id: string): Promise<TrackedBooking | null> {
    const bookings = await this.findAll();

    return bookings.find(booking => booking.id === id) ?? null;
  }

  async save(booking: TrackedBooking): Promise<void> {
    const data = await this.read();

    const index = data.bookings.findIndex(
      existing => existing.id === booking.id
    );

    if (index === -1) {
      data.bookings.push(booking);
    } else {
      data.bookings[index] = booking;
    }

    await this.write(data);
  }

  async remove(id: string): Promise<boolean> {
    const data = await this.read();

    const index = data.bookings.findIndex(
      booking => booking.id === id
    );

    if (index === -1) {
      return false;
    }

    data.bookings.splice(index, 1);

    await this.write(data);

    return true;
  }
}