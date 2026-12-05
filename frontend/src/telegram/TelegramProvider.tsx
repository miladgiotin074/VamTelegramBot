import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  init,
  initData,
  isTMA,
  miniApp,
  swipeBehavior,
  themeParams,
  viewport,
} from '@telegram-apps/sdk-react';
import { resolveKeyboardInset, resolveTheme, type AppTheme } from '@vam/shared';

export interface TelegramUserProfile {
  id: number;
  firstName: string;
  lastName?: string;
  username?: string;
}

interface TelegramContextValue {
  ready: boolean;
  isTelegram: boolean;
  rawInitData?: string;
  startParam?: string;
  user: TelegramUserProfile | null;
  theme: AppTheme;
  keyboardOpen: boolean;
  authorization: string | null;
}

const TelegramContext = createContext<TelegramContextValue | null>(null);

function callSignal<T>(signal: unknown): T | undefined {
  try {
    return typeof signal === 'function' ? (signal as () => T)() : undefined;
  } catch {
    return undefined;
  }
}

function subscribe(signal: unknown, listener: () => void): () => void {
  const candidate = signal as { sub?: (fn: () => void) => () => void } | undefined;
  if (!candidate || typeof candidate.sub !== 'function') return () => undefined;
  try {
    return candidate.sub(listener);
  } catch {
    return () => undefined;
  }
}

function readUser(): TelegramUserProfile | null {
  const user = callSignal<Record<string, unknown>>(initData.user);
  if (!user || typeof user.id !== 'number') return null;
  const firstName = user.firstName ?? user.first_name;
  if (typeof firstName !== 'string' || firstName.length === 0) return null;
  const lastName = user.lastName ?? user.last_name;
  const username = user.username;
  return {
    id: user.id,
    firstName,
    lastName: typeof lastName === 'string' ? lastName : undefined,
    username: typeof username === 'string' ? username : undefined,
  };
}

function themeFromSignals(): AppTheme {
  return resolveTheme({
    isDark: callSignal<boolean>(themeParams.isDark) ?? callSignal<boolean>(miniApp.isDark),
    bgColor: callSignal<string>(themeParams.backgroundColor),
    secondaryBgColor: callSignal<string>(themeParams.secondaryBackgroundColor),
    textColor: callSignal<string>(themeParams.textColor),
    hintColor: callSignal<string>(themeParams.hintColor),
    buttonColor: callSignal<string>(themeParams.buttonColor),
    buttonTextColor: callSignal<string>(themeParams.buttonTextColor),
    destructiveTextColor: callSignal<string>(themeParams.destructiveTextColor),
  });
}

function applyTheme(theme: AppTheme) {
  const root = document.documentElement;
  root.style.setProperty('--bg', theme.bg);
  root.style.setProperty('--surface', theme.surface);
  root.style.setProperty('--surface-muted', theme.surfaceMuted);
  root.style.setProperty('--text', theme.text);
  root.style.setProperty('--hint', theme.hint);
  root.style.setProperty('--primary', theme.primary);
  root.style.setProperty('--on-primary', theme.onPrimary);
  root.style.setProperty('--outline', theme.outline);
  root.style.setProperty('--danger', theme.danger);
  root.style.setProperty('--success', theme.success);
  root.style.setProperty('--warning', theme.warning);
  root.style.colorScheme = theme.isDark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.bg);
}

function applyViewport() {
  const height = callSignal<number>(viewport.height);
  const stableHeight = callSignal<number>(viewport.stableHeight);
  const top = callSignal<number>(viewport.safeAreaInsetTop) ?? 0;
  const bottom = callSignal<number>(viewport.contentSafeAreaInsetBottom)
    ?? callSignal<number>(viewport.safeAreaInsetBottom)
    ?? 0;
  const visual = window.visualViewport;
  const inset = resolveKeyboardInset({
    telegramHeight: height,
    telegramStableHeight: stableHeight,
    windowInnerHeight: window.innerHeight,
    visualViewportHeight: visual?.height,
    visualViewportOffsetTop: visual?.offsetTop,
  });
  const root = document.documentElement;
  root.style.setProperty('--safe-top', `${Math.max(0, top)}px`);
  root.style.setProperty('--safe-bottom', `${Math.max(0, bottom)}px`);
  root.style.setProperty('--keyboard-inset', `${inset}px`);
  return inset > 0;
}

async function mountTelegram() {
  const cleanups: Array<() => void> = [];
  const stop = init();
  cleanups.push(stop);
  if (miniApp.mount.isAvailable()) await miniApp.mount();
  if (themeParams.mount.isAvailable()) themeParams.mount();
  themeParams.bindCssVars.ifAvailable();
  if (viewport.mount.isAvailable()) {
    await viewport.mount();
    viewport.expand.ifAvailable();
  }
  if (swipeBehavior.mount.isAvailable()) {
    swipeBehavior.mount();
    swipeBehavior.disableVertical.ifAvailable();
  }
  const { backButton, mainButton } = await import('@telegram-apps/sdk-react');
  if (backButton.mount.isAvailable()) backButton.mount();
  if (mainButton.mount.isAvailable()) mainButton.mount();
  initData.restore();
  miniApp.ready.ifAvailable();
  return () => cleanups.forEach((cleanup) => cleanup());
}

export function TelegramProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [isTelegram, setIsTelegram] = useState(false);
  const [rawInitData, setRawInitData] = useState<string>();
  const [startParam, setStartParam] = useState<string>();
  const [user, setUser] = useState<TelegramUserProfile | null>(null);
  const [theme, setTheme] = useState<AppTheme>(resolveTheme());
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    let disposed = false;
    let release = () => undefined as void;
    const unsubscribers: Array<() => void> = [];
    const refreshViewport = () => {
      if (!disposed) setKeyboardOpen(applyViewport());
    };
    const refreshTheme = () => {
      if (disposed) return;
      const nextTheme = themeFromSignals();
      setTheme(nextTheme);
      applyTheme(nextTheme);
      refreshViewport();
      const color = nextTheme.bg;
      if (/^#[0-9a-fA-F]{6}$/.test(color)) {
        miniApp.setHeaderColor.ifAvailable(color as `#${string}`);
        miniApp.setBackgroundColor.ifAvailable(color as `#${string}`);
      }
    };

    const boot = async () => {
      const fonts = document.fonts?.ready ?? Promise.resolve();
      await Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 900))]);
      if (disposed) return;
      let inside = false;
      try {
        inside = isTMA();
      } catch {
        inside = false;
      }
      window.visualViewport?.addEventListener('resize', refreshViewport);
      window.visualViewport?.addEventListener('scroll', refreshViewport);
      if (!inside) {
        applyTheme(resolveTheme());
        setKeyboardOpen(applyViewport());
        if (!disposed) setReady(true);
        return;
      }
      try {
        release = await mountTelegram();
        if (disposed) return;
        setIsTelegram(true);
        setRawInitData(callSignal<string>(initData.raw));
        setStartParam(callSignal<string>(initData.startParam));
        setUser(readUser());
        refreshTheme();
        for (const signal of [themeParams.state, themeParams.isDark, viewport.state, miniApp.isDark]) {
          unsubscribers.push(subscribe(signal, refreshTheme));
        }
      } catch {
        applyTheme(resolveTheme());
      } finally {
        if (!disposed) setReady(true);
      }
    };

    void boot();
    return () => {
      disposed = true;
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      window.visualViewport?.removeEventListener('resize', refreshViewport);
      window.visualViewport?.removeEventListener('scroll', refreshViewport);
      release();
    };
  }, []);

  const value = useMemo<TelegramContextValue>(() => {
    let authorization: string | null = null;
    if (isTelegram && rawInitData) authorization = `tma ${rawInitData}`;
    else if (import.meta.env.DEV) {
      const devId = window.localStorage.getItem('vam.devTelegramId') ?? '10001';
      authorization = `dev ${devId}`;
    }
    return { ready, isTelegram, rawInitData, startParam, user, theme, keyboardOpen, authorization };
  }, [ready, isTelegram, rawInitData, startParam, user, theme, keyboardOpen]);

  return <TelegramContext.Provider value={value}>{children}</TelegramContext.Provider>;
}

export function useTelegram() {
  const value = useContext(TelegramContext);
  if (!value) throw new Error('TelegramProvider is missing');
  return value;
}
