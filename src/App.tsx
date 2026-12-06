import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileBarChart,
  LogOut,
  Menu,
  MoreHorizontal,
  Pencil,
  Plus,
  Printer,
  Ruler,
  Scissors,
  Search,
  Settings,
  Shirt,
  Sparkles,
  Trash2,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";

type IconType = typeof Activity;
type PageKey =
  | "dashboard"
  | "pelanggan"
  | "ukuran"
  | "layanan"
  | "pesanan"
  | "pembayaran"
  | "pemasukan"
  | "pengeluaran"
  | "laporan"
  | "analisis";

type Row = Record<string, string>;

const navItems: { key: PageKey; label: string; icon: IconType }[] = [
  { key: "dashboard", label: "Dashboard", icon: BarChart3 },
  { key: "pelanggan", label: "Data Pelanggan", icon: Users },
  { key: "ukuran", label: "Data Ukuran", icon: Ruler },
  { key: "layanan", label: "Data Layanan", icon: Scissors },
  { key: "pesanan", label: "Data Pesanan", icon: ClipboardList },
  { key: "pembayaran", label: "Pembayaran", icon: CreditCard },
  { key: "pemasukan", label: "Pemasukan", icon: TrendingUp },
  { key: "pengeluaran", label: "Pengeluaran", icon: Wallet },
  { key: "laporan", label: "Laporan", icon: FileBarChart },
  { key: "analisis", label: "Analisis & Rekomendasi", icon: Sparkles },
];

const customers: Row[] = [
  { kode: "PLG-001", nama: "Siti Rahma", hp: "0812 3456 7890", alamat: "Jl. Melati No. 12", tanggal: "12 Mei 2025" },
  { kode: "PLG-002", nama: "Nadia Putri", hp: "0857 1122 3300", alamat: "Jl. Mawar No. 8", tanggal: "14 Mei 2025" },
  { kode: "PLG-003", nama: "Ibu Kartini", hp: "0813 9001 2255", alamat: "Komplek Griya Asri B2", tanggal: "17 Mei 2025" },
  { kode: "PLG-004", nama: "Rina Amelia", hp: "0821 7788 9900", alamat: "Jl. Kenanga No. 4", tanggal: "20 Mei 2025" },
  { kode: "PLG-005", nama: "Dewi Lestari", hp: "0819 5544 2211", alamat: "Jl. Flamboyan No. 21", tanggal: "23 Mei 2025" },
];

const sizes: Row[] = [
  { nama: "Siti Rahma", tanggal: "22 Mei 2025", dada: "92 cm", pinggang: "78 cm", pinggul: "96 cm", bahu: "38 cm", lengan: "56 cm", panjang: "104 cm" },
  { nama: "Nadia Putri", tanggal: "21 Mei 2025", dada: "88 cm", pinggang: "72 cm", pinggul: "92 cm", bahu: "36 cm", lengan: "54 cm", panjang: "98 cm" },
  { nama: "Ibu Kartini", tanggal: "18 Mei 2025", dada: "98 cm", pinggang: "84 cm", pinggul: "102 cm", bahu: "40 cm", lengan: "57 cm", panjang: "106 cm" },
  { nama: "Rina Amelia", tanggal: "15 Mei 2025", dada: "90 cm", pinggang: "74 cm", pinggul: "94 cm", bahu: "37 cm", lengan: "55 cm", panjang: "100 cm" },
];

const services: Row[] = [
  { nama: "Pembuatan Pakaian", deskripsi: "Pembuatan pakaian sesuai ukuran pelanggan", harga: "Rp250.000", status: "Aktif" },
  { nama: "Permak Celana", deskripsi: "Penyesuaian panjang atau ukuran celana", harga: "Rp45.000", status: "Aktif" },
  { nama: "Pengecilan Pakaian", deskripsi: "Penyesuaian ukuran badan pakaian", harga: "Rp60.000", status: "Aktif" },
  { nama: "Perbaikan Jahitan", deskripsi: "Perbaikan jahitan lepas atau rusak", harga: "Rp35.000", status: "Aktif" },
];

const orders: Row[] = [
  { kode: "ORD-0525-056", nama: "Siti Rahma", pesan: "24 Mei 2025", selesai: "31 Mei 2025", total: "Rp325.000", kerja: "Diproses", ambil: "Belum Diambil", bayar: "Lunas" },
  { kode: "ORD-0525-055", nama: "Nadia Putri", pesan: "23 Mei 2025", selesai: "29 Mei 2025", total: "Rp90.000", kerja: "Selesai", ambil: "Sudah Diambil", bayar: "Lunas" },
  { kode: "ORD-0525-054", nama: "Ibu Kartini", pesan: "22 Mei 2025", selesai: "30 Mei 2025", total: "Rp475.000", kerja: "Menunggu", ambil: "Belum Diambil", bayar: "Belum Bayar" },
  { kode: "ORD-0525-053", nama: "Rina Amelia", pesan: "21 Mei 2025", selesai: "28 Mei 2025", total: "Rp250.000", kerja: "Selesai", ambil: "Belum Diambil", bayar: "Lunas" },
];

const payments: Row[] = [
  { kode: "ORD-0525-056", nama: "Siti Rahma", total: "Rp325.000", tanggal: "24 Mei 2025", metode: "Transfer Bank", status: "Lunas" },
  { kode: "ORD-0525-055", nama: "Nadia Putri", total: "Rp90.000", tanggal: "23 Mei 2025", metode: "Tunai", status: "Lunas" },
  { kode: "ORD-0525-054", nama: "Ibu Kartini", total: "Rp475.000", tanggal: "—", metode: "—", status: "Belum Bayar" },
  { kode: "ORD-0525-053", nama: "Rina Amelia", total: "Rp250.000", tanggal: "21 Mei 2025", metode: "QRIS", status: "Lunas" },
];

const incomes: Row[] = [
  { tanggal: "24 Mei 2025", sumber: "ORD-0525-056", deskripsi: "Pembuatan kebaya Siti Rahma", nominal: "Rp325.000" },
  { tanggal: "23 Mei 2025", sumber: "ORD-0525-055", deskripsi: "Permak 2 celana Nadia Putri", nominal: "Rp90.000" },
  { tanggal: "21 Mei 2025", sumber: "ORD-0525-053", deskripsi: "Pembuatan dress Rina Amelia", nominal: "Rp250.000" },
  { tanggal: "18 Mei 2025", sumber: "ORD-0525-049", deskripsi: "Pembuatan seragam keluarga", nominal: "Rp720.000" },
];

const expenses: Row[] = [
  { tanggal: "24 Mei 2025", kategori: "Bahan", deskripsi: "Benang jahit dan resleting", nominal: "Rp87.000" },
  { tanggal: "19 Mei 2025", kategori: "Operasional", deskripsi: "Servis mesin jahit", nominal: "Rp125.000" },
  { tanggal: "15 Mei 2025", kategori: "Perlengkapan", deskripsi: "Kertas pola dan kapur jahit", nominal: "Rp55.000" },
];

const configs: Partial<Record<PageKey, { title: string; desc: string; button: string; columns: [string, string][]; rows: Row[] }>> = {
  pelanggan: { title: "Data Pelanggan", desc: "Kelola informasi dan riwayat pelanggan AYA Tailor.", button: "Tambah Pelanggan", columns: [["kode", "Kode Pelanggan"], ["nama", "Nama"], ["hp", "Nomor HP"], ["alamat", "Alamat"], ["tanggal", "Tanggal Dibuat"]], rows: customers },
  ukuran: { title: "Data Ukuran Pakaian", desc: "Simpan ukuran pakaian setiap pelanggan secara terstruktur.", button: "Tambah Ukuran", columns: [["nama", "Nama Pelanggan"], ["tanggal", "Tanggal Pengukuran"], ["dada", "Lingkar Dada"], ["pinggang", "Lingkar Pinggang"], ["pinggul", "Lingkar Pinggul"], ["bahu", "Bahu"], ["lengan", "Panjang Lengan"], ["panjang", "Panjang Pakaian"]], rows: sizes },
  layanan: { title: "Data Layanan", desc: "Atur jenis layanan jahit, harga standar, dan ketersediaannya.", button: "Tambah Layanan", columns: [["nama", "Nama Layanan"], ["deskripsi", "Deskripsi"], ["harga", "Harga Default"], ["status", "Status"]], rows: services },
  pembayaran: { title: "Pembayaran", desc: "Pantau pembayaran penuh untuk setiap pesanan pelanggan.", button: "Perbarui Pembayaran", columns: [["kode", "Kode Pesanan"], ["nama", "Nama Pelanggan"], ["total", "Total Pembayaran"], ["tanggal", "Tanggal Pembayaran"], ["metode", "Metode"], ["status", "Status Pembayaran"]], rows: payments },
  pemasukan: { title: "Pemasukan", desc: "Catat dan pantau seluruh pemasukan usaha.", button: "Tambah Pemasukan", columns: [["tanggal", "Tanggal"], ["sumber", "Sumber Pemasukan"], ["deskripsi", "Deskripsi"], ["nominal", "Nominal"]], rows: incomes },
  pengeluaran: { title: "Pengeluaran", desc: "Kelola biaya operasional dan pengeluaran usaha.", button: "Tambah Pengeluaran", columns: [["tanggal", "Tanggal"], ["kategori", "Kategori"], ["deskripsi", "Deskripsi"], ["nominal", "Nominal"]], rows: expenses },
};

function BrandSymbol({ size = 22 }: { size?: number }) {
  return <svg className="brand-symbol" width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M6.5 25.5 14.1 7.8c.7-1.6 2.9-1.6 3.6 0l7.8 17.7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M10.7 20.2h11.1" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M20.4 8.2c3.2 1.2 4.4 3.2 3.4 5.1-.9 1.8-3.5 2.3-5.4 1.3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeDasharray="1.2 2.8" />
  </svg>;
}
function Badge({ children }: { children: string }) {
  const tone = children.includes("Lunas") || children.includes("Selesai") || children === "Aktif" || children.includes("Sudah")
    ? "green"
    : children.includes("Diproses")
      ? "blue"
      : children.includes("Batal")
        ? "red"
        : "amber";
  return <span className={`badge badge-${tone}`}><span />{children}</span>;
}

function Button({ children, icon: Icon, secondary = false, onClick }: { children: React.ReactNode; icon?: IconType; secondary?: boolean; onClick?: () => void }) {
  return <button className={secondary ? "btn btn-secondary" : "btn btn-primary"} onClick={onClick}>{Icon && <Icon size={16} />}{children}</button>;
}

function StatCard({ label, value, icon: Icon, change, tone = "navy" }: { label: string; value: string; icon: IconType; change?: string; tone?: string }) {
  return (
    <div className="glass-card stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={21} /></div>
      <div className="stat-copy"><span>{label}</span><strong>{value}</strong>{change && <small><ArrowUpRight size={13} />{change} dari bulan lalu</small>}</div>
    </div>
  );
}

function LineChart({ dual = false }: { dual?: boolean }) {
  return (
    <div className="chart-wrap">
      <div className="chart-y"><span>1,2 jt</span><span>900 rb</span><span>600 rb</span><span>300 rb</span><span>0</span></div>
      <svg viewBox="0 0 700 220" preserveAspectRatio="none" aria-label="Grafik data usaha">
        <defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#3b82f6" stopOpacity=".22" /><stop offset="1" stopColor="#3b82f6" stopOpacity="0" /></linearGradient></defs>
        {[20, 65, 110, 155, 200].map((y) => <line key={y} x1="0" x2="700" y1={y} y2={y} stroke="#dce5ef" strokeDasharray="4 6" />)}
        <path d="M0 175 C55 150 78 165 120 128 S205 92 250 125 S320 145 370 88 S455 64 500 84 S590 112 700 38 L700 220 L0 220Z" fill="url(#area)" />
        <path d="M0 175 C55 150 78 165 120 128 S205 92 250 125 S320 145 370 88 S455 64 500 84 S590 112 700 38" fill="none" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
        {dual && <path d="M0 196 C80 180 95 185 145 169 S230 190 290 158 S370 174 425 145 S530 169 700 126" fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" strokeDasharray="7 6" />}
      </svg>
      <div className="chart-x"><span>1 Mei</span><span>6 Mei</span><span>12 Mei</span><span>18 Mei</span><span>24 Mei</span><span>30 Mei</span></div>
    </div>
  );
}

function PanelTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return <div className="panel-title"><div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

function PeriodPicker() {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState("Bulan ini");
  const [custom, setCustom] = useState(false);
  const [startDate, setStartDate] = useState("2025-05-01");
  const [endDate, setEndDate] = useState("2025-05-31");
  const customLabel = startDate && endDate
    ? `${new Date(`${startDate}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} – ${new Date(`${endDate}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`
    : "Pilih rentang tanggal";
  const choose = (value: string) => {
    setPeriod(value);
    setCustom(value === "Rentang kustom");
    if (value !== "Rentang kustom") setOpen(false);
  };
  return <div className="period-picker">
    <button className="dashboard-month" type="button" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
      <CalendarDays size={17} aria-hidden="true" /><span>{custom ? customLabel : period}</span><ChevronDown size={15} aria-hidden="true" />
    </button>
    {open && <div className="period-popover" role="dialog" aria-label="Pilih periode laporan">
      <p>Periode laporan</p>
      <div className="period-options">{["Bulan ini", "Tahun ini", "7 hari terakhir", "Rentang kustom"].map((value) => <button type="button" key={value} className={period === value ? "selected" : ""} onClick={() => choose(value)}>{value}</button>)}</div>
      {custom && <div className="period-dates"><label>Mulai<input type="date" value={startDate} max={endDate} onChange={(event) => setStartDate(event.target.value)} /></label><label>Sampai<input type="date" value={endDate} min={startDate} onChange={(event) => setEndDate(event.target.value)} /></label><button type="button" className="period-apply" onClick={() => setOpen(false)}>Terapkan</button></div>}
    </div>}
  </div>;
}

function Dashboard({ goTo }: { goTo: (page: PageKey) => void }) {
  return (
    <>
      <div className="welcome-row">
        <div><p className="eyebrow">SENIN, 26 MEI 2025</p><h1>Selamat pagi, Ibu Aya</h1><p>Berikut ringkasan aktivitas AYA Tailor hari ini.</p></div>
        <PeriodPicker />
      </div>
      <div className="stat-grid">
        <StatCard label="Total Pesanan" value="56" icon={ClipboardList} change="12%" />
        <StatCard label="Total Pelanggan" value="47" icon={Users} change="8%" tone="teal" />
        <StatCard label="Total Pendapatan" value="Rp3.425.000" icon={TrendingUp} change="18%" tone="blue" />
        <StatCard label="Total Pengeluaran" value="Rp267.000" icon={Wallet} tone="amber" />
      </div>
      <div className="dashboard-grid">
        <div className="glass-card chart-panel">
          <PanelTitle title="Tren Pendapatan" subtitle="Pemasukan dan pengeluaran bulan Mei" action={<div className="legend"><span className="income" />Pemasukan <span className="expense" />Pengeluaran</div>} />
          <LineChart dual />
        </div>
        <div className="glass-card status-panel">
          <PanelTitle title="Status Pesanan" subtitle="Total 56 pesanan" />
          <div className="donut"><div><strong>56</strong><span>Pesanan</span></div></div>
          <div className="status-list">
            {[["Menunggu", "12", "amber"], ["Diproses", "18", "blue"], ["Selesai", "24", "green"], ["Dibatalkan", "2", "slate"]].map(([l, v, c]) => <div key={l}><span><i className={c} />{l}</span><strong>{v}</strong></div>)}
          </div>
        </div>
      </div>
      <div className="dashboard-grid lower">
        <div className="glass-card table-panel">
          <PanelTitle title="Pesanan Terbaru" subtitle="Pesanan yang baru saja masuk" action={<button className="link-button" onClick={() => goTo("pesanan")}>Lihat semua <ChevronRight size={15} /></button>} />
          <div className="table-scroll" role="region" aria-label="Pesanan terbaru" tabIndex={0}><table><thead><tr><th>Kode</th><th>Pelanggan</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>{orders.slice(0, 4).map((r) => <tr key={r.kode}><td className="code">{r.kode}</td><td><b>{r.nama}</b></td><td>{r.total}</td><td><Badge>{r.kerja}</Badge></td></tr>)}</tbody></table></div>
        </div>
        <div className="glass-card activity-panel">
          <PanelTitle title="Aktivitas Usaha" subtitle="Pembaruan terkini" />
          <div className="timeline">
            {[["Pembayaran diterima", "Siti Rahma • Rp325.000", "12 menit lalu", Check], ["Pesanan baru dibuat", "ORD-0525-056 • Kebaya", "1 jam lalu", Plus], ["Status pesanan diperbarui", "Pesanan Nadia telah selesai", "3 jam lalu", Activity]].map(([t, s, tm, I]: any) => <div className="timeline-item" key={t}><span><I size={15} /></span><div><b>{t}</b><p>{s}</p><small>{tm}</small></div></div>)}
          </div>
        </div>
      </div>
    </>
  );
}

function ActionMenu({ onDetail, onEdit, onDelete }: { onDetail: () => void; onEdit: () => void; onDelete: () => void }) {
  return <div className="actions"><button type="button" aria-label="Lihat detail" title="Detail" onClick={onDetail}><Eye size={16} /></button><button type="button" aria-label="Edit data" title="Edit" onClick={onEdit}><Pencil size={16} /></button><button type="button" className="danger" aria-label="Hapus data" title="Hapus" onClick={onDelete}><Trash2 size={16} /></button></div>;
}

function Modal({ title, detail, onClose, onSave, children }: { title: string; detail?: boolean; onClose: () => void; onSave?: () => void; children: React.ReactNode }) {
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal" onMouseDown={(e) => e.stopPropagation()}>
    <div className="modal-head"><div><p className="eyebrow">{detail ? "DETAIL DATA" : "FORMULIR AYWISE"}</p><h2>{title}</h2></div><button type="button" aria-label="Tutup dialog" onClick={onClose}><X size={20} /></button></div>
    <div className="modal-body">{children}</div>
    <div className="modal-foot"><Button secondary onClick={onClose}>{detail ? "Tutup" : "Batal"}</Button>{!detail && <Button onClick={onSave} icon={Check}>Simpan Perubahan</Button>}</div>
  </div></div>;
}

function FormFields({ page }: { page: PageKey }) {
  const fields: Record<string, [string, string][]> = {
    pelanggan: [["Nama pelanggan", "Contoh: Siti Rahma"], ["Nomor HP", "08xx xxxx xxxx"], ["Alamat", "Alamat lengkap"], ["Catatan", "Catatan tambahan"]],
    ukuran: [["Pilih pelanggan", "Siti Rahma"], ["Tanggal pengukuran", "26/05/2025"], ["Lingkar dada (cm)", "0"], ["Lingkar pinggang (cm)", "0"], ["Lingkar pinggul (cm)", "0"], ["Bahu (cm)", "0"], ["Panjang lengan (cm)", "0"], ["Panjang pakaian (cm)", "0"]],
    layanan: [["Nama layanan", "Nama layanan"], ["Deskripsi", "Deskripsi layanan"], ["Harga default", "Rp0"], ["Status", "Aktif"]],
    pembayaran: [["Kode pesanan", "ORD-0525-000"], ["Nama pelanggan", "Pilih pelanggan"], ["Total pembayaran", "Rp0"], ["Metode pembayaran", "Tunai / Transfer / QRIS"], ["Status pembayaran", "Belum Bayar"]],
    pemasukan: [["Tanggal", "26/05/2025"], ["Sumber pemasukan", "Kode pesanan / lainnya"], ["Deskripsi", "Keterangan pemasukan"], ["Nominal", "Rp0"]],
    pengeluaran: [["Tanggal", "26/05/2025"], ["Kategori", "Bahan / Operasional / Perlengkapan"], ["Deskripsi", "Keterangan pengeluaran"], ["Nominal", "Rp0"]],
  };
  return <div className="form-grid">{(fields[page] || []).map(([label, placeholder], i) => <label className={label === "Catatan" || label === "Alamat" || label === "Deskripsi" ? "span-2" : ""} key={label}><span>{label}</span>{label.includes("Catatan") || label === "Alamat" || label === "Deskripsi" ? <textarea placeholder={placeholder} /> : <input placeholder={placeholder} type={label.includes("Tanggal") ? "date" : "text"} defaultValue={label === "Status" ? placeholder : ""} />}{i === 0 && page === "ukuran" && <small>Pilih pelanggan agar ukuran tersimpan pada profil yang benar.</small>}</label>)}</div>;
}

type CustomDropdownProps = {
  label: string;
  options: string[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  disabledOptions?: string[];
  className?: string;
};

function CustomDropdown({ label, options, value, defaultValue, onChange, disabledOptions = [], className = "" }: CustomDropdownProps) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(value ?? defaultValue ?? options[0] ?? "");
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (value !== undefined) setSelected(value); }, [value]);
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);
  const choose = (option: string) => { setSelected(option); onChange?.(option); setOpen(false); };
  return <div className={`custom-dropdown ${className}`} ref={rootRef}>
    <button type="button" className="custom-dropdown-trigger" aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((wasOpen) => !wasOpen)} onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}><span>{selected}</span><ChevronDown size={15} aria-hidden="true" /></button>
    {open && <div className="custom-dropdown-menu" role="listbox" aria-label={label}>{options.map((option) => <button type="button" role="option" aria-selected={selected === option} disabled={disabledOptions.includes(option)} className={selected === option ? "selected" : ""} key={option} onClick={() => choose(option)}>{option}{selected === option && <Check size={15} />}</button>)}</div>}
  </div>;
}
function PageJump({ page, pageCount, onPageChange }: { page: number; pageCount: number; onPageChange: (page: number) => void }) {
  const [draft, setDraft] = useState(String(page));
  const commit = () => {
    const requestedPage = Number(draft);
    if (!Number.isFinite(requestedPage)) { setDraft(String(page)); return; }
    const nextPage = Math.min(pageCount, Math.max(1, Math.floor(requestedPage)));
    setDraft(String(nextPage));
    onPageChange(nextPage);
  };
  return <label className="page-jump">Ke halaman<input aria-label="Nomor halaman" type="number" min={1} max={pageCount} value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={commit} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} /><span>dari {pageCount}</span></label>;
}
function DataPage({ page, notify }: { page: PageKey; notify: (s: string) => void }) {
  const config = configs[page]!;
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [modal, setModal] = useState<null | { type: "add" | "edit" | "detail"; row?: Row }>(null);
  const [deleteRow, setDeleteRow] = useState<Row | null>(null);
  const [rows, setRows] = useState(config.rows);
  const filtered = rows.filter((r) => Object.values(r).join(" ").toLowerCase().includes(query.toLowerCase()));
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const total = page === "pemasukan" ? "Rp3.425.000" : page === "pengeluaran" ? "Rp267.000" : null;
  const remove = () => { setRows((old) => old.filter((r) => r !== deleteRow)); setDeleteRow(null); notify("Data berhasil dihapus"); };
  return <>
    <div className="page-heading"><div><h1>{config.title}</h1><p>{config.desc}</p></div><Button icon={Plus} onClick={() => setModal({ type: "add" })}>{config.button}</Button></div>
    {total && <div className="finance-overview"><StatCard label={page === "pemasukan" ? "Total Pemasukan Bulan Ini" : "Total Pengeluaran Bulan Ini"} value={total} icon={page === "pemasukan" ? ArrowUpRight : ArrowDownRight} tone={page === "pemasukan" ? "teal" : "amber"} change={page === "pemasukan" ? "18%" : undefined} /><div className="glass-card mini-chart"><PanelTitle title={`Grafik ${config.title}`} subtitle="Pergerakan selama bulan Mei" /><LineChart /></div></div>}
    <div className="glass-card data-panel">
      <div className="table-tools"><div className="search-box"><Search size={17} /><input value={query} onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }} placeholder={`Cari ${config.title.toLowerCase()}...`} /></div><div className="filter-group"><div className="filter-dropdown-with-icon"><CalendarDays size={16} /><CustomDropdown label="Periode data" defaultValue="Bulan Ini" options={["Bulan Ini", "Bulan Lalu", "Tahun Ini"]} /></div><button className="icon-button" aria-label="Opsi tabel"><MoreHorizontal size={18} /></button></div></div>
      <div className="table-scroll" role="region" aria-label={`Tabel ${config.title}`} tabIndex={0}><table><thead><tr>{config.columns.map(([, label]) => <th key={label}>{label}</th>)}<th>Aksi</th></tr></thead>
        <tbody>{pageRows.map((row, idx) => <tr key={idx}>{config.columns.map(([key]) => <td key={key} className={key === "kode" ? "code" : ""}>{["status"].includes(key) ? <Badge>{row[key]}</Badge> : key === "nama" ? <div className="person-cell"><span>{row[key].charAt(0)}</span><b>{row[key]}</b></div> : row[key]}</td>)}<td><ActionMenu onDetail={() => setModal({ type: "detail", row })} onEdit={() => setModal({ type: "edit", row })} onDelete={() => setDeleteRow(row)} /></td></tr>)}</tbody></table>
        {!filtered.length && <div className="empty-state"><span><Search size={19} /></span><b>Data tidak ditemukan</b><p>Coba kata kunci lain atau hapus pencarian.</p></div>}</div>
      <div className="pagination"><span>Menampilkan {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filtered.length)} dari {filtered.length} data</span><div className="pagination-controls"><button aria-label="Halaman sebelumnya" disabled={currentPage <= 1} onClick={() => setCurrentPage(currentPage - 1)}><ChevronLeft size={15} /></button><PageJump key={currentPage} page={currentPage} pageCount={pageCount} onPageChange={setCurrentPage} /><button aria-label="Halaman berikutnya" disabled={currentPage >= pageCount} onClick={() => setCurrentPage(currentPage + 1)}><ChevronRight size={15} /></button></div></div>
    </div>
    {modal && <Modal title={`${modal.type === "add" ? "Tambah" : modal.type === "edit" ? "Edit" : "Detail"} ${config.title.replace("Data ", "")}`} detail={modal.type === "detail"} onClose={() => setModal(null)} onSave={() => { setModal(null); notify("Perubahan berhasil disimpan"); }}>
      {modal.type === "detail" ? <div className="detail-list">{Object.entries(modal.row || {}).map(([k, v]) => <div key={k}><span>{k.replace(/^\w/, (c) => c.toUpperCase())}</span><b>{v}</b></div>)}</div> : <FormFields page={page} />}
    </Modal>}
    {deleteRow && <Modal title="Hapus data ini?" onClose={() => setDeleteRow(null)} onSave={remove}><div className="confirm-box"><span><Trash2 size={22} /></span><p>Data yang telah dihapus tidak dapat dikembalikan. Pastikan data yang dipilih sudah benar.</p></div></Modal>}
  </>;
}

function OrdersPage({ notify }: { notify: (s: string) => void }) {
  const [currentPage, setCurrentPage] = useState(1);
  const orderPageCount = Math.ceil(56 / 10);
  const [modal, setModal] = useState<null | "add" | "detail" | "status" | "label">(null);
  const [selected, setSelected] = useState(orders[0]);
  const open = (type: "detail" | "status", row: Row) => { setSelected(row); setModal(type); };
  return <>
    <div className="page-heading"><div><h1>Data Pesanan</h1><p>Kelola seluruh pesanan dan status pengerjaan AYA Tailor.</p></div><Button icon={Plus} onClick={() => setModal("add")}>Tambah Pesanan</Button></div>
    <div className="order-stats">
      <StatCard label="Total Pesanan" value="56" icon={ClipboardList} />
      <StatCard label="Pesanan Menunggu" value="12" icon={CalendarDays} tone="amber" />
      <StatCard label="Sedang Diproses" value="18" icon={Activity} tone="blue" />
      <StatCard label="Pesanan Selesai" value="24" icon={Check} tone="teal" />
    </div>
    <div className="glass-card data-panel">
      <div className="table-tools"><div className="search-box"><Search size={17} /><input placeholder="Cari kode atau pelanggan..." /></div><div className="filter-group"><CustomDropdown label="Filter status pesanan" defaultValue="Semua Status" options={["Semua Status", "Menunggu", "Diproses", "Selesai", "Dibatalkan"]} /><div className="filter-dropdown-with-icon"><CalendarDays size={16} /><CustomDropdown label="Periode pesanan" defaultValue="Bulan Ini" options={["Bulan Ini", "Bulan Lalu", "Tahun Ini"]} /></div></div></div>
      <div className="table-scroll" role="region" aria-label="Tabel pesanan" tabIndex={0}><table><thead><tr><th>Kode Pesanan</th><th>Pelanggan</th><th>Tanggal Pesanan</th><th>Tanggal Selesai</th><th>Total Biaya</th><th>Pengerjaan</th><th>Pengambilan</th><th>Pembayaran</th><th>Aksi</th></tr></thead>
        <tbody>{orders.map((r) => <tr key={r.kode}><td className="code">{r.kode}</td><td><b>{r.nama}</b></td><td>{r.pesan}</td><td>{r.selesai}</td><td><b>{r.total}</b></td><td><button className="clean" onClick={() => open("status", r)}><Badge>{r.kerja}</Badge></button></td><td><Badge>{r.ambil}</Badge></td><td><Badge>{r.bayar}</Badge></td><td><div className="actions"><button onClick={() => open("detail", r)}><Eye size={16} /></button><button onClick={() => { setSelected(r); setModal("add"); }}><Pencil size={16} /></button><button className="danger"><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Menampilkan {(currentPage - 1) * 10 + 1}–{Math.min(currentPage * 10, 56)} dari 56 pesanan</span><div className="pagination-controls"><button aria-label="Halaman sebelumnya" disabled={currentPage <= 1} onClick={() => setCurrentPage(currentPage - 1)}><ChevronLeft size={15} /></button><PageJump key={currentPage} page={currentPage} pageCount={orderPageCount} onPageChange={setCurrentPage} /><button aria-label="Halaman berikutnya" disabled={currentPage >= orderPageCount} onClick={() => setCurrentPage(currentPage + 1)}><ChevronRight size={15} /></button></div></div>
    </div>
    {modal === "add" && <Modal title="Form Pesanan" onClose={() => setModal(null)} onSave={() => { setModal(null); notify("Pesanan berhasil disimpan"); }}><div className="form-grid">
      {[["Pilih pelanggan", "Siti Rahma"], ["Pilih layanan", "Pembuatan Pakaian"], ["Nama pakaian", "Kebaya modern"], ["Jumlah", "1"], ["Tanggal pemesanan", "26/05/2025"], ["Tanggal selesai", "02/06/2025"], ["Harga satuan", "Rp250.000"], ["Subtotal", "Rp250.000"], ["Deskripsi pekerjaan", "Detail model dan kebutuhan pelanggan"], ["Catatan", "Catatan khusus"]].map(([l, p]) => <label className={l.includes("Deskripsi") || l === "Catatan" ? "span-2" : ""} key={l}><span>{l}</span>{l.includes("Deskripsi") || l === "Catatan" ? <textarea placeholder={p} /> : <input placeholder={p} />}</label>)}
      <div className="order-total span-2"><span>Total Biaya</span><strong>Rp250.000</strong></div>
    </div></Modal>}
    {modal === "detail" && <Modal title="Detail Pesanan" detail onClose={() => setModal(null)}><div className="order-detail-head"><div><p>Kode Pesanan</p><strong>{selected.kode}</strong></div><Button icon={Printer} secondary onClick={() => setModal("label")}>Cetak Label</Button></div><div className="detail-list"><div><span>Pelanggan</span><b>{selected.nama}</b></div><div><span>Nama Pakaian</span><b>Kebaya Modern</b></div><div><span>Layanan</span><b>Pembuatan Pakaian</b></div><div><span>Total Biaya</span><b>{selected.total}</b></div><div><span>Pengerjaan</span><Badge>{selected.kerja}</Badge></div><div><span>Pembayaran</span><Badge>{selected.bayar}</Badge></div></div></Modal>}
    {modal === "status" && <Modal title="Perbarui Status Pesanan" onClose={() => setModal(null)} onSave={() => { setModal(null); notify("Status pesanan berhasil diperbarui"); }}><div className="form-grid"><label><span>Status pengerjaan</span><CustomDropdown label="Status pengerjaan" defaultValue={selected.kerja} options={["Menunggu", "Diproses", "Selesai", "Dibatalkan"]} /></label><label><span>Status pengambilan</span><CustomDropdown label="Status pengambilan" defaultValue={selected.ambil} options={["Belum Diambil", "Sudah Diambil"]} disabledOptions={selected.kerja !== "Selesai" || selected.bayar !== "Lunas" ? ["Sudah Diambil"] : []} /></label></div><div className="info-callout"><Activity size={18} /><p>Pesanan hanya dapat ditandai <b>Sudah Diambil</b> jika pengerjaan sudah selesai dan pembayaran sudah lunas.</p></div></Modal>}
    {modal === "label" && <LabelModal order={selected} onClose={() => setModal(null)} notify={notify} />}
  </>;
}

function LabelModal({ order, onClose, notify }: { order: Row; onClose: () => void; notify: (s: string) => void }) {
  return <div className="modal-backdrop"><div className="modal label-modal"><div className="modal-head"><div><p className="eyebrow">PREVIEW THERMAL</p><h2>Label Identitas Pakaian</h2></div><button type="button" aria-label="Tutup preview label" onClick={onClose}><X size={20} /></button></div><div className="label-stage">
    <div className="thermal-label"><div className="thermal-brand"><BrandSymbol size={22} /><div><strong>AYA TAILOR</strong><span>IDENTITAS PAKAIAN</span></div></div><div className="thermal-code">{order.kode}</div><dl><div><dt>Pelanggan</dt><dd>{order.nama}</dd></div><div><dt>Pakaian</dt><dd>Kebaya Modern</dd></div><div><dt>Layanan</dt><dd>Pembuatan Pakaian</dd></div><div><dt>Tgl. Pesanan</dt><dd>{order.pesan}</dd></div></dl><p className="thermal-note">Simpan label ini bersama pakaian</p></div>
  </div><div className="modal-foot"><Button secondary onClick={onClose} icon={Eye}>Preview Label</Button><Button icon={Printer} onClick={() => notify("Label siap dikirim ke printer thermal")}>Cetak Label</Button></div></div></div>;
}

function ReportsPage() {
  return <>
    <div className="page-heading"><div><h1>Laporan Usaha</h1><p>Ringkasan kinerja operasional dan keuangan AYA Tailor.</p></div><div className="heading-actions"><Button secondary icon={Printer}>Cetak Laporan</Button><Button icon={Download}>Export PDF</Button></div></div>
    <div className="glass-card report-filter"><div><label>Periode Laporan</label><CustomDropdown label="Periode laporan" defaultValue="Bulanan" options={["Bulanan", "Tahunan"]} /></div><div><label>Bulan</label><CustomDropdown label="Bulan laporan" defaultValue="Mei" options={["Mei"]} /></div><div><label>Tahun</label><CustomDropdown label="Tahun laporan" defaultValue="2025" options={["2025"]} /></div><Button icon={Search}>Tampilkan</Button></div>
    <div className="stat-grid"><StatCard label="Jumlah Pesanan" value="56" icon={ClipboardList} change="12%" /><StatCard label="Total Pelanggan" value="47" icon={Users} change="8%" tone="teal" /><StatCard label="Total Pendapatan" value="Rp3.425.000" icon={TrendingUp} change="18%" tone="blue" /><StatCard label="Total Pengeluaran" value="Rp267.000" icon={Wallet} tone="amber" /></div>
    <div className="dashboard-grid report-charts"><div className="glass-card chart-panel"><PanelTitle title="Grafik Jumlah Pesanan" subtitle="Perkembangan pesanan selama Mei 2025" /><LineChart /></div><div className="glass-card chart-panel"><PanelTitle title="Arus Keuangan" subtitle="Perbandingan pemasukan dan pengeluaran" /><LineChart dual /></div></div>
    <div className="glass-card table-panel"><PanelTitle title="Ringkasan Transaksi" subtitle="Transaksi terbaru pada periode terpilih" /><div className="table-scroll" role="region" aria-label="Ringkasan transaksi" tabIndex={0}><table><thead><tr><th>Tanggal</th><th>Referensi</th><th>Keterangan</th><th>Jenis</th><th>Nominal</th></tr></thead><tbody>{[...incomes.slice(0, 3), ...expenses.slice(0, 2)].map((r, i) => <tr key={i}><td>{r.tanggal}</td><td className="code">{r.sumber || "EXP-00" + (i + 1)}</td><td>{r.deskripsi}</td><td><Badge>{r.sumber ? "Pemasukan" : "Pengeluaran"}</Badge></td><td><b>{r.nominal}</b></td></tr>)}</tbody></table></div></div>
  </>;
}

function MembershipChart() {
  return <div className="membership"><svg viewBox="0 0 700 220" preserveAspectRatio="none"><line x1="0" x2="700" y1="195" y2="195" stroke="#94a3b8" /><line x1="0" x2="0" y1="15" y2="195" stroke="#94a3b8" /><path d="M0 20 L0 20 L210 195" fill="none" stroke="#f59e0b" strokeWidth="4" /><path d="M120 195 L340 20 L560 195" fill="none" stroke="#3b82f6" strokeWidth="4" /><path d="M450 195 L680 20 L700 20" fill="none" stroke="#0f766e" strokeWidth="4" /><line x1="390" x2="390" y1="38" y2="195" stroke="#172554" strokeDasharray="5 5" strokeWidth="2" /><circle cx="390" cy="58" r="6" fill="#172554" /></svg><div className="membership-labels"><span>Rendah</span><span>Sedang</span><span>Tinggi</span></div></div>;
}

function AnalysisPage() {
  const [period, setPeriod] = useState("Mei 2025");
  const hasData = period === "Mei 2025";
  return <>
    <div className="analysis-hero"><div><span className="ai-icon"><Sparkles size={22} /></span><div><p className="eyebrow">REKOMENDASI OTOMATIS</p><h1>Analisis Kondisi Usaha</h1><p>Ringkasan dan rekomendasi mengikuti data usaha pada periode yang dipilih.</p></div></div><span className="dummy-badge">Diperbarui dari data usaha</span></div>
    <div className="analysis-input glass-card analysis-period-card"><div className="analysis-period-heading"><div><p className="eyebrow">PERIODE ANALISIS</p><h2>Pilih bulan laporan</h2><p>Hasil analisis akan diperbarui otomatis.</p></div><label className="analysis-period-select"><span className="sr-only">Periode analisis</span><CalendarDays size={17} /><CustomDropdown label="Periode analisis" className="analysis-period-dropdown" value={period} onChange={setPeriod} options={["Mei 2025", "April 2025"]} /></label></div>
      {hasData ? <div className="analysis-period-metrics"><div><span>Jumlah Pesanan</span><strong>56</strong><small>pesanan pada Mei 2025</small></div><div><span>Total Pendapatan</span><strong>Rp3.425.000</strong><small>pendapatan pada Mei 2025</small></div><div><span>Perubahan dari bulan lalu</span><strong className="analysis-growth"><ArrowUpRight size={17} /> 12% pesanan · 18% pendapatan</strong><small>Dibandingkan dengan bulan sebelumnya</small></div></div> : <div className="analysis-no-data"><span><CalendarDays size={18} /></span><div><b>Data April 2025 belum tersedia</b><p>Rekomendasi akan muncul otomatis setelah data usaha periode ini tersedia.</p></div></div>}
    </div>
    {hasData ? <>
      <div className="analysis-grid">
        <div className="glass-card membership-panel"><PanelTitle title="Fungsi Keanggotaan" subtitle="Kategori berdasarkan jumlah pesanan" action={<div className="legend fuzzy"><span className="low" />Rendah <span className="medium" />Sedang <span className="high" />Tinggi</div>} /><MembershipChart /></div>
        <div className="glass-card fuzzy-summary"><PanelTitle title="Ringkasan Fuzzifikasi" subtitle="Hasil perhitungan otomatis untuk Mei 2025" /><div className="fuzzy-bars">{[["Jumlah Pesanan", "Rendah", "0,00", 2], ["Jumlah Pesanan", "Sedang", "0,64", 64], ["Jumlah Pesanan", "Tinggi", "0,36", 36], ["Pendapatan", "Rendah", "0,00", 2], ["Pendapatan", "Sedang", "0,72", 72], ["Pendapatan", "Tinggi", "0,28", 28]].map(([a, b, v, w]) => <div key={a + b}><span>{a} • <b>{b}</b></span><div><i style={{ width: `${w}%` }} /></div><strong>{v}</strong></div>)}</div></div>
      </div>
      <div className="analysis-grid lower-analysis">
        <div className="glass-card rule-panel"><PanelTitle title="Komposisi Aturan" subtitle="Rule base yang digunakan dalam inferensi" /><div className="rule-table-wrap" role="region" aria-label="Tabel komposisi aturan" tabIndex={0}><table className="rule-table"><thead><tr><th>Pendapatan ↓ / Pesanan →</th><th>Rendah</th><th>Sedang</th><th>Tinggi</th></tr></thead><tbody><tr><th>Rendah</th><td>Rendah</td><td>Rendah</td><td>Sedang</td></tr><tr><th>Sedang</th><td>Rendah</td><td className="highlight">Sedang</td><td>Tinggi</td></tr><tr><th>Tinggi</th><td>Sedang</td><td>Tinggi</td><td>Tinggi</td></tr></tbody></table></div><div className="inference"><span><Activity size={17} /></span><div><b>Hasil Inferensi</b><p>Kombinasi aturan dominan mengarah pada kategori kondisi <strong>SEDANG</strong>.</p></div></div></div>
        <div className="recommendation-card analyzed"><div className="score-ring is-ready"><div><strong>68</strong><span>/ 100</span></div></div><p>HASIL DEFUZZIFIKASI · MEI 2025</p><h2>Kondisi Usaha Sedang</h2><p className="rec-text">Pesanan dan pendapatan tumbuh. Pertahankan layanan, lalu evaluasi harga dan biaya bahan untuk menjaga margin usaha.</p><div className="rec-note"><Sparkles size={17} /><span>Rekomendasi dibuat otomatis dari ringkasan pesanan dan pendapatan periode terpilih.</span></div></div>
      </div>
    </> : <div className="glass-card analysis-empty-period"><span><CalendarDays size={22} /></span><h2>Belum ada rekomendasi untuk periode ini</h2><p>Pilih Mei 2025 untuk melihat analisis yang tersedia, atau tambahkan data April 2025 agar rekomendasi dapat dihitung otomatis.</p></div>}
  </>;
}
function Login({ onLogin }: { onLogin: () => void }) {
  const [show, setShow] = useState(false);
  return <div className="login-page">
    <div className="login-brand-panel"><div className="brand-mark large"><BrandSymbol size={25} /><span>AYWISE</span></div><div className="login-visual">
      <div className="sewing-card card-a"><Ruler size={26} /><span>Ukuran Pelanggan</span><b>Tersimpan rapi</b></div>
      <div className="sewing-orbit"><div className="dress-form"><Shirt size={72} /></div><span className="orbit-dot one" /><span className="orbit-dot two" /></div>
      <div className="sewing-card card-b"><TrendingUp size={26} /><span>Kinerja Usaha</span><b>Terpantau</b></div>
    </div><div className="brand-message"><h1>Kelola usaha jahit<br />lebih mudah dan terarah.</h1><p>Dari pesanan hingga analisis usaha, semuanya dalam satu sistem.</p></div>
    </div>
    <div className="login-form-panel"><div className="mobile-brand"><div className="brand-mark dark"><BrandSymbol size={22} /><span>AYWISE</span></div></div><form onSubmit={(e) => { e.preventDefault(); onLogin(); }}><p className="eyebrow">SELAMAT DATANG</p><h2>Masuk ke AYWISE</h2><p>Sistem Informasi Manajemen Usaha Jahit</p><label><span>Username</span><div className="login-input"><UserRound size={18} /><input placeholder="Masukkan username" defaultValue="aya.tailor" /></div></label><label><span>Password</span><div className="login-input"><Settings size={18} /><input type={show ? "text" : "password"} placeholder="Masukkan password" defaultValue="aywise123" /><button type="button" onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label><div className="login-options"><label><input type="checkbox" defaultChecked /> Ingat saya</label><button type="button">Lupa password?</button></div><button className="login-button">Masuk ke Dashboard <ChevronRight size={18} /></button><small>Gunakan akun pemilik AYA Tailor untuk melanjutkan.</small></form><p className="copyright">© 2025 AYWISE • AYA Tailor</p></div>
  </div>;
}

function PageSkeleton({ dashboard }: { dashboard: boolean }) {
  return <div className={`page-skeleton ${dashboard ? "dashboard-skeleton" : "table-skeleton"}`} aria-label="Memuat halaman" role="status">
    <span className="sr-only">Memuat halaman...</span>
    <div className="skeleton-heading"><div><i className="skeleton-line short" /><i className="skeleton-line title" /><i className="skeleton-line medium" /></div><i className="skeleton-button" /></div>
    <div className="skeleton-stats">{[1, 2, 3, 4].map((item) => <div className="skeleton-card" key={item}><i className="skeleton-icon" /><div><i className="skeleton-line medium" /><i className="skeleton-line value" /><i className="skeleton-line short" /></div></div>)}</div>
    {dashboard ? <><div className="skeleton-columns"><div className="skeleton-card skeleton-chart"><i className="skeleton-line medium" /><i className="skeleton-line short" /><i className="skeleton-chart-area" /></div><div className="skeleton-card skeleton-chart"><i className="skeleton-line medium" /><i className="skeleton-donut" /><i className="skeleton-line medium" /></div></div><div className="skeleton-columns lower"><div className="skeleton-card skeleton-table"><i className="skeleton-line medium" />{[1, 2, 3, 4].map((item) => <i className="skeleton-row" key={item} />)}</div><div className="skeleton-card skeleton-activity"><i className="skeleton-line medium" />{[1, 2, 3].map((item) => <i className="skeleton-row" key={item} />)}</div></div></> : <div className="skeleton-card skeleton-table"><div className="skeleton-toolbar"><i className="skeleton-input" /><i className="skeleton-button" /></div>{[1, 2, 3, 4, 5].map((item) => <i className="skeleton-row" key={item} />)}</div>}
  </div>;
}
export default function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [page, setPage] = useState<PageKey>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [toast, setToast] = useState("");
  const [pageLoading, setPageLoading] = useState(false);
  const currentLabel = useMemo(() => navItems.find((n) => n.key === page)?.label || "Dashboard", [page]);
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2600); };
  useEffect(() => {
    if (!loggedIn || !pageLoading) return;
    const timer = window.setTimeout(() => setPageLoading(false), 520);
    return () => window.clearTimeout(timer);
  }, [loggedIn, pageLoading, page]);
  if (!loggedIn) return <Login onLogin={() => { setPageLoading(true); setLoggedIn(true); }} />;
  const navigate = (key: PageKey) => { setPage(key); setPageLoading(true); setSidebarOpen(false); };
  return <div className={sidebarExpanded ? "app-shell sidebar-expanded" : "app-shell"}>
    <aside className={(sidebarOpen ? "sidebar open" : "sidebar") + (sidebarExpanded ? " expanded" : "")}>
      <div className="sidebar-brand"><div className="sidebar-brand-top"><div className="brand-mark"><BrandSymbol size={21} /><span>AYWISE</span></div><button className="sidebar-expand-toggle" type="button" aria-label={sidebarExpanded ? "Ciutkan sidebar" : "Lebarkan sidebar"} title={sidebarExpanded ? "Ciutkan menu" : "Lebarkan menu"} onClick={() => setSidebarExpanded((expanded) => !expanded)}>{sidebarExpanded ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}</button><button className="sidebar-close" aria-label="Tutup menu" onClick={() => setSidebarOpen(false)}><X size={20} /></button></div></div>
      <nav><span className="nav-section">MENU UTAMA</span>{navItems.map(({ key, label, icon: Icon }) => <button key={key} title={label} aria-label={label} className={page === key ? "active" : ""} onClick={() => navigate(key)}><Icon size={19} /><span>{label}</span>{page === key && <i />}</button>)}</nav>
      <div className="sidebar-bottom"><button><Settings size={19} /><span>Pengaturan Akun</span></button><button onClick={() => setLoggedIn(false)}><LogOut size={19} /><span>Logout</span></button><div className="sidebar-profile"><div>AY</div><span><b>Aya Tailor</b><small>Pemilik Usaha</small></span><MoreHorizontal size={17} /></div></div>
    </aside>
    {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}
    <div className="main-shell">
      <header className="topbar"><div className="top-left"><button className="menu-button" aria-label="Buka menu" onClick={() => setSidebarOpen(true)}><Menu size={21} /></button><div className="breadcrumb"><span>AYWISE</span><ChevronRight size={14} /><b>{currentLabel}</b></div></div><div className="top-actions"><div className="top-search"><Search size={17} /><input placeholder="Cari data..." /></div><button className="notification" aria-label="Notifikasi"><Bell size={19} /><span /></button><div className="business-name"><div>AT</div><span><small>Nama Usaha</small><b>AYA Tailor</b></span><ChevronDown size={15} /></div></div></header>
      <main>{pageLoading ? <PageSkeleton dashboard={page === "dashboard"} /> : <>
        {page === "dashboard" && <Dashboard goTo={navigate} />}
        {configs[page] && <DataPage key={page} page={page} notify={notify} />}
        {page === "pesanan" && <OrdersPage notify={notify} />}
        {page === "laporan" && <ReportsPage />}
        {page === "analisis" && <AnalysisPage />}
      </>}</main>
    </div>
    {toast && <div className="toast"><span><Check size={16} /></span><div><b>Berhasil</b><p>{toast}</p></div><button onClick={() => setToast("")}><X size={16} /></button></div>}
  </div>;
}
