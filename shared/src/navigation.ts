export type Screen =
  | { name: 'home' }
  | { name: 'calculator' }
  | { name: 'comparison' }
  | { name: 'planning' }
  | { name: 'installments' }
  | { name: 'installment-form'; planId?: string }
  | { name: 'installment-detail'; planId: string }
  | { name: 'education' }
  | { name: 'article'; slug: string }
  | { name: 'more' }
  | { name: 'history' }
  | { name: 'about' }
  | { name: 'help' }
  | { name: 'privacy' }
  | { name: 'terms' }
  | { name: 'support' };

export const ROOT_SCREEN_NAMES = ['home', 'calculator', 'installments', 'education', 'more'] as const;
export type RootScreenName = (typeof ROOT_SCREEN_NAMES)[number];

export interface NavState {
  stack: Screen[];
}

export type NavAction =
  | { type: 'push'; screen: Screen }
  | { type: 'pop' }
  | { type: 'tab'; screen: Screen }
  | { type: 'reset'; state: NavState };

export const SCREEN_TITLES: Record<Screen['name'], string> = {
  home: 'همراه وام',
  calculator: 'محاسبه قسط',
  comparison: 'مقایسه وام',
  planning: 'برنامه‌ریزی مالی',
  installments: 'اقساط',
  'installment-form': 'برنامه قسط',
  'installment-detail': 'جزئیات اقساط',
  education: 'آموزش بانکی',
  article: 'مطلب آموزشی',
  more: 'بیشتر',
  history: 'تاریخچه',
  about: 'درباره',
  help: 'راهنما',
  privacy: 'حریم خصوصی',
  terms: 'شرایط استفاده',
  support: 'پشتیبانی',
};

export const initialNavState: NavState = { stack: [{ name: 'home' }] };

export function isRootScreen(screen: Screen): screen is { name: RootScreenName } {
  return (ROOT_SCREEN_NAMES as readonly string[]).includes(screen.name);
}

export function screensEqual(left: Screen, right: Screen): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function currentScreen(state: NavState): Screen {
  return state.stack[state.stack.length - 1] ?? { name: 'home' };
}

export function reduceNav(state: NavState, action: NavAction): NavState {
  switch (action.type) {
    case 'reset':
      return action.state.stack.length > 0 ? action.state : state;
    case 'tab': {
      if (!isRootScreen(action.screen)) return state;
      return { stack: [action.screen] };
    }
    case 'push': {
      const current = currentScreen(state);
      if (screensEqual(current, action.screen)) return state;
      return { stack: [...state.stack, action.screen] };
    }
    case 'pop':
      if (state.stack.length <= 1) return state;
      return { stack: state.stack.slice(0, -1) };
    default:
      return state;
  }
}

export function shouldShowBackButton(state: NavState, overlayDepth: number): boolean {
  if (overlayDepth > 0) return true;
  return !isRootScreen(currentScreen(state));
}

export function handleSystemBack(state: NavState, overlayDepth: number): {
  state: NavState;
  closeOverlay: boolean;
  handled: boolean;
} {
  if (overlayDepth > 0) {
    return { state, closeOverlay: true, handled: true };
  }
  if (state.stack.length <= 1) {
    return { state, closeOverlay: false, handled: false };
  }
  return { state: reduceNav(state, { type: 'pop' }), closeOverlay: false, handled: true };
}

export function screenFromStartParam(startParam: string | undefined): Screen | null {
  switch (startParam) {
    case 'calculator':
      return { name: 'calculator' };
    case 'education':
      return { name: 'education' };
    case 'installments':
      return { name: 'installments' };
    case 'compare':
      return { name: 'comparison' };
    case 'plan':
      return { name: 'planning' };
    case 'more':
      return { name: 'more' };
    default:
      return null;
  }
}

export function stateFromStartParam(startParam: string | undefined): NavState {
  const screen = screenFromStartParam(startParam);
  if (!screen) return initialNavState;
  if (isRootScreen(screen)) return { stack: [screen] };
  return { stack: [{ name: 'home' }, screen] };
}

export interface OverlayEntry {
  id: number;
  close: () => void;
}

export function createOverlayController() {
  let nextId = 1;
  const stack: OverlayEntry[] = [];
  return {
    register(close: () => void) {
      const entry: OverlayEntry = { id: nextId, close };
      nextId += 1;
      stack.push(entry);
      return () => {
        const index = stack.findIndex((item) => item.id === entry.id);
        if (index >= 0) stack.splice(index, 1);
      };
    },
    requestBack(): boolean {
      const top = stack[stack.length - 1];
      if (!top) return false;
      top.close();
      return true;
    },
    get depth() {
      return stack.length;
    },
  };
}
