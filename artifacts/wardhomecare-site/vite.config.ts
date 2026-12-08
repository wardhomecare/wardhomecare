import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { answerOfficeQuestion } from '../../api/office-answer';
import { deliverOfficeNote } from '../../api/office-note';

import runtimeErrorOverlay from '@replit/vite-plugin-runtime-error-modal';

const rawPort = process.env.PORT ?? '5173';

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const basePath = process.env.BASE_PATH ?? '/';
process.env.WHC_FONT_DIR = path.resolve(import.meta.dirname, '../../api/fonts');

function readJson(req: IncomingMessage) {
  return new Promise<unknown>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > 200_000) {
        reject(new Error('too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function officeGuideDev(): Plugin {
  return {
    name: 'office-guide-dev',
    configureServer(server) {
      server.middlewares.use('/api/office-guide', async (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }
        const response = res as ServerResponse;
        const env = loadEnv(server.config.mode, server.config.envDir, '');
        try {
          const result = await answerOfficeQuestion(await readJson(req), {
            apiKey: env.GEMINI_API_KEY,
            model: env.GEMINI_MODEL,
          });
          response.statusCode = result.status;
          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify(result.body));
        } catch (error) {
          console.error(error);
          response.statusCode = 502;
          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify({ error: 'The office guide could not answer just now.' }));
        }
      });
    },
  };
}

function officeMailDev(): Plugin {
  return {
    name: 'office-mail-dev',
    configureServer(server) {
      server.middlewares.use('/api/office-mail', async (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }
        const response = res as ServerResponse;
        const env = loadEnv(server.config.mode, server.config.envDir, '');
        try {
          const result = await deliverOfficeNote(await readJson(req), {
            apiKey: env.RESEND_API_KEY,
            from: env.RESEND_FROM,
            to: env.RESEND_TO,
          });
          response.statusCode = result.status;
          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify(result.body));
        } catch (error) {
          console.error(error);
          response.statusCode = 502;
          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify({ error: 'The message could not be sent.' }));
        }
      });
    },
  };
}

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    tailwindcss(),
    officeMailDev(),
    officeGuideDev(),
    runtimeErrorOverlay(),
    ...(process.env.NODE_ENV !== 'production' &&
    process.env.REPL_ID !== undefined
      ? [
          await import('@replit/vite-plugin-cartographer').then((m) =>
            m.cartographer({
              root: path.resolve(import.meta.dirname, '..'),
            }),
          ),
          await import('@replit/vite-plugin-dev-banner').then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
    dedupe: ['react', 'react-dom'],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/public'),
    emptyOutDir: true,
  },
  server: {
    port,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: true,
    fs: {
      strict: true,
    },
  },
  preview: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
