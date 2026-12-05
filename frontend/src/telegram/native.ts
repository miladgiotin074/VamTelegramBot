import { backButton, hapticFeedback, mainButton } from '@telegram-apps/sdk-react';

export interface BackButtonApi {
  available: boolean;
  show: () => void;
  hide: () => void;
  onClick: (handler: () => void) => () => void;
}

function safeAvailable(fn: { isAvailable?: () => boolean } | undefined): boolean {
  try {
    return Boolean(fn?.isAvailable?.());
  } catch {
    return false;
  }
}

export function readTelegramBackButton(): BackButtonApi {
  const available = safeAvailable(backButton.show) && safeAvailable(backButton.hide) && safeAvailable(backButton.onClick);
  return {
    available,
    show: () => {
      if (safeAvailable(backButton.show)) backButton.show();
    },
    hide: () => {
      if (safeAvailable(backButton.hide)) backButton.hide();
    },
    onClick: (handler) => {
      if (!safeAvailable(backButton.onClick)) return () => undefined;
      return backButton.onClick(handler);
    },
  };
}

export function bindBackButton(api: BackButtonApi, visible: boolean) {
  if (!api.available) return;
  if (visible) api.show();
  else api.hide();
}

export function devBackButtonVisible(isTelegram: boolean, stackDepth: number, overlayDepth: number) {
  return !isTelegram && (overlayDepth > 0 || stackDepth > 1);
}

export function hapticSelection() {
  try {
    hapticFeedback.selectionChanged.ifAvailable();
  } catch {
    // Haptics are optional and absent outside Telegram.
  }
}

export function hapticImpact() {
  try {
    hapticFeedback.impactOccurred.ifAvailable('light');
  } catch {
    // Haptics are optional and absent outside Telegram.
  }
}

export function hapticNotify(type: 'error' | 'success' | 'warning') {
  try {
    hapticFeedback.notificationOccurred.ifAvailable(type);
  } catch {
    // Haptics are optional and absent outside Telegram.
  }
}

export function syncMainButton(options: {
  visible: boolean;
  enabled: boolean;
  loading: boolean;
  text: string;
}) {
  try {
    if (!safeAvailable(mainButton.setParams)) return;
    mainButton.setParams({
      text: options.text,
      isVisible: options.visible,
      isEnabled: options.enabled && !options.loading,
      isLoaderVisible: options.loading,
      hasShineEffect: false,
      backgroundColor: '#0C5C63',
      textColor: '#FFFFFF',
    });
  } catch {
    // MainButton is not available in every client.
  }
}

export function subscribeMainButton(handler: () => void): () => void {
  try {
    if (safeAvailable(mainButton.mount) && !mainButton.isMounted()) mainButton.mount();
    if (!safeAvailable(mainButton.onClick)) return () => undefined;
    return mainButton.onClick(handler);
  } catch {
    return () => undefined;
  }
}
