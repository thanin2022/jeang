'use client';

// ใช้แสดงเมื่อ query.isError — มีปุ่ม retry refetch
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

type WidgetErrorProps = {
  onRetry: () => void;
  message?: string;
};

export function WidgetError({ onRetry, message }: WidgetErrorProps) {
  const t = useTranslations('Common');
  return (
    <div className="flex h-full min-h-32 flex-col items-center justify-center gap-3 text-center">
      <AlertCircle className="h-8 w-8 text-destructive" />
      <p className="text-sm text-muted-foreground">{message ?? t('error')}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="mr-2 h-3.5 w-3.5" />
        {t('retry')}
      </Button>
    </div>
  );
}
