# Telegram Ads review checklist

This checklist prepares the Mini App for an honest review. It does not guarantee approval.

## Product match

- [ ] The bot name, description, and Mini App URL describe a Persian loan calculator and educational assistant.
- [ ] The opened app shows that same product on the first screen, with working calculation, comparison, planning, installment tracking, and articles.
- [ ] No screen pretends to submit a bank application or to check a real credit file.
- [ ] No bank logo, bank name as a partner, or invented official rate is shown.
- [ ] Comparison copy says a lower number is not a universally better loan.
- [ ] Planning copy says the result is not a bank decision.
- [ ] Articles are labeled as educational, not as regulations.

## Behavior

- [ ] There is no cloaking, hidden redirect, or different destination for reviewers.
- [ ] There is no forced external browser hop before the tool can be used.
- [ ] About, help, privacy, terms, and support are reachable from «بیشتر».
- [ ] The privacy text matches the data actually stored: Telegram identity from validated initData, plus records the user saves.
- [ ] Support contact in the server environment is a real, monitored Telegram username.
- [ ] The app does not ask for card numbers, passwords, or one-time codes.

## Technical

- [ ] The production URL is HTTPS and the BotFather Mini App URL is exactly that URL.
- [ ] `BOT_TOKEN` is only on the server. `ALLOW_DEV_AUTH` is false. CORS is limited to the Mini App origin.
- [ ] Invalid and expired `initData` are rejected.
- [ ] A user cannot read or change another user’s calculations, comparisons, or installments.
- [ ] The native Telegram BackButton is the back control inside Telegram.
- [ ] The app loads in Telegram Android, iOS, Desktop, and Web, and in a normal browser for development.
- [ ] Text is Persian, layout is RTL, and amounts show toman and rial.

## Before spending on ads

- [ ] Review the live bot description against the live Mini App one more time.
- [ ] Complete a calculation, a comparison, a budget estimate, and an installment update on a phone.
- [ ] Read the privacy and terms pages in the production build.
- [ ] Confirm no placeholder support contact remains.
