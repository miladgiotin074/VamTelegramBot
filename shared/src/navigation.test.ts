import { describe, expect, it } from 'vitest';
import {
  createOverlayController,
  handleSystemBack,
  reduceNav,
  shouldShowBackButton,
  stateFromStartParam,
  type NavState,
} from './navigation.js';

const home: NavState = { stack: [{ name: 'home' }] };

describe('navigation history and back button', () => {
  it('hides the back button on root tabs and shows it on nested screens', () => {
    expect(shouldShowBackButton(home, 0)).toBe(false);
    const nested = reduceNav(home, { type: 'push', screen: { name: 'article', slug: 'interest' } });
    expect(shouldShowBackButton(nested, 0)).toBe(true);
    expect(shouldShowBackButton(home, 1)).toBe(true);
  });

  it('returns to the previous screen and does not close the root screen', () => {
    const nested = reduceNav(home, { type: 'push', screen: { name: 'privacy' } });
    const back = handleSystemBack(nested, 0);
    expect(back.handled).toBe(true);
    expect(back.state.stack).toEqual([{ name: 'home' }]);

    const rootBack = handleSystemBack(home, 0);
    expect(rootBack.handled).toBe(false);
    expect(rootBack.state.stack).toEqual([{ name: 'home' }]);
  });

  it('closes the top overlay before popping a screen', () => {
    const nested = reduceNav(home, { type: 'push', screen: { name: 'comparison' } });
    const overlay = handleSystemBack(nested, 2);
    expect(overlay.closeOverlay).toBe(true);
    expect(overlay.state).toBe(nested);

    const controller = createOverlayController();
    const closed: string[] = [];
    const removeSheet = controller.register(() => closed.push('sheet'));
    const removeDialog = controller.register(() => closed.push('dialog'));
    expect(controller.requestBack()).toBe(true);
    expect(closed).toEqual(['dialog']);
    removeDialog();
    expect(controller.depth).toBe(1);
    removeSheet();
    expect(controller.requestBack()).toBe(false);
  });

  it('resets a bottom-nav tab to its root and honors launch parameters', () => {
    const deep = reduceNav(home, { type: 'push', screen: { name: 'history' } });
    const tab = reduceNav(deep, { type: 'tab', screen: { name: 'education' } });
    expect(tab.stack).toEqual([{ name: 'education' }]);
    expect(shouldShowBackButton(tab, 0)).toBe(false);
    expect(stateFromStartParam('compare').stack.map((screen) => screen.name)).toEqual(['home', 'comparison']);
    expect(stateFromStartParam('calculator').stack).toEqual([{ name: 'calculator' }]);
    expect(stateFromStartParam('unknown').stack).toEqual([{ name: 'home' }]);
  });
});
