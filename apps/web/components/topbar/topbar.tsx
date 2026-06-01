import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { NavLinks } from './nav-links';
import { SearchButton } from './search-button';
import { LanguageToggle } from './language-toggle';
import { ThemeToggle } from './theme-toggle';
import { UserMenu } from './user-menu';
import { MobileMenu } from './mobile-menu';
import { Separator } from '@/components/ui/separator';
import { HelpButton } from '@/components/help/help-button';

export async function Topbar() {
  const locale = await getLocale();

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center px-4 gap-4">
        {/* Logo / Brand */}
        <Link
          href={`/${locale}/dashboard`}
          className="flex items-center gap-2 font-semibold text-primary shrink-0"
        >
          <div className="h-7 w-7 rounded-md bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
            CF
          </div>
          <span className="hidden sm:block text-sm">Cashflow</span>
        </Link>

        <Separator orientation="vertical" className="h-5 hidden md:block" />

        {/* Nav links (desktop) */}
        <NavLinks />

        {/* Spacer */}
        <div className="flex-1" />

        {/* Right actions */}
        <SearchButton />
        <HelpButton />
        <LanguageToggle />
        <ThemeToggle />
        <UserMenu />

        {/* Mobile hamburger */}
        <MobileMenu />
      </div>
    </header>
  );
}
