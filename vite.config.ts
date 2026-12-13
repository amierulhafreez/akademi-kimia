import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

interface VercelLikeResponse extends ServerResponse {
  status: (code: number) => VercelLikeResponse;
  json: (payload: unknown) => void;
}

interface VercelLikeRequest extends IncomingMessage {
  query: Record<string, string>;
  body: unknown;
}

function readJsonBody(req: IncomingMessage, maxBytes = 10 * 1024 * 1024): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8');
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });

    req.on('error', reject);
  });
}

function decorateResponse(res: ServerResponse): VercelLikeResponse {
  const enhanced = res as VercelLikeResponse;
  enhanced.status = (code: number) => {
    res.statusCode = code;
    return enhanced;
  };
  enhanced.json = (payload: unknown) => {
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(payload));
  };
  return enhanced;
}

function akademiApiPlugin(): Plugin {
  return {
    name: 'akademi-kimia-api-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url || '';
        const [pathname, search = ''] = url.split('?');

        if (pathname !== '/api/sheets' && pathname !== '/api/upload-receipt') {
          next();
          return;
        }

        try {
          const searchParams = new URLSearchParams(search);
          const query: Record<string, string> = {};
          searchParams.forEach((value, key) => {
            query[key] = value;
          });

          const body =
            req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH'
              ? await readJsonBody(req)
              : {};

          const vReq = req as VercelLikeRequest;
          vReq.query = query;
          vReq.body = body;

          const vRes = decorateResponse(res);

          const handlerFile =
            pathname === '/api/sheets' ? 'api/sheets.js' : 'api/upload-receipt.js';
          const handlerUrl = pathToFileURL(path.resolve(process.cwd(), handlerFile)).href;
          const mod = await import(`${handlerUrl}?t=${Date.now()}`);
          await mod.default(vReq, vRes);
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Ralat pelayan dalaman.';
          if (!res.headersSent) {
            res.statusCode = message === 'PAYLOAD_TOO_LARGE' ? 413 : 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                error:
                  message === 'PAYLOAD_TOO_LARGE'
                    ? 'Saiz fail terlalu besar (maksimum 10MB).'
                    : message,
              }),
            );
          }
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), akademiApiPlugin()],
  server: {
    port: 5173,
  },
});
