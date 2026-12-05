export const START_BUTTON = 'باز کردن همراه وام';

export const START_TEXT = [
  'سلام، به همراه وام خوش آمدید.',
  '',
  'با دکمه زیر قسط را حساب کنید، پیشنهادهای فرضی را کنار هم بگذارید و سررسید اقساط را یادداشت کنید.',
  '',
  'نتیجه‌ها برآورد ریاضی هستند و به معنای تأیید، پرداخت یا تضمین وام نیستند.',
].join('\n');

export function isStartCommand(text: string): boolean {
  return /^\/start(?:@\w+)?(?:\s|$)/.test(text.trim());
}

export function startKeyboard(webAppUrl: string): { inline_keyboard: Array<Array<{ text: string; web_app: { url: string } }>> } {
  const url = webAppUrl.endsWith('/') ? webAppUrl : `${webAppUrl}/`;
  return {
    inline_keyboard: [[{ text: START_BUTTON, web_app: { url } }]],
  };
}
