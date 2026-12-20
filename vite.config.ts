import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

declare const process: { env: Record<string, string | undefined> };

const SERVER_ONLY_ENV_KEYS = [
  'SUPABASE_URL',
  'SUPABASE_SECRET_KEY',
  'FEEDBACK_RATE_LIMIT_SALT',
  'GAME_VERSION',
] as const;

function localFeedbackApiPlugin(mode: string): Plugin {
  return {
    name: 'iar-local-feedback-api',
    configureServer(server) {
      if (!process.env.VERCEL_ENV) {
        process.env.VERCEL_ENV = 'development';
      }

      server.middlewares.use('/api/feedback', async (rawReq, rawRes, next) => {
        const req = rawReq as { url?: string };
        const res = rawRes as {
          statusCode: number;
          setHeader(name: string, value: string): void;
          end(chunk?: string): void;
        };
        if (req.url && req.url !== '/' && !req.url.startsWith('?')) {
          next();
          return;
        }
        try {
          // Delete cached server keys from process.env before loadEnv so edits to
          // `.env.local` always take effect immediately (Vite's loadEnv prioritizes process.env).
          for (const key of SERVER_ONLY_ENV_KEYS) {
            delete process.env[key];
          }
          const env = loadEnv(mode, '.', '');
          for (const key of SERVER_ONLY_ENV_KEYS) {
            if (env[key] !== undefined) {
              process.env[key] = env[key];
            }
          }
          const mod = await server.ssrLoadModule('/api/feedback.ts');
          await mod.default(rawReq, rawRes);
        } catch {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: false, error: 'Local feedback API error.' }));
        }
      });
    },
  };
}

export default defineConfig(({ command, mode }) => {
  if (command === 'serve') {
    if (process.env.VITE_SUPABASE_URL?.includes('your-project-ref.supabase.co')) {
      delete process.env.VITE_SUPABASE_URL;
    }
    if (process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.includes('replace_with_your')) {
      delete process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    }
    for (const key of SERVER_ONLY_ENV_KEYS) {
      delete process.env[key];
    }
  }
  return {
    plugins: [react(), localFeedbackApiPlugin(mode)],
  };
});
