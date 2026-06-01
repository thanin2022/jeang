import Link from 'next/link';
import { useLocale } from 'next-intl';

export default function LocaleNotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-bold text-foreground">404</h1>
      <p className="text-muted-foreground">ไม่พบหน้าที่คุณต้องการ / Page not found</p>
      <Link href="/th/dashboard" className="text-primary underline underline-offset-4">
        กลับหน้าแดชบอร์ด
      </Link>
    </div>
  );
}
