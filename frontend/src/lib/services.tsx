import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createApi, type ApiError } from '@/lib/api';
import { hapticNotify } from '@/telegram/native';
import { useTelegram } from '@/telegram/TelegramProvider';

type Api = <T>(path: string, options?: { method?: string; body?: unknown; auth?: boolean }) => Promise<T>;

interface Services {
  api: Api;
  toast: (message: string, tone?: 'success' | 'error') => void;
}

const ServicesContext = createContext<Services | null>(null);

export function ServicesProvider({ children }: { children: ReactNode }) {
  const telegram = useTelegram();
  const [message, setMessage] = useState<string | null>(null);
  const api = useMemo(() => createApi(() => telegram.authorization), [telegram.authorization]);
  const toast = (next: string, tone: 'success' | 'error' = 'success') => {
    setMessage(next);
    hapticNotify(tone === 'error' ? 'error' : 'success');
  };

  useEffect(() => {
    if (!message) return undefined;
    const timer = window.setTimeout(() => setMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [message]);

  return (
    <ServicesContext.Provider value={{ api, toast }}>
      {children}
      {message ? <div className="toast" role="status">{message}</div> : null}
    </ServicesContext.Provider>
  );
}

export function useServices() {
  const value = useContext(ServicesContext);
  if (!value) throw new Error('ServicesProvider is missing');
  return value;
}

export function errorText(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as ApiError).message);
  }
  return 'خطای ناشناخته رخ داد.';
}
