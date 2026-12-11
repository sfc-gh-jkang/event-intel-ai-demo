import { DEMO1_GROUPS, DEMO4, DEMO5_MEASURED, DEMO5_QUESTIONS, MEASURED, AS_OF } from '@/lib/vx/config';
import { answerKey } from '@/lib/vx/run';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const key = await answerKey();
    const byId = Object.fromEntries(key.map((k) => [k.qid, k]));
    const groups = DEMO1_GROUPS.map((g) => ({
      ...g,
      items: g.qids.filter((id) => byId[id]).map((id) => ({ qid: id, question: byId[id].question, measured: MEASURED.find((m) => m.qid === id) })),
    }));
    return Response.json({ groups, demo4: DEMO4, demo5: { questions: DEMO5_QUESTIONS, measured: DEMO5_MEASURED }, asOf: AS_OF });
  } catch (e) {
    console.error('config route failed', e);
    return Response.json({ error: 'Could not load the question set. Check the app role can read EVENTINTEL_DEMO.EVAL.' }, { status: 500 });
  }
}
