import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createOverlayController,
  currentScreen,
  handleSystemBack,
  reduceNav,
  shouldShowBackButton,
  stateFromStartParam,
  type NavState,
  type Screen,
} from '@vam/shared';
import { bindBackButton, devBackButtonVisible, hapticImpact, readTelegramBackButton } from '@/telegram/native';
import { useTelegram } from '@/telegram/TelegramProvider';

interface NavigationContextValue {
  state: NavState;
  current: Screen;
  overlayDepth: number;
  showBackButton: boolean;
  showDevBack: boolean;
  push: (screen: Screen) => void;
  tab: (screen: Screen) => void;
  back: () => void;
  registerOverlay: (close: () => void) => () => void;
}

const NavigationContext = createContext<NavigationContextValue | null>(null);

export function NavigationProvider({ children }: { children: ReactNode }) {
  const telegram = useTelegram();
  const overlay = useRef(createOverlayController());
  const [overlayDepth, setOverlayDepth] = useState(0);
  const [state, setState] = useState<NavState>(() => stateFromStartParam(telegram.startParam));
  const stateRef = useRef(state);
  stateRef.current = state;

  const syncDepth = () => setOverlayDepth(overlay.current.depth);

  useEffect(() => {
    setState(stateFromStartParam(telegram.startParam));
  }, [telegram.startParam]);

  useEffect(() => {
    const api = readTelegramBackButton();
    if (!api.available) return undefined;
    const off = api.onClick(() => {
      hapticImpact();
      if (overlay.current.requestBack()) {
        syncDepth();
        return;
      }
      setState((current) => handleSystemBack(current, 0).state);
    });
    return off;
  }, [telegram.isTelegram]);

  useEffect(() => {
    bindBackButton(readTelegramBackButton(), shouldShowBackButton(state, overlayDepth));
  }, [state, overlayDepth, telegram.isTelegram]);

  const value = useMemo<NavigationContextValue>(() => ({
    state,
    current: currentScreen(state),
    overlayDepth,
    showBackButton: shouldShowBackButton(state, overlayDepth),
    showDevBack: devBackButtonVisible(telegram.isTelegram, state.stack.length, overlayDepth),
    push: (screen) => {
      hapticImpact();
      setState((current) => reduceNav(current, { type: 'push', screen }));
    },
    tab: (screen) => {
      hapticImpact();
      setState(reduceNav(stateRef.current, { type: 'tab', screen }));
    },
    back: () => {
      hapticImpact();
      if (overlay.current.requestBack()) {
        syncDepth();
        return;
      }
      setState((current) => handleSystemBack(current, 0).state);
    },
    registerOverlay: (close) => {
      const remove = overlay.current.register(close);
      syncDepth();
      return () => {
        remove();
        syncDepth();
      };
    },
  }), [overlayDepth, state, telegram.isTelegram]);

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export function useNavigation() {
  const value = useContext(NavigationContext);
  if (!value) throw new Error('NavigationProvider is missing');
  return value;
}

export function useOverlayLayer(open: boolean, onClose: () => void) {
  const { registerOverlay } = useNavigation();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    return registerOverlay(() => onCloseRef.current());
  }, [open, registerOverlay]);
}
