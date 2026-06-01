import { Topbar } from '@/components/topbar/topbar';
import { MockDataProvider } from '@/contexts/mock-data-context';
import { HelpProvider } from '@/contexts/help-context';
import { HelpPanel } from '@/components/help/help-panel';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <HelpProvider>
      <div className="min-h-screen flex flex-col bg-background">
        <Topbar />
        <MockDataProvider>
          <main className="flex-1 container mx-auto px-4 py-6 max-w-screen-2xl">{children}</main>
        </MockDataProvider>
      </div>
      <HelpPanel />
    </HelpProvider>
  );
}
