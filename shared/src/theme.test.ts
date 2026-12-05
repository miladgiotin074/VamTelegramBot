import { describe, expect, it } from 'vitest';
import { resolveKeyboardInset, resolveTheme } from './theme.js';

describe('theme and viewport', () => {
  it('uses telegram colors when they are valid and falls back otherwise', () => {
    const themed = resolveTheme({
      isDark: true,
      bgColor: '#101820',
      textColor: '#ffffff',
      buttonColor: 'not-a-color',
    });
    expect(themed.bg).toBe('#101820');
    expect(themed.text).toBe('#ffffff');
    expect(themed.primary).not.toBe('not-a-color');
    expect(themed.isDark).toBe(true);
    expect(resolveTheme().isDark).toBe(false);
  });

  it('ignores tiny viewport changes and reports a real keyboard inset', () => {
    expect(resolveKeyboardInset({
      windowInnerHeight: 800,
      visualViewportHeight: 760,
      visualViewportOffsetTop: 0,
    })).toBe(0);

    expect(resolveKeyboardInset({
      windowInnerHeight: 800,
      visualViewportHeight: 470,
      visualViewportOffsetTop: 0,
      telegramHeight: 800,
      telegramStableHeight: 520,
    })).toBe(330);
  });
});
