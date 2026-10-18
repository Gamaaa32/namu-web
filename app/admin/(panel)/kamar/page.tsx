import { Suspense } from 'react';
import { addOverride, setHousekeeping, updateRates } from '../actions';
import { ActionForm, HousekeepingSelect } from '@/components/admin-actions';
import { getRateOverrides, getRoomsOverview } from '@/lib/admin';
import { requireStaff } from '@/lib/auth';
import { addDays, dateShortYear, isoDate, rupiah } from '@/lib/format';
import { now } from '@/lib/now';
import { getRoomTypes } from '@/lib/rooms';

export const metadata = { title: 'Kamar dan tarif · Admin Namu' };

const h2 = 'font-display text-[20px] md:text-[22px]';
const rateInput = 'min-h-11 w-[130px] rounded-xl border-[1.5px] border-nm-line px-3 text-[16px] font-semibold';
const darkInput = 'min-h-[46px] rounded-xl border border-white/30 bg-white/10 px-3 text-white';

export default function RoomsPage() {
  return (
    <Suspense fallback={<h1 className="font-display text-[47px]">Kamar dan tarif</h1>}>
      <Rooms />
    </Suspense>
  );
}

// Kebersihan: semua staf. Tarif dan harga khusus: Owner saja (docs/SCREENS.md bagian 11).
async function Rooms() {
  const staff = await requireStaff();
  const owner = staff.role === 'Owner';
  const today = isoDate(await now());
  const [rooms, types, overrides] = await Promise.all([getRoomsOverview(today), getRoomTypes(), getRateOverrides()]);
  const roomNumbers = (typeName: string) =>
    rooms
      .filter((r) => r.type_name === typeName)
      .map((r) => r.room_name.replace('Kamar ', ''))
      .join(', ');

  return (
    <>
      <div>
        <h1 className="font-display text-[38px] leading-[0.9] tracking-[-0.01em] md:text-[47px]">Kamar dan tarif</h1>
        <p className="mt-1 text-nm-muted">Tarif baru berlaku untuk pesanan berikutnya. Pesanan yang sudah ada tetap memakai harga saat dipesan.</p>
      </div>

      <section aria-labelledby="hk-title" className="flex flex-col gap-3">
        <h2 id="hk-title" className={h2}>
          Status kamar
        </h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
          {rooms.map((r) => (
            <div key={r.room_id} className="flex flex-col gap-2.5 rounded-[22px] bg-white p-[18px]">
              <div className="flex items-baseline justify-between">
                <strong className="font-display text-[26px]">{r.room_name.replace('Kamar ', '')}</strong>
                <span className="text-[13px] text-nm-muted">Lt. {r.floor}</span>
              </div>
              <span className="text-[14px] text-nm-muted">{r.type_name}</span>
              <span className="text-[14px] font-semibold">{r.guest ? `Ditempati ${r.guest}` : 'Kosong malam ini'}</span>
              <HousekeepingSelect key={r.housekeeping} action={setHousekeeping} roomId={r.room_id} value={r.housekeeping} />
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="rate-title" className="flex flex-col gap-3">
        <h2 id="rate-title" className={h2}>
          Tipe kamar dan tarif dasar
        </h2>
        {!owner && <p className="text-[14px] text-nm-muted">Hanya pemilik yang bisa mengubah tarif.</p>}
        <div className="relative overflow-x-auto rounded-3xl bg-white">
          <table className="w-full min-w-[820px] border-collapse text-[15px]">
            <thead>
              <tr className="text-left text-[13px] text-nm-muted">
                <th scope="col" className="px-[18px] py-3.5">Tipe</th>
                <th scope="col" className="px-2.5 py-3.5">Kasur dan kapasitas</th>
                <th scope="col" className="px-2.5 py-3.5">Kamar</th>
                <th scope="col" className="px-2.5 py-3.5">Minggu–Kamis</th>
                <th scope="col" className="px-2.5 py-3.5">Jumat–Sabtu</th>
                <th scope="col" className="px-[18px] py-3.5">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {types.map((t) => (
                <tr key={t.type_id} className="border-t border-[#ECE6DE]">
                  <th scope="row" className="px-[18px] py-3 text-left">
                    {t.type_name}
                  </th>
                  <td className="px-2.5 py-3">
                    {t.bed_config}, {t.max_guests} tamu, {t.size_m2} m²
                  </td>
                  <td className="px-2.5 py-3">{roomNumbers(t.type_name)}</td>
                  {owner ? (
                    <td colSpan={3} className="px-2.5 py-3">
                      <ActionForm action={updateRates} className="flex flex-wrap items-center gap-2.5">
                        <input type="hidden" name="type" value={t.type_id} />
                        <input
                          name="base"
                          inputMode="numeric"
                          aria-label={`Tarif Minggu sampai Kamis ${t.type_name}`}
                          defaultValue={Number(t.base_rate)}
                          className={rateInput}
                        />
                        <input
                          name="weekend"
                          inputMode="numeric"
                          aria-label={`Tarif Jumat dan Sabtu ${t.type_name}`}
                          defaultValue={Number(t.weekend_rate)}
                          className={rateInput}
                        />
                        <button type="submit" className="btn min-h-11 cursor-pointer rounded-xl border-0 bg-nm-ink px-4 font-bold text-white">
                          Simpan
                        </button>
                      </ActionForm>
                    </td>
                  ) : (
                    <>
                      <td className="px-2.5 py-3 font-bold">{rupiah(t.base_rate)}</td>
                      <td className="px-2.5 py-3 font-bold">{rupiah(t.weekend_rate)}</td>
                      <td />
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-5">
        <section aria-labelledby="ov-title" className="flex min-w-0 flex-[999_1_520px] flex-col gap-3">
          <h2 id="ov-title" className={h2}>
            Harga khusus
          </h2>
          <div className="overflow-hidden rounded-3xl bg-white">
            {overrides.length === 0 && <p className="px-[18px] py-4 text-nm-muted">Belum ada harga khusus.</p>}
            {overrides.map((o) => (
              <div key={o.override_id} className="flex flex-wrap justify-between gap-2.5 border-b border-[#ECE6DE] px-[18px] py-4">
                <span>
                  <strong>{o.label}</strong>
                  <br />
                  <span className="text-[14px] text-nm-muted">
                    {o.type_name}, {dateShortYear(o.date_from).split(', ')[1]} sampai {dateShortYear(o.date_to).split(', ')[1]}
                  </span>
                </span>
                <span className="font-bold whitespace-nowrap">{rupiah(o.nightly_rate)}/malam</span>
              </div>
            ))}
            <p className="px-[18px] py-3.5 text-[14px] text-nm-muted">
              Dua harga khusus untuk tipe yang sama tidak boleh tanggalnya bertumpuk. Database akan menolaknya.
            </p>
          </div>
        </section>

        {owner && (
          <ActionForm action={addOverride} className="flex flex-[1_1_340px] flex-col gap-3 rounded-3xl bg-nm-ink p-[22px] text-white">
            <h2 className="font-display text-[18px]">Tambah harga khusus</h2>
            <label className="flex flex-col gap-1 text-[14px]">
              Nama periode
              <input name="label" required placeholder="Misalnya Wisuda kampus" className={darkInput} />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1 text-[14px]">
                Dari
                <input name="from" type="date" required min={today} defaultValue={addDays(today, 7)} className={darkInput} />
              </label>
              <label className="flex flex-col gap-1 text-[14px]">
                Sampai
                <input name="to" type="date" required min={today} defaultValue={addDays(today, 8)} className={darkInput} />
              </label>
            </div>
            <label className="flex flex-col gap-1 text-[14px]">
              Tipe kamar
              <select name="type" className={`${darkInput} bg-[#2A2622]`}>
                {types.map((t) => (
                  <option key={t.type_id} value={t.type_id}>
                    {t.type_name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[14px]">
              Harga per malam
              <input name="rate" required inputMode="numeric" placeholder="Rp" className={darkInput} />
            </label>
            <button type="submit" className="btn min-h-[50px] cursor-pointer rounded-[14px] border-0 bg-nm-orange font-extrabold text-nm-ink">
              Simpan harga khusus
            </button>
          </ActionForm>
        )}
      </div>
    </>
  );
}
