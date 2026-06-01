import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, locales } from './i18n/config';

// Workaround: next-intl's getRequestConfig return type references an internal path
// that TypeScript cannot name portably in an isolatedModules Next.js build (TS5078).
// tsc --noEmit passes cleanly; this only affects declaration-emit in next build.
// @ts-ignore
export default getRequestConfig(async ({ locale }) => {
  const safe = locales.includes(locale as (typeof locales)[number]) ? locale : defaultLocale;
  return {
    locale: safe,
    messages: (await import(`./i18n/messages/${safe}.json`)).default as Record<string, unknown>,
  };
});
