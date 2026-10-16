// Chip status reservasi (docs/DESIGN.md). Nilai status sama persis dengan kolom reservation.status.
export type ReservationStatus = 'Pending' | 'Confirmed' | 'CheckedIn' | 'CheckedOut' | 'Cancelled';

const STATUS: Record<ReservationStatus, { label: string; className: string }> = {
  Pending: { label: 'Menunggu bayar', className: 'bg-[#FFF1BF] text-[#6B5200]' },
  Confirmed: { label: 'Lunas', className: 'bg-[#FBE7D6] text-[#8A3E0F]' },
  CheckedIn: { label: 'Menginap', className: 'bg-nm-ink text-white' },
  CheckedOut: { label: 'Selesai', className: 'bg-[#E4EFE8] text-nm-ok' },
  Cancelled: { label: 'Dibatalkan', className: 'bg-[#EEEAE4] text-nm-muted' },
};

export const statusLabel = (s: ReservationStatus) => STATUS[s].label;

export function StatusChip({ status }: { status: ReservationStatus }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-[13px] font-bold whitespace-nowrap ${s.className}`}>
      {s.label}
    </span>
  );
}
