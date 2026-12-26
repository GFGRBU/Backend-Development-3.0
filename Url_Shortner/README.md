# Simple URL Shortener

This local Express API turns an HTTP or HTTPS destination into a short link.
It keeps links in memory, so restarting the server clears them. The server
listens only on the loopback interface and never fetches the destination.

## Run locally

Use Node.js 22.13 or newer and npm. From the repository root, run

```sh
cd Url_Shortner
npm ci
npm start
```

The server uses port 3000 by default. Set `PORT` to use another port.
No database or API key is required.

## Create and follow a short link

In a second terminal, send a JSON object to `POST /api/urls`.

```sh
curl -i http://127.0.0.1:3000/api/urls \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://docs.example/tutorials/getting-started?lang=en#setup"}'
```

A successful request returns `201 Created` with the short URL in the
`Location` header and a JSON response like this one.

```json
{"shortUrl":"http://127.0.0.1:3000/3jt09_ng"}
```

Use the returned URL in place of the example below. Each link gets a random code.

```sh
curl -i http://127.0.0.1:3000/3jt09_ng
```

The response is a `302 Found` redirect. Check the `Location` header to see
the destination, including its query and fragment. A browser follows this redirect
automatically.

| Status | Reason |
| --- | --- |
| 400 | Malformed JSON, missing URL, or a destination other than an absolute HTTP(S) URL without credentials |
| 404 | Unknown short code |
| 413 | JSON body exceeds 8 KiB |

## Development

- `npm run dev` restarts the server when the code changes.
- `npm test` exercises both endpoints on a temporary local port.
- `npm run lint` checks the JavaScript with ESLint.
- `npm run format` formats JavaScript files with Prettier.
