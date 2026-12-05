import type { AppEnv } from '../config/env.js';
import { START_BUTTON, START_TEXT, isStartCommand, startKeyboard } from './messages.js';

interface TelegramMessage {
  text?: string;
  chat?: { id?: number; type?: string };
}

export interface TelegramUpdate {
  message?: TelegramMessage;
}

export async function telegramMethod(token: string, method: string, body: unknown): Promise<void> {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({})) as { ok?: boolean };
  if (!response.ok || payload.ok !== true) {
    throw new Error(`Telegram ${method} was rejected`);
  }
}

export async function sendStartMessage(env: AppEnv, chatId: number): Promise<void> {
  await telegramMethod(env.botToken, 'sendMessage', {
    chat_id: chatId,
    text: START_TEXT,
    reply_markup: startKeyboard(env.webAppUrl),
  });
}

export function shouldAnswer(update: TelegramUpdate): number | null {
  const text = update.message?.text ?? '';
  const chatId = update.message?.chat?.id;
  if (!isStartCommand(text) || typeof chatId !== 'number') return null;
  return chatId;
}

export async function registerBot(env: AppEnv): Promise<void> {
  if (env.nodeEnv !== 'production' || !env.botToken || !env.webhookSecret || !env.webAppUrl.startsWith('https://')) return;
  const url = `${env.webAppUrl}/api/telegram/webhook`;
  await telegramMethod(env.botToken, 'setWebhook', {
    url,
    secret_token: env.webhookSecret,
    allowed_updates: ['message'],
  });
  await telegramMethod(env.botToken, 'setChatMenuButton', {
    menu_button: { type: 'web_app', text: START_BUTTON, web_app: { url: `${env.webAppUrl}/` } },
  });
  await telegramMethod(env.botToken, 'setMyCommands', {
    commands: [{ command: 'start', description: 'شروع و باز کردن همراه وام' }],
  });
}
