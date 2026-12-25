import http from 'node:http';
import { handleProxyRequest } from './handler.mjs';

const PORT = Number(process.env.PORT || 8787);

const env = {
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  APP_CLIENT_TOKEN: process.env.APP_CLIENT_TOKEN || '',
  ALLOWED_ORIGIN: process.env.ALLOWED_ORIGIN || '*',
};

const server = http.createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    const rawBody = Buffer.concat(chunks);
    const fullUrl = `http://${req.headers.host || `127.0.0.1:${PORT}`}${req.url || '/'}`;

    const webRequest = new Request(fullUrl, {
      method: req.method || 'GET',
      headers: req.headers,
      body: req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS' ? undefined : rawBody,
    });

    const webResponse = await handleProxyRequest(webRequest, env);
    res.writeHead(webResponse.status, Object.fromEntries(webResponse.headers.entries()));
    const buf = Buffer.from(await webResponse.arrayBuffer());
    res.end(buf);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Server error' }));
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Smart Merchant Gemini Proxy listening on http://127.0.0.1:${PORT} (configured=${Boolean(env.GEMINI_API_KEY)})`);
});
