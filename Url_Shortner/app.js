const { randomBytes } = require('node:crypto');
const express = require('express');

function parseDestination(value) {
  if (
    typeof value !== 'string' ||
    !/^https?:\/\/[^/\s]/i.test(value) ||
    /[\s\p{Cc}\\]/u.test(value)
  ) {
    return null;
  }
  try {
    const url = new URL(value);
    return url.username || url.password ? null : url.href;
  } catch {
    return null;
  }
}

function createApp(
  baseUrl,
  generateCode = () => randomBytes(6).toString('base64url'),
) {
  const app = express();
  const links = new Map();

  app.post('/api/urls', express.json({ limit: '8kb' }), (req, res) => {
    const destination = parseDestination(req.body?.url);
    if (!destination) {
      return res.status(400).json({
        error: 'Provide an absolute HTTP or HTTPS URL without credentials.',
      });
    }

    let code = generateCode();
    while (links.has(code)) {
      code = generateCode();
    }
    links.set(code, destination);
    const shortUrl = new URL(code, baseUrl).href;
    return res.status(201).location(shortUrl).json({ shortUrl });
  });

  app.get('/:code', (req, res) => {
    const destination = links.get(req.params.code);
    if (!destination) {
      return res.status(404).json({ error: 'Unknown short link.' });
    }
    return res.redirect(302, destination);
  });

  // Express identifies error handlers by their four arguments.
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status >= 400 && err.status < 500 ? err.status : 500;
    return res.status(status).json({
      error: status === 500 ? 'Internal server error.' : 'Invalid request.',
    });
  });

  return app;
}

module.exports = createApp;
