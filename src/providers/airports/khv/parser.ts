import { load } from 'cheerio';

export interface KhvBoardEntry {
  direction: 'departure' | 'arrival';
  airline: string;
  flightNumber: string;
  aircraftType: string | null;
  route: string[];
  date: string;
  scheduledTime: string;
  actualTime: string | null;
  status: string;
}

export function parseKhvBoard(html: string): KhvBoardEntry[] {
  const $ = load(html);
  const flights: KhvBoardEntry[] = [];

  if (!$('div#departure').length ||
      !$('div#arrival').length) {
    throw new Error('Invalid KHV board structure');
  }

  for (const direction of ['departure', 'arrival'] as const) {
    $(`div#${direction} .content__items`).each((_, element) => {
      const row = $(element);

      const required = (name: string): string => {
        const value = row.attr(name)?.trim();

        if (!value) {
          throw new Error(`Missing flight attribute: ${name}`);
        }

        return value;
      };

      const optional = (name: string): string | null => {
        const value = row.attr(name)?.trim();

        return !value || value === 'null' ? null : value;
      };

      const route: unknown = JSON.parse(
        required('data-directions')
      );

      if (!Array.isArray(route) ||
          route.length < 2 ||
          !route.every(value => typeof value === 'string')) {
        throw new Error('Invalid KHV flight route');
      }

      flights.push({
        direction,
        airline: required('data-airline'),
        flightNumber: required('data-flight'),
        aircraftType: optional('data-ship'),
        route,
        date: required('data-time'),
        scheduledTime: required('data-times'),
        actualTime: optional('data-actual'),
        status: row.find('.item__status').text().trim()
      });
    });
  }

  return flights;
}