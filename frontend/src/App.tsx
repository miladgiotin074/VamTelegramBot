import { lazy, Suspense, useEffect } from 'react';
import { BookOpen, Calculator, CalendarClock, ChevronRight, Home, Menu } from 'lucide-react';
import { SCREEN_TITLES, isRootScreen } from '@vam/shared';
import { BootSplash, TopProgress } from '@/components/ui';
import { ServicesProvider } from '@/lib/services';
import { NavigationProvider, useNavigation } from '@/navigation/NavigationProvider';
import { TelegramProvider, useTelegram } from '@/telegram/TelegramProvider';

const HomeScreen = lazy(() => import('@/screens/HomeScreen'));
const CalculatorScreen = lazy(() => import('@/screens/CalculatorScreen'));
const ComparisonScreen = lazy(() => import('@/screens/ComparisonScreen'));
const PlanningScreen = lazy(() => import('@/screens/PlanningScreen'));
const HistoryScreen = lazy(() => import('@/screens/HistoryScreen'));
const InfoScreen = lazy(() => import('@/screens/InfoScreen'));
const InstallmentListScreen = lazy(() => import('@/screens/InstallmentScreens').then((module) => ({ default: module.InstallmentListScreen })));
const InstallmentFormScreen = lazy(() => import('@/screens/InstallmentScreens').then((module) => ({ default: module.InstallmentFormScreen })));
const InstallmentDetailScreen = lazy(() => import('@/screens/InstallmentScreens').then((module) => ({ default: module.InstallmentDetailScreen })));
const EducationScreen = lazy(() => import('@/screens/EducationScreens').then((module) => ({ default: module.EducationScreen })));
const ArticleScreen = lazy(() => import('@/screens/EducationScreens').then((module) => ({ default: module.ArticleScreen })));

const screens = {
  home: HomeScreen,
  calculator: CalculatorScreen,
  comparison: ComparisonScreen,
  planning: PlanningScreen,
  installments: InstallmentListScreen,
  'installment-form': InstallmentFormScreen,
  'installment-detail': InstallmentDetailScreen,
  education: EducationScreen,
  article: ArticleScreen,
  history: HistoryScreen,
  more: InfoScreen,
  about: InfoScreen,
  help: InfoScreen,
  privacy: InfoScreen,
  terms: InfoScreen,
  support: InfoScreen,
};

const tabs = [
  { name: 'home' as const, label: 'خانه', icon: Home },
  { name: 'calculator' as const, label: 'محاسبه', icon: Calculator },
  { name: 'installments' as const, label: 'اقساط', icon: CalendarClock },
  { name: 'education' as const, label: 'آموزش', icon: BookOpen },
  { name: 'more' as const, label: 'بیشتر', icon: Menu },
];

function Shell() {
  const telegram = useTelegram();
  const navigation = useNavigation();
  const current = navigation.current;
  const Screen = screens[current.name];
  const showNav = isRootScreen(current) && !telegram.keyboardOpen;
  const showBar = current.name !== 'home' || navigation.showDevBack;

  useEffect(() => {
    document.documentElement.style.setProperty('--nav-space', showNav ? 'calc(86px + var(--safe-bottom))' : 'var(--safe-bottom)');
  }, [showNav]);

  useEffect(() => {
    const onContext = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest('input, textarea, .selectable')) return;
      event.preventDefault();
    };
    document.addEventListener('contextmenu', onContext);
    return () => document.removeEventListener('contextmenu', onContext);
  }, []);

  if (!telegram.ready) return <BootSplash />;

  return (
    <div className="app">
      <TopProgress />
      {showBar ? (
        <header className="app-bar">
          {navigation.showDevBack ? (
            <button type="button" className="dev-back" onClick={navigation.back}>
              <ChevronRight size={16} />
              بازگشت
            </button>
          ) : null}
          {current.name === 'home' ? null : <h1>{SCREEN_TITLES[current.name]}</h1>}
        </header>
      ) : null}
      <main className="scroll">
        <Suspense fallback={<div className="screen-fallback"><div className="spinner" /></div>}>
          <div className="screen-enter" key={`${current.name}-${'planId' in current ? current.planId : ''}-${'slug' in current ? current.slug : ''}`}>
            <Screen />
          </div>
        </Suspense>
      </main>
      {showNav ? (
        <nav className="bottom-nav" aria-label="ناوبری اصلی">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = current.name === tab.name;
            return (
              <button key={tab.name} type="button" aria-current={active ? 'page' : undefined} onClick={() => navigation.tab({ name: tab.name })}>
                <span className="nav-ico"><Icon /></span>
                {tab.label}
              </button>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}

export default function App() {
  return (
    <TelegramProvider>
      <NavigationProvider>
        <ServicesProvider>
          <Shell />
        </ServicesProvider>
      </NavigationProvider>
    </TelegramProvider>
  );
}
