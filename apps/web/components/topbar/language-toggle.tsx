'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

export function LanguageToggle() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations('topbar');

  function switchLocale() {
    const nextLocale = locale === 'th' ? 'en' : 'th';
    // Replace the locale prefix in the current pathname
    const segments = pathname.split('/');
    segments[1] = nextLocale;
    router.push(segments.join('/'));
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={switchLocale}
      className="font-medium text-xs w-9 px-0"
      aria-label={t('toggleLanguage')}
    >
      {t('toggleLanguage')}
    </Button>
  );
}
