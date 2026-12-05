import { useEffect, useRef } from 'react';
import { subscribeMainButton, syncMainButton } from '@/telegram/native';
import { useTelegram } from '@/telegram/TelegramProvider';

export function useSaveMainButton(options: {
  visible: boolean;
  loading: boolean;
  text: string;
  onClick: () => void;
}) {
  const { isTelegram } = useTelegram();
  const onClickRef = useRef(options.onClick);
  onClickRef.current = options.onClick;

  useEffect(() => {
    if (!isTelegram) return undefined;
    return subscribeMainButton(() => onClickRef.current());
  }, [isTelegram]);

  useEffect(() => {
    if (!isTelegram) return undefined;
    syncMainButton({
      visible: options.visible,
      enabled: options.visible,
      loading: options.loading,
      text: options.text,
    });
    return () => syncMainButton({ visible: false, enabled: false, loading: false, text: options.text });
  }, [isTelegram, options.loading, options.text, options.visible]);

  return isTelegram;
}
