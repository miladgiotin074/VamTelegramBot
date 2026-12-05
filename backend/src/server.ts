import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './config/env.js';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../.env') });
dotenv.config({ path: path.resolve(here, '../../.env') });
import { registerBot } from './bot/telegram.js';
import { prisma } from './database/prisma.js';
import { createApp } from './app.js';
import { redact } from './utils/redact.js';

const env = loadEnv();
const app = createApp(env, prisma);
const host = process.env.HOST?.trim() || (env.nodeEnv === 'production' ? '127.0.0.1' : '0.0.0.0');

const server = app.listen(env.port, host, () => {
  console.info(JSON.stringify(redact({ level: 'info', message: 'api listening', host, port: env.port, nodeEnv: env.nodeEnv })));
  void registerBot(env).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'bot registration failed';
    console.error(JSON.stringify(redact({ level: 'error', message })));
  });
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
}

process.on('SIGINT', () => {
  void shutdown();
});
process.on('SIGTERM', () => {
  void shutdown();
});
