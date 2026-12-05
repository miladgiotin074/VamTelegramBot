import { describe, expect, it } from 'vitest';
import { isStartCommand, startKeyboard } from './messages.js';
import { shouldAnswer } from './telegram.js';

describe('start command', () => {
  it('recognizes start and builds an inline Mini App button', () => {
    expect(isStartCommand('/start')).toBe(true);
    expect(isStartCommand('/start payload')).toBe(true);
    expect(isStartCommand('/start@HamrahVamBot')).toBe(true);
    expect(isStartCommand('سلام')).toBe(false);
    expect(shouldAnswer({ message: { text: '/start', chat: { id: 7, type: 'private' } } })).toBe(7);
    expect(shouldAnswer({ message: { text: 'سلام', chat: { id: 7 } } })).toBeNull();

    const keyboard = startKeyboard('https://vamabzar.assankar.com');
    expect(keyboard.inline_keyboard[0]?.[0]).toEqual({
      text: 'باز کردن همراه وام',
      web_app: { url: 'https://vamabzar.assankar.com/' },
    });
  });
});
