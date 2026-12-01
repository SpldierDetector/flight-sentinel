const BASE_URL = 'https://flights.aeroflot.ru';

const url = new URL(
  '/api/flights/v1.1/ru/board',
  BASE_URL
);

url.search = new URLSearchParams({
  dateFrom: '2026-12-06T00:00:00',
  dateTo: '2026-12-07T00:00:00',
  departure: 'KHV',
  arrival: 'MOW',
}).toString();

try {
  const response = await fetch(url);
  const contentType = response.headers.get('content-type');

  console.log('URL:', url.toString());
  console.log('Status:', response.status);
  console.log('Content-Type:', contentType);

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  if (!contentType?.includes('application/json')) {
    const body = await response.text();

    console.error('Expected JSON, received another format.');
    console.error(body.slice(0, 1000));
  } else {
    const data = await response.json();

    console.log(JSON.stringify(data, null, 2));
  }
} catch (error) {
  console.error('Request failed:', error.message);
}