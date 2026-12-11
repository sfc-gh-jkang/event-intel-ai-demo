import { isPathId, PATHS } from '@/lib/vx/config';
import { cleanQuestion, withSlot } from '@/lib/vx/limits';
import { agentSql, answerKey, matchesKey, runQuestion } from '@/lib/vx/run';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const pathParam = url.searchParams.get('path');
  const question = cleanQuestion(url.searchParams.get('q'));
  const qid = url.searchParams.get('qid');
  if (!isPathId(pathParam) || !question) return Response.json({ error: 'path and q (3 to 400 characters) are required' }, { status: 400 });

  const path = pathParam;
  const enc = new TextEncoder();
  const stop = new AbortController();
  request.signal.addEventListener('abort', () => stop.abort());
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (event: string, data: unknown) => {
        try { controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)); } catch { /* client went away */ }
      };
      const started = Date.now();
      try {
        const result = await withSlot(() => runQuestion(path, question, emit, stop.signal));
        if (result.stopped) return;
        let verdict: { ok: boolean; expected: number } | null = null;
        if (qid) {
          const row = (await answerKey()).find((k) => k.qid === qid);
          if (row) verdict = { ok: matchesKey(row.expected, result.answer), expected: row.expected };
        }
        if (verdict) emit('verdict', verdict);
        if (path !== 'raw') for (const sql of await agentSql(started - 2000, PATHS[path].warehouse)) emit('agentsql', { sql });
        emit('done', { secs: Math.round(result.secs * 10) / 10, steps: result.steps, verdict });
      } catch (e) {
        if (stop.signal.aborted) return;
        console.error('ask failed', e);
        emit('error', { text: (e as Error).message.slice(0, 200) });
      } finally {
        try { controller.close(); } catch { /* already closed */ }
      }
    },
    cancel() {
      stop.abort();
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' } });
}
