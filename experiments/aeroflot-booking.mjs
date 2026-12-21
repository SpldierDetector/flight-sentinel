import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

import { normalizeBooking } from '../src/providers/aeroflot/booking.ts';

export { normalizeBooking };

const FIXTURE_PATH = new URL(
    './fixtures/booking-original.json',
    import.meta.url
);

export async function loadBooking(filePath) {
    const content = await readFile(filePath, 'utf8');
    const rawBooking = JSON.parse(content);

    return normalizeBooking(rawBooking);
}

async function main() {
    const booking = await loadBooking(FIXTURE_PATH);

    console.log(JSON.stringify(booking, null, 2));
}

const isMainModule =
    process.argv[1] &&
    import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
    main().catch((error) => {
        console.error('Booking processing failed:', error.message);
        process.exitCode = 1;
    });
}