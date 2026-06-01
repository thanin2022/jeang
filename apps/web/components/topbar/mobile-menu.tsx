'use client';

import * as React from 'react';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NavLinks } from './nav-links';
import { Separator } from '@/components/ui/separator';

export function MobileMenu() {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="md:hidden">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close menu' : 'Open menu'}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {open && (
        <div className="absolute top-14 left-0 right-0 z-50 bg-background border-b shadow-md px-4 py-3">
          <NavLinks mobile />
          <Separator className="my-2" />
        </div>
      )}
    </div>
  );
}
