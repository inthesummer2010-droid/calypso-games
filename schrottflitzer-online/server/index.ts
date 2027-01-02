import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { CONFIG } from '../src/shared/config.ts';
import { startServer } from './roomServer.ts';
import type { RunningServer, StartServerOptions } from './roomServer.ts';

export { startServer };
export type { RunningServer, StartServerOptions };

const isMain = Boolean(
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
);

if (isMain) {
  const port = Number(process.env.PORT ?? CONFIG.network.port);
  const host = process.env.HOST ?? '0.0.0.0';
  const allowedOrigins = process.env.ALLOWED_ORIGINS;

  startServer({ port, host, allowedOrigins })
    .then(server => {
      console.log(`Schrottflitzer-Online-Server läuft auf ws://${server.host}:${server.port}`);
      const shutdown = () => {
        void server.close().finally(() => {
          process.exit(0);
        });
      };
      process.once('SIGINT', shutdown);
      process.once('SIGTERM', shutdown);
    })
    .catch((error: unknown) => {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('Server konnte nicht gestartet werden:', msg);
      process.exitCode = 1;
    });
}
