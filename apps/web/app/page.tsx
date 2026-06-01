import { redirect } from 'next/navigation';

// Redirect root → /th/dashboard (defaultLocale)
export default function RootPage() {
  redirect('/th/dashboard');
}
