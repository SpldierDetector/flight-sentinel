import { setTimeout as delay } from 'node:timers/promises';

import type {
  BookingMonitor,
  BatchCheckResult
} from './booking-monitor.ts';

export interface MonitoringLoopOptions {
  intervalMs: number;
  signal: AbortSignal;
  onResult: (result: BatchCheckResult) => void | Promise<void>;
  onError: (error: unknown) => void | Promise<void>;
}

export async function runMonitoringLoop (
  monitor: Pick<BookingMonitor, 'checkAllBookings'>,
  options: MonitoringLoopOptions
): Promise<void> {
  const {
    intervalMs,
    signal,
    onResult,
    onError
  } = options;

  if (
    !Number.isInteger(intervalMs) ||
    intervalMs < 1 ||
    intervalMs > 2147483647
  ) {
    throw new Error('Invalid monitoring interval');
  }

  while (!signal.aborted) {
    try {
      const result = await monitor.checkAllBookings();

      await onResult(result);
    } catch(error) {
      await onError(error);
    }

    if (signal.aborted) {
      break;
    }

    try {
      await delay(intervalMs, undefined, { signal });
    } catch (error) {
      if (
        signal.aborted &&
        error instanceof Error &&
        error.name === 'AbortError'
      ) {
        break;
      }

      throw error;
    }
  }
}