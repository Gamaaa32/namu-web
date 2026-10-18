import { Suspense } from 'react';
import { AdminNav } from '@/components/admin-nav';
import { Wordmark } from '@/components/logo';
import { signOut } from '@/app/admin/login/actions';
import { currentStaff } from '@/lib/auth';

export const metadata = { title: 'Admin · Namu Guesthouse', robots: { index: false } };

// Panel staf (A-*). Penjagaan akses ada di tiap halaman/aksi lewat requireStaff().
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-wrap bg-nm-beton text-nm-ink">
      <aside className="flex flex-[1_1_220px] flex-col gap-7 bg-nm-ink px-4 py-6 text-white md:min-h-dvh md:flex-[0_0_260px]">
        <div className="flex items-end gap-2.5 px-2">
          <Wordmark size="sm" />
          <span className="rounded bg-white/15 px-2 py-0.5 text-[13px] font-semibold">Admin</span>
        </div>
        <Suspense fallback={null}>
          <AdminNav />
        </Suspense>
        <Suspense fallback={null}>
          <StaffChip />
        </Suspense>
      </aside>
      <main className="flex min-w-0 flex-[999_1_560px] flex-col gap-7 px-4 pt-6 pb-14 md:px-10 md:pt-8">{children}</main>
    </div>
  );
}

async function StaffChip() {
  const staff = await currentStaff();
  if (!staff) return null;
  const initials = staff.full_name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <div className="mt-auto flex items-center gap-2.5 border-t border-white/20 px-2 pt-3">
      <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-nm-orange text-[14px] font-bold text-nm-ink">
        {initials}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate font-semibold">{staff.full_name}</span>
        <span className="text-[14px] text-white/70">{staff.role}</span>
      </span>
      <form action={signOut} className="ml-auto">
        <button type="submit" className="min-h-11 cursor-pointer border-0 bg-transparent px-1 text-[15px] text-white/80 hover:text-white">
          Keluar
        </button>
      </form>
    </div>
  );
}
