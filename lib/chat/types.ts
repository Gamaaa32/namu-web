// Bentuk balasan POST /api/chat (docs/CHATBOT.md). Dipakai server dan UI.

export type ChatRoom = { slug: string; name: string; roomsFree: number; total: number };

export type ChatStep =
  | { type: 'tool'; label: string }
  | { type: 'text'; text: string }
  | { type: 'notice'; text: string } // banner kuning mode cepat
  | { type: 'rooms'; checkIn: string; checkOut: string; guests: number; rooms: ChatRoom[] }
  | { type: 'handoff' };

export type ChatMode = 'AI' | 'Cepat';

export type ChatResponse = { sessionId: string; mode: ChatMode; steps: ChatStep[] };

export const QUICK_QUESTIONS = [
  { id: 'tonight', label: 'Kamar kosong malam ini' },
  { id: 'rates', label: 'Harga per malam' },
  { id: 'checkin', label: 'Jam check-in' },
  { id: 'location', label: 'Lokasi dan parkir' },
] as const;

export type QuickId = (typeof QUICK_QUESTIONS)[number]['id'];

export const MAX_MESSAGE = 500;
