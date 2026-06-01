import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-bold text-foreground">404</h1>
      <p className="text-muted-foreground">ไม่พบหน้าที่คุณต้องการ</p>
      <Link href="/th/dashboard" className="text-primary underline underline-offset-4">
        กลับหน้าแดชบอร์ด
      </Link>
    </div>
  );
}
