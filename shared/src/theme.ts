export interface ThemeInput {
  isDark?: boolean;
  bgColor?: string;
  secondaryBgColor?: string;
  textColor?: string;
  hintColor?: string;
  buttonColor?: string;
  buttonTextColor?: string;
  destructiveTextColor?: string;
}

export interface AppTheme {
  bg: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  hint: string;
  primary: string;
  onPrimary: string;
  outline: string;
  danger: string;
  success: string;
  warning: string;
  isDark: boolean;
}

export const lightTheme: AppTheme = {
  bg: '#F3F6F7',
  surface: '#FFFFFF',
  surfaceMuted: '#E7EEEF',
  text: '#142226',
  hint: '#52656A',
  primary: '#0C5C63',
  onPrimary: '#FFFFFF',
  outline: '#D5DEE2',
  danger: '#B3261E',
  success: '#0E7A45',
  warning: '#8A5A00',
  isDark: false,
};

export const darkTheme: AppTheme = {
  bg: '#10181B',
  surface: '#1B272B',
  surfaceMuted: '#243236',
  text: '#F3F7F8',
  hint: '#A9B8BC',
  primary: '#8FD4D6',
  onPrimary: '#073236',
  outline: 'rgba(255,255,255,0.12)',
  danger: '#FFB4AB',
  success: '#8ED6AE',
  warning: '#F3C56B',
  isDark: true,
};

function hexOr(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  return /^#(?:[0-9a-fA-F]{6})$/.test(value) ? value : fallback;
}

export function resolveTheme(input: ThemeInput = {}): AppTheme {
  const prefersDark = input.isDark ?? false;
  const base = prefersDark ? darkTheme : lightTheme;
  return {
    ...base,
    bg: hexOr(input.bgColor, base.bg),
    surface: hexOr(input.secondaryBgColor, base.surface),
    text: hexOr(input.textColor, base.text),
    hint: hexOr(input.hintColor, base.hint),
    primary: hexOr(input.buttonColor, base.primary),
    onPrimary: hexOr(input.buttonTextColor, base.onPrimary),
    danger: hexOr(input.destructiveTextColor, base.danger),
    isDark: prefersDark,
  };
}

export interface KeyboardInsetInput {
  telegramHeight?: number;
  telegramStableHeight?: number;
  windowInnerHeight?: number;
  visualViewportHeight?: number;
  visualViewportOffsetTop?: number;
}

export function resolveKeyboardInset(input: KeyboardInsetInput): number {
  let telegramInset = 0;
  if (
    typeof input.telegramHeight === 'number' &&
    typeof input.telegramStableHeight === 'number' &&
    Number.isFinite(input.telegramHeight) &&
    Number.isFinite(input.telegramStableHeight)
  ) {
    telegramInset = Math.max(0, Math.round(input.telegramHeight - input.telegramStableHeight));
  }

  let visualInset = 0;
  if (
    typeof input.windowInnerHeight === 'number' &&
    typeof input.visualViewportHeight === 'number' &&
    Number.isFinite(input.windowInnerHeight) &&
    Number.isFinite(input.visualViewportHeight)
  ) {
    const offset = Number.isFinite(input.visualViewportOffsetTop) ? input.visualViewportOffsetTop ?? 0 : 0;
    const raw = input.windowInnerHeight - input.visualViewportHeight - offset;
    visualInset = raw > 80 ? Math.round(raw) : 0;
  }

  return Math.max(telegramInset, visualInset);
}
