import { DEMO4, isPathId, type PathId } from '@/lib/vx/config';
import { withSlot } from '@/lib/vx/limits';
import { runQuestion } from '@/lib/vx/run';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const ALLOWED: PathId[] = ['naive', 'governed'];

export async function GET(request: Request) {
  const url = new URL(request.url);
  const path = url.searchParams.get('path');
  if (!isPathId(path) || !ALLOWED.includes(path)) return Response.json({ error: 'path must be naive or governed' }, { status: 400 });
  const n = 4;
  try {
    const runs = await Promise.all(
      Array.from({ length: n }, () =>
        withSlot(async () => {
          const r = await runQuestion(path, DEMO4.question, () => {}, request.signal);
          const a = r.answer.replace(/,/g, '');
          return a.includes(String(DEMO4.finance)) && a.includes(String(DEMO4.sales));
        }),
      ),
    );
    return Response.json({ path, n, both: runs.filter(Boolean).length });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 503 });
  }
}
