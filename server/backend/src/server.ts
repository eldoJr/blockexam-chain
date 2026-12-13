import { createApp, createServices } from './app.ts';
import { loadConfig } from './config.ts';

const cfg = loadConfig();
const s = await createServices(cfg);
const app = createApp(s);

const server = app.listen(cfg.port, () => {
  const chain = s.chain.info();
  s.log.info(
    { port: cfg.port, env: cfg.env, chain: `${chain.mode} (${chain.network})`, ai: `${s.ai.name} ${s.ai.model}`, demoMode: cfg.demoMode, db: cfg.databasePath },
    `BlockExam API listening on http://localhost:${cfg.port}/api`
  );
  s.scheduler.start();
});

// Graceful shutdown: stop jobs, finish in-flight sealing, close HTTP and the database.
let closing = false;
async function shutdown(signal: string) {
  if (closing) return;
  closing = true;
  s.log.info({ signal }, 'shutting down');
  s.scheduler.stop();
  server.close();
  await Promise.allSettled([...s.papers.pending]);
  s.db.close();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
