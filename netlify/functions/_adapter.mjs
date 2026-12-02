/**
 * Puente ligero Web Request (Netlify Functions v2) -> (req, res) estilo Vercel
 * Reutiliza sin modificar el comportamiento en Vercel de api/challenges.js y api/categories.js
 */
export async function runVercelHandler(handler, request) {
  const url = new URL(request.url);
  const query = {};
  for (const [k, v] of url.searchParams.entries()) {
    query[k] = v;
  }

  const headers = {};
  request.headers.forEach((val, key) => {
    headers[key.toLowerCase()] = val;
  });

  let body = undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const rawText = await request.text();
    if (rawText) {
      try {
        body = JSON.parse(rawText);
      } catch (e) {
        body = rawText;
      }
    }
  }

  const req = {
    method: request.method,
    url: url.pathname + url.search,
    headers,
    query,
    body
  };

  let statusCode = 200;
  const outHeaders = new Headers();
  let responseBody = '';
  let ended = false;

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    setHeader(name, value) {
      if (Array.isArray(value)) {
        outHeaders.delete(name);
        value.forEach(v => outHeaders.append(name, String(v)));
      } else if (value !== undefined && value !== null) {
        outHeaders.set(name, String(value));
      }
      return this;
    },
    getHeader(name) {
      return outHeaders.get(name);
    },
    json(obj) {
      if (!outHeaders.has('Content-Type')) {
        outHeaders.set('Content-Type', 'application/json; charset=utf-8');
      }
      responseBody = JSON.stringify(obj);
      ended = true;
      return this;
    },
    send(payload) {
      if (typeof payload === 'object' && payload !== null && !Buffer.isBuffer(payload)) {
        return this.json(payload);
      }
      responseBody = payload == null ? '' : String(payload);
      ended = true;
      return this;
    },
    end(payload) {
      if (payload !== undefined && !ended) {
        responseBody = typeof payload === 'string' ? payload : String(payload);
      }
      ended = true;
      return this;
    }
  };

  await handler(req, res);

  return new Response(responseBody, {
    status: statusCode,
    headers: outHeaders
  });
}
