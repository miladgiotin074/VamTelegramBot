import { describe, expect, it, vi } from 'vitest';
import { bindBackButton, devBackButtonVisible, type BackButtonApi } from './native.js';

describe('telegram back button binding', () => {
  it('shows the native button on nested screens and hides it on the root', () => {
    const api: BackButtonApi = { available: true, show: vi.fn(), hide: vi.fn(), onClick: vi.fn() };
    bindBackButton(api, true);
    bindBackButton(api, false);
    expect(api.show).toHaveBeenCalledOnce();
    expect(api.hide).toHaveBeenCalledOnce();
  });

  it('does not touch an unavailable client and keeps the header control outside Telegram', () => {
    const api: BackButtonApi = { available: false, show: vi.fn(), hide: vi.fn(), onClick: vi.fn() };
    bindBackButton(api, true);
    expect(api.show).not.toHaveBeenCalled();
    expect(devBackButtonVisible(true, 3, 1)).toBe(false);
    expect(devBackButtonVisible(false, 1, 0)).toBe(false);
    expect(devBackButtonVisible(false, 2, 0)).toBe(true);
  });
});
