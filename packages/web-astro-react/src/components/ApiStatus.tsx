import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { fetchHealth } from '@/lib/api';
import { cn } from '@/lib/utils';

type Status = 'checking' | 'online' | 'offline';

const LABELS: Record<Status, string> = {
  checking: 'Checking API…',
  online: 'API online',
  offline: 'API offline',
};

const DOTS: Record<Status, string> = {
  checking: 'bg-muted-foreground',
  online: 'bg-emerald-500',
  offline: 'bg-destructive',
};

export function ApiStatus() {
  const [status, setStatus] = useState<Status>('checking');
  const [checks, setChecks] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth(controller.signal)
      .then(() => setStatus('online'))
      .catch(() => {
        if (!controller.signal.aborted) setStatus('offline');
      });
    return () => controller.abort();
  }, [checks]);

  function checkAgain() {
    setStatus('checking');
    setChecks(checks + 1);
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <span aria-hidden className={cn('size-2 rounded-full', DOTS[status])} />
        {LABELS[status]}
      </p>
      <Button onClick={checkAgain}>Check again</Button>
    </div>
  );
}
