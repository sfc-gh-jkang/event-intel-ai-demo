import { Suspense } from 'react';
import { Shell } from '@/components/vx/shell';

export const dynamic = 'force-dynamic';

export default function Page() {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Loading…</p>}>
      <Shell />
    </Suspense>
  );
}
