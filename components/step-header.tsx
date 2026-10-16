import Link from 'next/link';
import { BackIcon } from './icons';
import { Logo } from './logo';

const STEPS = ['Pilih kamar', 'Data tamu', 'Bayar'];

/** Header alur pesan: desktop = logo + stepper, HP = tombol kembali + "Langkah n dari 3". */
export function StepHeader({ step, backHref }: { step: 1 | 2 | 3; backHref: string }) {
  return (
    <header className="bg-nm-ink px-4 py-3.5 text-white md:px-6 md:py-[18px]">
      <div className="mx-auto flex max-w-[1200px] items-center gap-3 md:hidden">
        <Link href={backHref} aria-label="Kembali" className="flex size-11 items-center justify-center rounded-full bg-white/10 text-white">
          <BackIcon size={20} />
        </Link>
        <span className="flex flex-col leading-tight">
          <strong>{STEPS[step - 1]}</strong>
          <span className="text-[13px] text-white/75">Langkah {step} dari 3</span>
        </span>
      </div>
      <div className="mx-auto hidden max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-3 md:flex">
        <Logo />
        <ol aria-label="Langkah pemesanan" className="flex flex-wrap gap-2 text-[15px]">
          {STEPS.map((label, i) => {
            const current = i + 1 === step;
            return (
              <li
                key={label}
                aria-current={current ? 'step' : undefined}
                className={`flex items-center gap-2 rounded-full px-3.5 py-2 ${current ? 'bg-white font-bold text-nm-ink' : 'bg-white/10 text-white/80'}`}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-[22px] items-center justify-center rounded-full text-[12px] font-extrabold ${current ? 'bg-nm-orange' : 'bg-white/20'}`}
                >
                  {i + 1}
                </span>
                {label}
              </li>
            );
          })}
        </ol>
      </div>
    </header>
  );
}
