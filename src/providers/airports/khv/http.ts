const BOARD_URL = 'https://khv.aero/online/';

export async function loadKhvBoardHtml(
  fetcher: typeof fetch = fetch
): Promise<string> {
  const response = await fetcher(BOARD_URL, {
    method: 'GET',
    headers: {
      Accept: 'text/html'
    },
    redirect: 'error',
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    throw new Error(`KHV board HTTP error: ${response.status}`);
  }

  const contentType = response.headers.get('content-type');

  if (!contentType?.includes('text/html')) {
    throw new Error('Invalid KHV board content type');
  }

  return response.text();
}