import 'server-only';
import { join } from 'node:path';
import { Document, Font, Image as PdfImage, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer';
import QRCode from 'qrcode';
import { dateShortYear, phone, rupiah, time } from './format';
import type { Receipt } from './reservations';

// PDF bukti pemesanan (docs/RECEIPT.md, acuan design/receipt-sample.pdf). Font statis dari assets/fonts.
const FONTS = join(process.cwd(), 'assets', 'fonts');
Font.register({ family: 'Display', src: join(FONTS, 'Unbounded-800.ttf') });
Font.register({
  family: 'Jakarta',
  fonts: [
    { src: join(FONTS, 'Jakarta-400.ttf'), fontWeight: 400 },
    { src: join(FONTS, 'Jakarta-600.ttf'), fontWeight: 600 },
    { src: join(FONTS, 'Jakarta-800.ttf'), fontWeight: 800 },
  ],
});
Font.register({ family: 'Logo', src: join(FONTS, 'Fredoka-700.ttf') });
Font.register({ family: 'Mono', src: join(FONTS, 'Mono-700.ttf') });
Font.registerHyphenationCallback((word) => [word]);

const C = { ink: '#1E1B18', orange: '#EE8A3C', bata: '#B4531A', beton: '#F4F1EC', line: '#E2DCD3', muted: '#6B625A', soft: '#CFC7BD' };
const M = 40;

const s = StyleSheet.create({
  page: { fontFamily: 'Jakarta', fontSize: 10, color: C.ink, paddingBottom: 68 },
  band: { backgroundColor: C.ink, height: 116, paddingHorizontal: M, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { alignItems: 'flex-end' },
  logoNamu: { fontFamily: 'Logo', fontSize: 40, color: C.orange, lineHeight: 1 },
  logoSub: { fontFamily: 'Logo', fontSize: 12, color: C.orange, marginTop: 2, transform: 'skewX(-11deg)' },
  bandRight: { alignItems: 'flex-end', gap: 4 },
  title: { fontFamily: 'Display', fontSize: 17, color: '#FFFFFF' },
  bandMeta: { fontSize: 9.5, color: C.soft },
  card: { margin: M, marginTop: 18, marginBottom: 0, paddingVertical: 16, paddingHorizontal: 20, borderRadius: 16, backgroundColor: C.beton, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontWeight: 600, fontSize: 10, color: C.muted },
  code: { fontFamily: 'Mono', fontSize: 38, color: C.bata, letterSpacing: 1 },
  chip: { marginLeft: 14, paddingVertical: 5, paddingHorizontal: 12, borderRadius: 11, backgroundColor: '#FBE7D6', color: '#8A3E0F', fontWeight: 800, fontSize: 10 },
  hint: { fontSize: 9.5, color: C.muted },
  qrBox: { backgroundColor: '#FFFFFF', borderRadius: 10, padding: 6 },
  section: { marginHorizontal: M, marginTop: 16 },
  sectionTitle: { fontFamily: 'Display', fontSize: 11, paddingBottom: 7, borderBottomWidth: 1, borderBottomColor: C.line, marginBottom: 11, textTransform: 'uppercase' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 },
  field: { width: '33.33%', gap: 3 },
  fieldLabel: { fontWeight: 600, fontSize: 9, color: C.muted },
  fieldValue: { fontWeight: 800, fontSize: 12 },
  fieldSub: { fontSize: 9, color: C.muted },
  row: { flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  total: { marginTop: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, backgroundColor: C.ink, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  arrive: { marginHorizontal: M, marginTop: 14, padding: 16, borderRadius: 14, backgroundColor: C.beton, gap: 6 },
  bullet: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.orange },
  footer: { position: 'absolute', left: M, right: M, bottom: 28, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  footText: { fontSize: 8.5, color: C.muted, lineHeight: 1.5 },
});

const STATUS_LABEL: Record<string, string> = { Confirmed: 'LUNAS', CheckedIn: 'MENGINAP', CheckedOut: 'SELESAI' };
const NIGHT_LABEL: Record<string, string> = { Biasa: 'Malam biasa', 'Akhir pekan': 'Malam akhir pekan' };

function Field({ label, value, sub, width }: { label: string; value: string; sub?: string; width?: string }) {
  return (
    <View style={width ? [s.field, { width }] : s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      <Text style={s.fieldValue}>{value}</Text>
      {sub && <Text style={s.fieldSub}>{sub}</Text>}
    </View>
  );
}

function ReceiptDoc({ r, qr, issuedAt }: { r: Receipt; qr: string; issuedAt: Date }) {
  const paid = r.payments?.find((p) => p.kind === 'Kamar');
  return (
    <Document title={`Bukti pemesanan Namu Guesthouse ${r.booking_code}`} author="Namu Guesthouse" subject="Bukti pemesanan dan pembayaran">
      <Page size="A4" style={s.page}>
        <View style={s.band}>
          <View style={s.logo}>
            <Text style={s.logoNamu}>namu</Text>
            <Text style={s.logoSub}>guesthouse</Text>
          </View>
          <View style={s.bandRight}>
            <Text style={s.title}>BUKTI PEMESANAN</Text>
            <Text style={s.bandMeta}>
              Diterbitkan {dateShortYear(issuedAt)}, {time(issuedAt)} WIB
            </Text>
            <Text style={s.bandMeta}>Jl. Lasem No. 03, Oro-oro Dowo, Klojen, Malang</Text>
          </View>
        </View>

        <View style={s.card}>
          <View style={{ gap: 4 }}>
            <Text style={s.label}>Kode booking</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={s.code}>{r.booking_code}</Text>
              <Text style={s.chip}>{STATUS_LABEL[r.status] ?? r.status.toUpperCase()}</Text>
            </View>
            <Text style={s.hint}>Tunjukkan kode atau QR ini saat check-in.</Text>
            <Text style={s.hint}>
              {r.room.room_name ? `Kamar kamu: ${r.room.room_name}.` : 'Nomor kamar diberikan resepsionis saat kamu tiba.'}
            </Text>
          </View>
          <View style={s.qrBox}>
            <PdfImage src={qr} style={{ width: 78, height: 78 }} />
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Detail menginap</Text>
          <View style={s.grid}>
            <Field label="Tipe kamar" value={r.room.type_name} sub={`${r.room.bed_config}, ${r.room.size_m2} m²`} />
            <Field label="Check-in" value={dateShortYear(r.check_in)} sub="Mulai 14.00" />
            <Field label="Check-out" value={dateShortYear(r.check_out)} sub="Sebelum 12.00" />
            <Field label="Lama menginap" value={`${r.nights} malam`} />
            <Field label="Tamu" value={`${r.guests} dewasa`} />
            <Field label="Sarapan" value={`Termasuk, ${r.guests} orang`} />
            {r.room.room_name && <Field label="Nomor kamar" value={r.room.room_name} />}
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Pemesan</Text>
          <View style={s.grid}>
            <Field label="Nama" value={r.guest.name} width="30%" />
            <Field label="Email" value={r.guest.email} width="44%" />
            <Field label="WhatsApp" value={phone(r.guest.phone)} width="26%" />
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Rincian pembayaran</Text>
          {r.night_rates.map((n) => (
            <View key={n.night} style={s.row}>
              <Text style={{ width: '33.33%', fontWeight: 600, fontSize: 11 }}>{dateShortYear(n.night)}</Text>
              <Text style={{ flex: 1, color: C.muted }}>{NIGHT_LABEL[n.label] ?? n.label}</Text>
              <Text style={{ fontWeight: 600, fontSize: 11 }}>{rupiah(n.rate)}</Text>
            </View>
          ))}
          <View style={s.total}>
            <Text style={{ color: '#FFFFFF', fontWeight: 800, fontSize: 11 }}>Total dibayar</Text>
            <Text style={{ fontFamily: 'Display', fontSize: 16, color: C.orange }}>{rupiah(r.room_paid)}</Text>
          </View>
          {paid && (
            <Text style={{ marginTop: 8, fontSize: 9.5, color: C.muted }}>
              Metode: {paid.method} · Dibayar {dateShortYear(paid.paid_at)}, {time(paid.paid_at)} WIB · Ref. {paid.gateway_ref ?? '-'}
            </Text>
          )}
        </View>

        <View style={s.arrive} wrap={false}>
          <Text style={{ fontFamily: 'Display', fontSize: 10.5, marginBottom: 4 }}>SAAT TIBA</Text>
          {[
            'Bawa KTP sesuai nama pemesan.',
            'Siapkan deposit Rp 50.000, tunai atau debit. Dikembalikan saat check-out.',
            'Parkir mobil di gang depan, muat 4–5 mobil. Kabari kami jika membawa mobil.',
          ].map((t) => (
            <View key={t} style={s.bullet}>
              <View style={s.dot} />
              <Text>{t}</Text>
            </View>
          ))}
        </View>

        <View style={s.footer} fixed>
          <View>
            <Text style={s.footText}>Dokumen ini dibuat otomatis oleh sistem Namu Guesthouse dan sah tanpa tanda tangan.</Text>
            <Text style={s.footText}>
              Pertanyaan atau perubahan pesanan: WhatsApp {process.env.NEXT_PUBLIC_NAMU_WA ?? '[NOMOR WA NAMU]'} · Instagram @namu.guesthouse
            </Text>
          </View>
          <Text style={{ fontFamily: 'Logo', fontSize: 14, color: C.orange }}>namu</Text>
        </View>
      </Page>
    </Document>
  );
}

export async function renderReceipt(r: Receipt, issuedAt: Date) {
  const qr = await QRCode.toDataURL(`NAMU-${r.booking_code}`, { margin: 0, width: 312 });
  return renderToBuffer(<ReceiptDoc r={r} qr={qr} issuedAt={issuedAt} />);
}
