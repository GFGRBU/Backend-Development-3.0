const createApp = require('./app');

let server;
let origin;

beforeAll(async () => {
  const codes = ['first', 'first', 'next'];
  const app = createApp('http://short.example', () => codes.shift());
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  origin = `http://127.0.0.1:${server.address().port}`;
});

afterAll(() => new Promise((resolve) => server.close(resolve)));

function post(body) {
  return fetch(`${origin}/api/urls`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
}

test('two links survive a code collision and preserve the query and fragment', async () => {
  const destinations = [
    'https://docs.example/learn?q=a%20b&lang=fr#topic',
    'http://other.example/path',
  ];
  const responses = [];
  for (const url of destinations) {
    const response = await post(JSON.stringify({ url }));
    expect(response.status).toBe(201);
    const { shortUrl } = await response.json();
    expect(response.headers.get('location')).toBe(shortUrl);
    responses.push(shortUrl);
  }
  expect(responses).toEqual([
    'http://short.example/first',
    'http://short.example/next',
  ]);
  for (const [index, link] of responses.entries()) {
    const response = await fetch(origin + new URL(link).pathname, {
      redirect: 'manual',
    });
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(destinations[index]);
  }
});

test.each([
  undefined,
  123,
  [],
  '',
  '/path',
  'https://',
  'ftp://files.example',
  'https://user@host.example/',
  'https://bad host.example',
  'https://docs.example/\u0000',
])('rejects invalid destination %j', async (url) => {
  const response = await post(JSON.stringify({ url }));
  expect(response.status).toBe(400);
  expect(await response.json()).toHaveProperty('error');
});

test('returns JSON for malformed and oversized bodies', async () => {
  const invalid = await post('{');
  expect(invalid.status).toBe(400);
  expect(await invalid.json()).toHaveProperty('error');
  const large = await post(
    JSON.stringify({ url: 'https://example.org/' + 'x'.repeat(8192) }),
  );
  expect(large.status).toBe(413);
  expect(await large.json()).toHaveProperty('error');
});

test('unknown codes return 404', async () => {
  const response = await fetch(`${origin}/unknown`, { redirect: 'manual' });
  expect(response.status).toBe(404);
  expect(response.headers.has('location')).toBe(false);
});
