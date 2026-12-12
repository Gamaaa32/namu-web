import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { systemPrompt } from '@/lib/chat/prompt';
import { quickAnswer } from '@/lib/chat/quick';
import { runTool, TOOLS } from '@/lib/chat/tools';
import { MAX_MESSAGE, QUICK_QUESTIONS, type ChatMode, type ChatResponse, type ChatStep } from '@/lib/chat/types';
import { q } from '@/lib/db';
import { now as getNow } from '@/lib/now';

// Asisten Namu (docs/CHATBOT.md). API key hanya di server; browser hanya bicara ke route ini.

const MODEL = 'claude-haiku-4-5-20251001';
const MAX_TOOL_ROUNDS = 3;
const HISTORY = 12;
// Batas jawaban AI per jam untuk SELURUH situs. Batas per sesi saja bisa dilewati
// dengan tidak mengirim sessionId (setiap request jadi sesi baru dengan kuota penuh).
const AI_REPLIES_PER_HOUR = 120;

const Body = z.object({
  sessionId: z.string().uuid().optional(),
  device: z.enum(['Desktop', 'HP']).default('Desktop'),
  message: z.string().trim().min(1).max(MAX_MESSAGE).optional(),
  quick: z.enum(QUICK_QUESTIONS.map((x) => x.id) as [string, ...string[]]).optional(),
  action: z.literal('handoff').optional(),
});

const log = (session: string, role: 'user' | 'assistant' | 'tool', content: string, now: Date, tool: string | null = null, usage?: { input: number; output: number }) =>
  q('SELECT nm_chat_log($1, $2, $3, $4, $5, $6, $7)', [session, role, content, tool, usage?.input ?? null, usage?.output ?? null, now]);

async function sessionFor(id: string | undefined, device: string, now: Date): Promise<{ id: string; mode: ChatMode }> {
  if (id) {
    const [s] = await q<{ mode: ChatMode }>('SELECT mode FROM chat_session WHERE session_id = $1', [id]);
    if (s) return { id, mode: s.mode };
  }
  const [row] = await q<{ id: string }>('SELECT nm_chat_start($1, $2, $3) AS id', [device, 'AI', now]);
  return { id: row.id, mode: 'AI' };
}

async function toQuickMode(session: string, reason: string): Promise<ChatResponse> {
  await q(`UPDATE chat_session SET mode = 'Cepat' WHERE session_id = $1`, [session]);
  return { sessionId: session, mode: 'Cepat', steps: [{ type: 'notice', text: reason }] };
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: `Pesan harus 1 sampai ${MAX_MESSAGE} karakter.` }, { status: 400 });
  const body = parsed.data;
  const now = await getNow();
  const session = await sessionFor(body.sessionId, body.device, now);

  // Tamu menekan "Chat resepsionis".
  if (body.action === 'handoff') {
    await q('UPDATE chat_session SET handed_off = TRUE WHERE session_id = $1', [session.id]);
    return Response.json({ sessionId: session.id, mode: session.mode, steps: [] } satisfies ChatResponse);
  }

  // Mode cepat: pertanyaan pilihan, dijawab dari database tanpa Claude.
  if (body.quick) {
    const label = QUICK_QUESTIONS.find((x) => x.id === body.quick)!.label;
    const steps = await quickAnswer(body.quick as (typeof QUICK_QUESTIONS)[number]['id'], now);
    await log(session.id, 'user', label, now);
    await log(session.id, 'assistant', steps.flatMap((s) => (s.type === 'text' ? [s.text] : [])).join('\n') || label, now);
    return Response.json({ sessionId: session.id, mode: session.mode, steps } satisfies ChatResponse);
  }

  if (!body.message) return Response.json({ error: 'Pesan kosong.' }, { status: 400 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  // Jawaban AI = pesan assistant yang punya catatan token (lihat log di akhir handler).
  const [{ allowed, busy }] = await q<{ allowed: boolean; busy: boolean }>(
    `SELECT nm_chat_allowed($1, $2) AS allowed,
            (SELECT COUNT(*) FROM chat_message
              WHERE role = 'assistant' AND input_tokens IS NOT NULL
                AND created_at > $2::timestamptz - INTERVAL '1 hour') >= $3 AS busy`,
    [session.id, now, AI_REPLIES_PER_HOUR],
  );
  await log(session.id, 'user', body.message, now);
  if (!apiKey || busy) return Response.json(await toQuickMode(session.id, 'Asisten AI sedang tidak tersedia. Pilih pertanyaan di bawah, jawabannya langsung dari data Namu.'));
  if (!allowed) return Response.json(await toQuickMode(session.id, 'Batas chat dengan asisten AI sudah tercapai. Pilih pertanyaan di bawah atau chat resepsionis.'));

  // Riwayat 12 pesan terakhir (user/assistant), dimulai dari pesan user.
  const rows = await q<{ role: 'user' | 'assistant'; content: string }>(
    `SELECT role, content FROM chat_message
      WHERE session_id = $1 AND role IN ('user', 'assistant')
      ORDER BY created_at DESC, message_id DESC LIMIT $2`,
    [session.id, HISTORY],
  );
  const history = rows.reverse();
  while (history[0]?.role === 'assistant') history.shift();
  const messages: Anthropic.MessageParam[] = history.map((m) => ({ role: m.role, content: m.content }));

  // Key diberikan eksplisit: jangan sampai SDK memakai kredensial lain dari mesin.
  const client = new Anthropic({ apiKey, timeout: 15_000, maxRetries: 1 });
  const steps: ChatStep[] = [];
  const texts: string[] = [];
  const usage = { input: 0, output: 0 };

  try {
    for (let round = 0; ; round++) {
      const response = await client.messages.create({
        model: MODEL,
        max_tokens: 400,
        system: systemPrompt(now),
        tools: TOOLS,
        messages,
      });
      usage.input += response.usage.input_tokens;
      usage.output += response.usage.output_tokens;

      for (const block of response.content) {
        if (block.type === 'text' && block.text.trim()) {
          texts.push(block.text.trim());
          steps.push({ type: 'text', text: block.text.trim() });
        }
      }
      if (response.stop_reason === 'refusal') {
        steps.push({ type: 'text', text: 'Maaf, aku tidak bisa membantu soal itu. Untuk pertanyaan lain, chat resepsionis ya.' }, { type: 'handoff' });
        break;
      }
      if (response.stop_reason !== 'tool_use') break;
      if (round === MAX_TOOL_ROUNDS) {
        steps.push({ type: 'text', text: 'Pertanyaannya agak panjang untukku. Coba tanyakan langsung ke resepsionis ya.' }, { type: 'handoff' });
        break;
      }

      messages.push({ role: 'assistant', content: response.content });
      const results: Anthropic.ToolResultBlockParam[] = [];
      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;
        await log(session.id, 'tool', JSON.stringify(block.input), now, block.name);
        const outcome = await runTool(block.name, block.input, { now, sessionId: session.id });
        steps.push(...outcome.steps);
        results.push({ type: 'tool_result', tool_use_id: block.id, content: outcome.result, is_error: outcome.isError });
      }
      messages.push({ role: 'user', content: results }); // semua tool_result dalam satu pesan
    }
  } catch (e) {
    console.error('Asisten Namu: panggilan Claude gagal', e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    return Response.json(await toQuickMode(session.id, 'Asisten AI sedang tidak tersedia. Pilih pertanyaan di bawah, jawabannya langsung dari data Namu.'));
  }

  const answer = texts.join('\n');
  await log(session.id, 'assistant', answer || '(kartu kamar)', now, null, usage);
  if (/whatsapp|resepsionis/i.test(answer) && !steps.some((s) => s.type === 'handoff')) steps.push({ type: 'handoff' });

  return Response.json({ sessionId: session.id, mode: 'AI', steps } satisfies ChatResponse);
}
