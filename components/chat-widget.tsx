'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowIcon, CheckIcon, CloseIcon, WhatsAppIcon } from './icons';
import { MAX_MESSAGE, QUICK_QUESTIONS, type ChatMode, type ChatResponse, type ChatStep, type QuickId } from '@/lib/chat/types';
import { rupiah, stayRange } from '@/lib/format';
import { waLink } from '@/lib/links';

type Entry = { role: 'user'; text: string } | { role: 'bot'; steps: ChatStep[] };

const GREETING: Entry = { role: 'bot', steps: [{ type: 'text', text: 'Halo! Aku asisten Namu. Mau cek kamar kosong, harga, atau info menginap? Tanya saja.' }] };
const SUGGESTIONS = ['Kamar kosong malam ini?', 'Jam check-in?', 'Lokasi', 'Cek pesanan saya'];

function Avatar({ size = 42, mode }: { size?: number; mode: ChatMode }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="relative flex shrink-0 items-center justify-center rounded-full bg-nm-orange font-logo text-[21px] leading-none font-bold text-nm-ink"
    >
      n
      <span className={`absolute -right-px -bottom-px size-3 rounded-full border-2 border-[#2A2622] ${mode === 'AI' ? 'bg-nm-online' : 'bg-yellow-400'}`} />
    </span>
  );
}

const bubbleBot = 'max-w-[90%] self-start rounded-[18px_18px_18px_4px] border border-white/15 bg-white/15 px-3.5 py-2.5 text-[15px] [animation:nm-in_.25s_ease-out]';
const bubbleUser = 'max-w-[82%] self-end rounded-[18px_18px_4px_18px] bg-nm-orange px-3.5 py-2.5 text-[15px] font-medium text-nm-ink';

/**
 * Asisten Namu: popup kaca di desktop (tombol melayang di Beranda), sheet kaca di HP
 * (tab "Tanya" mengirim event nm:open-chat). Percakapan lewat POST /api/chat.
 */
export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ChatMode>('AI');
  const [sessionId, setSessionId] = useState<string>();
  const [entries, setEntries] = useState<Entry[]>([GREETING]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<QuickId | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener('nm:open-chat', onOpen);
    return () => window.removeEventListener('nm:open-chat', onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [entries, busy, open]);

  async function post(body: Record<string, unknown>): Promise<ChatResponse | null> {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, device: window.innerWidth < 768 ? 'HP' : 'Desktop', ...body }),
    }).catch(() => null);
    if (!res?.ok) return null;
    const data = (await res.json()) as ChatResponse;
    setSessionId(data.sessionId);
    setMode(data.mode);
    return data;
  }

  async function ask(text: string) {
    const message = text.trim().slice(0, MAX_MESSAGE);
    if (!message || busy) return;
    setEntries((e) => [...e, { role: 'user', text: message }]);
    setDraft('');
    setBusy(true);
    const data = await post({ message });
    setEntries((e) => [
      ...e,
      { role: 'bot', steps: data?.steps.length ? data.steps : [{ type: 'text', text: 'Maaf, koneksi sedang bermasalah. Coba lagi sebentar lagi.' }, { type: 'handoff' }] },
    ]);
    setBusy(false);
  }

  async function askQuick(id: QuickId) {
    if (busy) return;
    setPicked(id);
    setBusy(true);
    const data = await post({ quick: id });
    setEntries((e) => [
      ...e,
      { role: 'user', text: QUICK_QUESTIONS.find((x) => x.id === id)!.label },
      { role: 'bot', steps: data?.steps ?? [{ type: 'text', text: 'Maaf, koneksi sedang bermasalah.' }] },
    ]);
    setBusy(false);
  }

  const handoff = () => void post({ action: 'handoff' });

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label="Asisten Namu"
          className="glass-panel-dark fixed inset-x-2.5 bottom-24 z-50 flex h-[min(560px,calc(100dvh-140px))] flex-col overflow-hidden rounded-[28px] text-white [--glass-tint:0.68] [animation:nm-pop_.25s_ease-out] md:inset-x-auto md:right-6 md:bottom-24 md:h-[min(620px,calc(100dvh-120px))] md:w-[400px] md:rounded-[30px] md:[--glass-tint:0.62]"
        >
          <header className="flex items-center gap-3 border-b border-white/15 py-3.5 pr-3.5 pl-4">
            <Avatar mode={mode} />
            <span className="flex min-w-0 flex-1 flex-col leading-[1.3]">
              <strong className="text-[16px]">Asisten Namu</strong>
              <span className="text-[12px] text-white/70">
                {mode === 'AI' ? 'Asisten AI dibantu Claude, bisa cek kamar langsung' : 'Mode cepat: jawaban langsung dari sistem'}
              </span>
            </span>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup chat"
              className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 p-0 text-white"
            >
              <CloseIcon size={16} />
            </button>
          </header>

          <div ref={logRef} role="log" aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3.5 pt-4 pb-2">
            {entries.map((entry, i) =>
              entry.role === 'user' ? (
                <div key={i} className={bubbleUser}>
                  {entry.text}
                </div>
              ) : (
                <BotSteps key={i} steps={entry.steps} onHandoff={handoff} />
              ),
            )}
            {busy && (
              <div aria-label="Asisten sedang mengetik" className="flex gap-1 self-start rounded-[18px_18px_18px_4px] bg-white/15 px-3.5 py-3">
                {[0, 0.2, 0.4].map((d) => (
                  <span key={d} className="size-[7px] rounded-full bg-white [animation:nm-dot_1.2s_infinite]" style={{ animationDelay: `${d}s` }} />
                ))}
              </div>
            )}
            {mode === 'Cepat' && (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  {QUICK_QUESTIONS.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      aria-pressed={picked === x.id}
                      disabled={busy}
                      onClick={() => askQuick(x.id)}
                      className={`min-h-11 cursor-pointer rounded-[14px] px-2.5 py-2 text-[13px] font-semibold text-white ${
                        picked === x.id ? 'border-[1.5px] border-nm-orange bg-nm-orange/20' : 'border border-white/25 bg-white/10'
                      }`}
                    >
                      {x.label}
                    </button>
                  ))}
                </div>
                <a
                  href={waLink()}
                  onClick={handoff}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-[14px] border border-white/30 bg-white/10 text-[13px] font-bold text-white no-underline"
                >
                  Pertanyaan lain? Chat resepsionis
                </a>
              </>
            )}
          </div>

          {mode === 'AI' && (
            <div className="flex flex-col gap-2 border-t border-white/15 px-3 pt-2 pb-3">
              <div role="group" aria-label="Pertanyaan cepat" className="flex gap-1.5 overflow-x-auto pb-0.5">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={busy}
                    onClick={() => ask(s)}
                    className="min-h-9 shrink-0 cursor-pointer rounded-full border border-white/25 bg-white/10 px-3 text-[13px] font-semibold whitespace-nowrap text-white"
                  >
                    {s}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  ask(draft);
                }}
                className="flex items-center gap-2 rounded-[20px] border border-white/30 bg-white/10 py-[5px] pr-[5px] pl-3.5"
              >
                <label className="flex flex-1">
                  <span className="sr-only">Tulis pertanyaan</span>
                  <textarea
                    rows={1}
                    value={draft}
                    maxLength={MAX_MESSAGE}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        ask(draft);
                      }
                    }}
                    placeholder="Tanya soal kamar, harga, lokasi..."
                    className="min-h-10 flex-1 resize-none border-0 bg-transparent py-[9px] text-[15px] text-white placeholder:text-white/55"
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy || !draft.trim()}
                  aria-label="Kirim"
                  className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-nm-orange p-0 text-nm-ink disabled:opacity-50"
                >
                  <ArrowIcon size={18} />
                </button>
              </form>
              <span className="text-[11px] text-white/60">Jawaban AI bisa keliru.</span>
            </div>
          )}
        </section>
      )}

      {pathname === '/' && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? 'Tutup chat Asisten Namu' : 'Buka chat Asisten Namu'}
          className="glass-panel-dark fixed right-6 bottom-6 z-50 hidden min-h-14 cursor-pointer items-center gap-2.5 rounded-full py-1.5 pr-5 pl-1.5 text-white [--glass-tint:0.6] md:flex"
        >
          <Avatar size={44} mode={mode} />
          <span className="flex flex-col items-start leading-tight">
            <strong className="text-[15px]">{open ? 'Tutup chat' : 'Tanya Namu'}</strong>
            <span className="text-[12px] text-white/75">{open ? 'Percakapan tetap tersimpan' : 'Cek kamar lewat chat'}</span>
          </span>
        </button>
      )}
    </>
  );
}

/** Satu balasan: chip tool, teks, kartu kamar (dari hasil tool, bukan teks model), tombol WhatsApp. */
function BotSteps({ steps, onHandoff }: { steps: ChatStep[]; onHandoff: () => void }) {
  return (
    <div className="flex max-w-[90%] flex-col gap-1.5 self-start">
      {steps.map((s, i) => {
        if (s.type === 'tool') {
          return (
            <span key={i} className="inline-flex items-center gap-1.5 self-start rounded-full bg-nm-online/15 px-2.5 py-1 text-[12px] font-semibold text-[#A7F3C3]">
              <CheckIcon size={13} />
              {s.label}
            </span>
          );
        }
        if (s.type === 'text') {
          return (
            <div key={i} className={`${bubbleBot} max-w-full whitespace-pre-line`}>
              {s.text}
            </div>
          );
        }
        if (s.type === 'notice') {
          return (
            <div key={i} role="status" className="rounded-[14px] border border-yellow-400/35 bg-yellow-400/15 px-3 py-2.5 text-[13px] text-[#FDE68A]">
              {s.text}
            </div>
          );
        }
        if (s.type === 'rooms') {
          return (
            <div key={i} className="flex flex-col gap-1.5" aria-label={`Kamar untuk ${stayRange(s.checkIn, s.checkOut)}`}>
              {s.rooms.map((r) => {
                const free = r.roomsFree > 0;
                return (
                  <div key={r.slug} className={`flex items-center gap-2.5 rounded-2xl border border-white/20 bg-white/10 py-2 pr-2 pl-3 ${free ? '' : 'opacity-60'}`}>
                    <span className="flex min-w-0 flex-1 flex-col leading-[1.3]">
                      <strong className="text-[14px]">{r.name}</strong>
                      <span className={`text-[12px] font-bold ${free ? 'text-[#A7F3C3]' : 'text-white/60'}`}>
                        {free ? `Sisa ${r.roomsFree} kamar` : 'Penuh di tanggal ini'}
                      </span>
                    </span>
                    <strong className="text-[14px] whitespace-nowrap">{rupiah(r.total)}</strong>
                    {free && (
                      <Link
                        href={`/pesan?type=${r.slug}&in=${s.checkIn}&out=${s.checkOut}&tamu=${s.guests}`}
                        className="flex min-h-11 items-center rounded-xl bg-nm-orange px-3 text-[13px] font-bold text-nm-ink no-underline"
                      >
                        Pesan
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          );
        }
        return (
          <a
            key={i}
            href={waLink()}
            onClick={onHandoff}
            className="inline-flex min-h-11 items-center gap-2 self-start rounded-[14px] border border-white/30 bg-white/10 px-3.5 text-[13px] font-bold text-white no-underline"
          >
            <WhatsAppIcon size={16} />
            Chat resepsionis
          </a>
        );
      })}
    </div>
  );
}
