import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { apiRequest, clearAuthToken, getAuthToken, saveAuthToken } from "./lib/api";
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Check,
  CheckboxCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Download,
  Equalizer,
  Eye,
  EyeOff,
  FileBarChart,
  LockKeyhole,
  LogOut,
  Menu,
  Moon,
  Pencil,
  Plus,
  Printer,
  Ruler,
  Scissors,
  Search,
  Shirt,
  ShoppingBag,
  Sun,
  Time,
  Trash2,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
  X,
} from "./lib/icons";

// Jenis ikon yang dipakai bersama oleh tombol, kartu, dan menu.
type IconType = typeof Activity;
// Daftar halaman yang bisa dibuka melalui navigasi aplikasi.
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

// Bentuk umum baris tabel; _raw menyimpan data asli dari API untuk detail/form.
type Row = Record<string, any>;

// Konfigurasi label dan ikon menu sidebar agar navigasi konsisten.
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
  { key: "analisis", label: "Analisis & Rekomendasi", icon: BarChart3 },
];

// Metadata untuk halaman data yang memakai tampilan tabel generik.
const configs: Partial<Record<PageKey, { title: string; desc: string; button: string; columns: [string, string][]; rows: Row[] }>> = {
  pelanggan: { title: "Data Pelanggan", desc: "Kelola informasi dan riwayat pelanggan AYA Tailor.", button: "Tambah Pelanggan", columns: [["kode", "Kode Pelanggan"], ["nama", "Nama"], ["hp", "Nomor HP"], ["alamat", "Alamat"], ["tanggal", "Tanggal Dibuat"]], rows: [] },
  ukuran: { title: "Data Ukuran Pakaian", desc: "Simpan ukuran pakaian setiap pelanggan secara terstruktur.", button: "Tambah Ukuran", columns: [["nama", "Nama Pelanggan"], ["tanggal", "Tanggal Pengukuran"], ["dada", "Lingkar Dada"], ["pinggang", "Lingkar Pinggang"], ["pinggul", "Lingkar Pinggul"], ["bahu", "Bahu"], ["lengan", "Panjang Lengan"], ["panjang", "Panjang Pakaian"]], rows: [] },
  layanan: { title: "Data Layanan", desc: "Atur jenis layanan jahit, harga standar, dan ketersediaannya.", button: "Tambah Layanan", columns: [["nama", "Nama Layanan"], ["deskripsi", "Deskripsi"], ["harga", "Harga Default"], ["status", "Status"]], rows: [] },
  pembayaran: { title: "Pembayaran", desc: "Pembayaran dibuat otomatis dari pesanan. Perbarui statusnya saat pelanggan membayar.", button: "", columns: [["kode", "Kode Pesanan"], ["nama", "Nama Pelanggan"], ["total", "Total Pembayaran"], ["tanggal", "Tanggal Pembayaran"], ["metode", "Metode"], ["status", "Status Pembayaran"]], rows: [] },
  pemasukan: { title: "Pemasukan", desc: "Pemasukan tercatat otomatis saat pembayaran pesanan dilunasi.", button: "", columns: [["tanggal", "Tanggal"], ["sumber", "Sumber Pemasukan"], ["deskripsi", "Deskripsi"], ["nominal", "Nominal"]], rows: [] },
  pengeluaran: { title: "Pengeluaran", desc: "Kelola biaya operasional dan pengeluaran usaha.", button: "Tambah Pengeluaran", columns: [["tanggal", "Tanggal"], ["deskripsi", "Deskripsi"], ["catatan", "Catatan"], ["nominal", "Nominal"]], rows: [] },
};

// Menghubungkan nama halaman di UI dengan endpoint resource backend.
const apiResources: Partial<Record<PageKey, string>> = { pelanggan: "customers", ukuran: "measurements", layanan: "services", pembayaran: "payments", pemasukan: "incomes", pengeluaran: "expenses" };
// Menyesuaikan jumlah baris tabel berdasarkan lebar layar.
function useResponsivePageSize(desktopSize: number, mobileSize = 4) {
  const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 620px)").matches);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 620px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return isMobile ? mobileSize : desktopSize;
}
// Helper format nilai uang dan tanggal memakai format Indonesia.
const currency = (value: number | string | null | undefined) => `Rp${Number(value || 0).toLocaleString("id-ID")}`;
const displayDate = (value?: string | null) => value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—";
// Mengubah nama field API menjadi nama/format kolom yang dipahami halaman tabel.
function normalizeApiRow(page: PageKey, item: any): Row {
  const base = { _id: item.id, _raw: item };
  if (page === "pelanggan") return { ...base, kode: item.customer_code, nama: item.name, hp: item.phone || "—", alamat: item.address || "—", tanggal: displayDate(item.created_at) };
  if (page === "ukuran") return { ...base, nama: item.customer?.name || "—", tanggal: displayDate(item.measurement_date), dada: item.chest_cm ? `${item.chest_cm} cm` : "—", pinggang: item.waist_cm ? `${item.waist_cm} cm` : "—", pinggul: item.hip_cm ? `${item.hip_cm} cm` : "—", bahu: item.shoulder_cm ? `${item.shoulder_cm} cm` : "—", lengan: item.sleeve_cm ? `${item.sleeve_cm} cm` : "—", panjang: item.garment_length_cm ? `${item.garment_length_cm} cm` : "—" };
  if (page === "layanan") return { ...base, nama: item.service_name, deskripsi: item.description || "—", harga: currency(item.default_price), status: item.is_active ? "Aktif" : "Nonaktif" };
  if (page === "pembayaran") return { ...base, kode: item.order?.order_code || "—", nama: item.order?.customer?.name || "—", total: currency(item.amount), tanggal: displayDate(item.payment_date), metode: item.payment_method || "—", status: item.payment_status };
  if (page === "pemasukan") return { ...base, tanggal: displayDate(item.income_date), sumber: item.order?.order_code || "Manual", deskripsi: item.description, nominal: currency(item.amount) };
  return { ...base, tanggal: displayDate(item.expense_date), deskripsi: item.description, catatan: item.notes || "—", nominal: currency(item.amount) };
}
// Merangkum ukuran pelanggan agar mudah dibaca di panel detail.
function measurementSummary(item: any) {
  return [["Dada", item.chest_cm], ["Pinggang", item.waist_cm], ["Pinggul", item.hip_cm], ["Bahu", item.shoulder_cm], ["Lengan", item.sleeve_cm], ["Panjang", item.garment_length_cm]].filter(([, value]) => value !== null && value !== undefined && value !== "").map(([label, value]) => `${label} ${value} cm`).join(" · ") || "Ukuran belum diisi";
}
// Menampilkan field dan relasi dari data asli yang dipilih di tabel.
function EntityDetails({ page, row }: { page: PageKey; row?: Row }) {
  const raw = row?._raw || {};
  const primitiveFields = Object.entries(raw).filter(([key, value]) => !["id", "created_at", "updated_at", "measurements", "orders", "customer", "details", "payment"].includes(key) && (value === null || ["string", "number", "boolean"].includes(typeof value)));
  return <div className="detail-list">
    {primitiveFields.map(([key, value]) => <div key={key}><span>{key.replace(/_/g, " ").replace(/^\w/, (character) => character.toUpperCase())}</span><b>{value == null || value === "" ? "—" : String(value)}</b></div>)}
    {page === "ukuran" && raw.customer && <div><span>Pelanggan</span><b>{raw.customer.customer_code} · {raw.customer.name}</b></div>}
    {page === "pelanggan" && (raw.measurements || []).map((measurement: any) => <div key={`measurement-${measurement.id}`}><span>Ukuran · {displayDate(measurement.measurement_date)}</span><b>{measurementSummary(measurement)}</b></div>)}
    {page === "pelanggan" && (raw.orders || []).map((order: any) => <div key={`order-${order.id}`}><span>Pesanan {order.order_code}</span><b>{order.work_status} · {currency(order.total_amount)}</b></div>)}
    {page === "pelanggan" && !raw.measurements?.length && <div><span>Data ukuran</span><b>Belum ada ukuran tersimpan</b></div>}
  </div>;
}

// Logo sederhana yang dipakai ulang di area identitas aplikasi.
function BrandSymbol({ size = 22 }: { size?: number }) {
  return <img className="brand-symbol" src="/logo/Logo%20AYWISE.png" width={size} height={size} alt="" aria-hidden="true" />;
}
// Label status berwarna untuk membedakan kondisi data.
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

// Tombol bersama agar gaya aksi utama dan sekunder seragam.
function Button({ children, icon: Icon, secondary = false, onClick, disabled = false }: { children: React.ReactNode; icon?: IconType; secondary?: boolean; onClick?: () => void; disabled?: boolean }) {
  return <button type="button" className={secondary ? "btn btn-secondary" : "btn btn-primary"} onClick={onClick} disabled={disabled}>{Icon && <Icon size={16} />}{children}</button>;
}

// Kartu ringkasan angka pada dashboard dan laporan.
function StatCard({ label, value, icon: Icon, change, changeCaption = "dari bulan lalu", tone = "navy" }: { label: string; value: string; icon: IconType; change?: string; changeCaption?: string; tone?: string }) {
  return (
    <div className="glass-card stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={21} /></div>
      <div className="stat-copy"><span>{label}</span><strong>{value}</strong>{change && <small>{change.startsWith("-") ? <ArrowDownRight size={13} /> : <ArrowUpRight size={13} />}{change} {changeCaption}</small>}</div>
    </div>
  );
}

// Satu titik data untuk grafik harian.
type TrendPoint = { date: string; day: number; income: number; expense: number; orders?: number };
const idr = (value: number | string | null | undefined) => currency(Number(value || 0));
// Rentang tanggal bulan ini untuk permintaan ringkasan dashboard.
const currentMonthRange = () => { const now = new Date(); const format = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; return { from: format(new Date(now.getFullYear(), now.getMonth(), 1)), to: format(new Date(now.getFullYear(), now.getMonth() + 1, 0)) }; };
const tablePeriodRange = (period: string) => {
  const now = new Date();
  const format = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  if (period === "Bulan Ini") return currentMonthRange();
  if (period === "Bulan Lalu") return { from: format(new Date(now.getFullYear(), now.getMonth() - 1, 1)), to: format(new Date(now.getFullYear(), now.getMonth(), 0)) };
  if (period === "Tahun Ini") return { from: `${now.getFullYear()}-01-01`, to: `${now.getFullYear()}-12-31` };
  return null;
};
const dateLabel = (value: string) => new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
const periodLabel = (from: string, to: string) => `${dateLabel(from)} – ${new Date(`${to}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`;
// Grafik SVG tren pemasukan/pengeluaran atau jumlah pesanan.
function LineChart({ data = [], dual = false, metric = "income" }: { data?: TrendPoint[]; dual?: boolean; metric?: "income" | "orders" }) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const gradientId = `chart-area-${useId().replace(/:/g, "")}`;
  const values = data.map((point) => metric === "orders" ? Number(point.orders || 0) : Number(point.income || 0));
  const secondary = data.map((point) => Number(point.expense || 0));
  const maxValue = Math.max(0, ...values, ...(dual ? secondary : []));
  const scaleMax = maxValue || 1;
  const makePath = (series: number[]) => {
    const points = series.map((value, index) => ({ x: data.length <= 1 ? 350 : 16 + (index / (data.length - 1)) * 668, y: 200 - (value / scaleMax) * 180 }));
    if (!points.length) return "";
    if (points.length === 1) return `M${points[0].x} 200 L${points[0].x} ${points[0].y}`;
    return points.reduce((path, point, index) => {
      if (index === 0) return `M${point.x} ${point.y}`;
      const previous = points[index - 1];
      const handle = (point.x - previous.x) * .36;
      return `${path} C${previous.x + handle} ${previous.y}, ${point.x - handle} ${point.y}, ${point.x} ${point.y}`;
    }, "");
  };
  const makeAreaPath = (series: number[]) => data.length === 1
    ? `${makePath(series)} L350 200Z`
    : `${makePath(series)} L684 200 L16 200Z`;
  const axisValue = (value: number) => {
    if (maxValue === 0) return "0";
    if (metric === "orders") return Math.round(value).toLocaleString("id-ID");
    if (value >= 1_000_000) return `Rp${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
    if (value >= 1_000) return `Rp${(value / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb`;
    return idr(value);
  };
  const labels = data.length ? [data[0], data[Math.floor((data.length - 1) / 4)], data[Math.floor((data.length - 1) / 2)], data[Math.floor(((data.length - 1) * 3) / 4)], data[data.length - 1]].filter((point, index, all) => all.findIndex((item) => item.date === point.date) === index) : [];
  const hasValues = values.some((value) => value !== 0) || (dual && secondary.some((value) => value !== 0));
  const activePoint = hoverIndex == null ? null : data[hoverIndex];
  const activeX = hoverIndex == null || data.length <= 1 ? 350 : 16 + (hoverIndex / (data.length - 1)) * 668;
  const activeY = hoverIndex == null ? 200 : 200 - (values[hoverIndex] / scaleMax) * 180;
  const activeExpenseY = hoverIndex == null ? 200 : 200 - (secondary[hoverIndex] / scaleMax) * 180;
  const lastX = data.length <= 1 ? 350 : 684;
  const lastIncomeY = data.length ? 200 - (values[values.length - 1] / scaleMax) * 180 : 200;
  const lastExpenseY = data.length ? 200 - (secondary[secondary.length - 1] / scaleMax) * 180 : 200;
  const markerStep = Math.max(1, Math.ceil(data.length / 8));
  const hoverAt = (clientX: number, rect: DOMRect) => {
    if (data.length < 1) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setHoverIndex(Math.round(ratio * (data.length - 1)));
  };
  return (
    <div className="chart-wrap">
      {hasValues && <div className="chart-y"><span>{axisValue(maxValue)}</span><span>{axisValue(maxValue * .75)}</span><span>{axisValue(maxValue * .5)}</span><span>{axisValue(maxValue * .25)}</span><span>0</span></div>}
      {activePoint && <div className="chart-tooltip" role="status"><b>{dateLabel(activePoint.date)}</b>{metric === "orders" ? <span><i className="tooltip-orders" />Unit pakaian <strong>{Number(activePoint.orders || 0).toLocaleString("id-ID")}</strong></span> : <span className="tooltip-income-row"><i className="tooltip-income" />Pemasukan <strong>{idr(activePoint.income)}</strong></span>}{dual && <span className="tooltip-expense-row"><i className="tooltip-expense" />Pengeluaran <strong>{idr(activePoint.expense)}</strong></span>}</div>}
      {hasValues && <svg viewBox="0 0 700 220" preserveAspectRatio="none" aria-label={metric === "orders" ? "Grafik batang jumlah unit pakaian, arahkan kursor untuk melihat detail" : "Grafik batang pemasukan dan pengeluaran, arahkan kursor untuk melihat detail"} tabIndex={0} onPointerMove={(event) => hoverAt(event.clientX, event.currentTarget.getBoundingClientRect())} onPointerLeave={() => setHoverIndex(null)} onFocus={() => setHoverIndex((current) => current ?? 0)} onBlur={() => setHoverIndex(null)} onKeyDown={(event) => { if (event.key === "ArrowRight") { event.preventDefault(); setHoverIndex((current) => Math.min(data.length - 1, (current ?? -1) + 1)); } if (event.key === "ArrowLeft") { event.preventDefault(); setHoverIndex((current) => Math.max(0, (current ?? data.length) - 1)); } }}>
        <defs>
          <linearGradient id={`${gradientId}-income`} x1="0" x2="0" y1="0" y2="1"><stop className="chart-income-stop-top" offset="0" stopColor="#8375ff" stopOpacity=".42" /><stop className="chart-income-stop-bottom" offset="1" stopColor="#7258f5" stopOpacity=".015" /></linearGradient>
          <linearGradient id={`${gradientId}-expense`} x1="0" x2="0" y1="0" y2="1"><stop className="chart-expense-stop-top" offset="0" stopColor="#f064c8" stopOpacity=".32" /><stop className="chart-expense-stop-bottom" offset="1" stopColor="#d946a6" stopOpacity=".012" /></linearGradient>
        </defs>
        {[20, 65, 110, 155, 200].map((y) => <line className="chart-grid-line" key={y} x1="0" x2="700" y1={y} y2={y} />)}
        {data.length > 0 && <>
          {dual && <path className="chart-mountain-area chart-expense-area" d={makeAreaPath(secondary)} fill={`url(#${gradientId}-expense)`} />}
          <path className="chart-mountain-area chart-income-area" d={makeAreaPath(values)} fill={`url(#${gradientId}-income)`} />
          {dual && <path className="chart-mountain-line chart-expense-line" d={makePath(secondary)} fill="none" />}
          <path className="chart-mountain-line chart-income-line" d={makePath(values)} fill="none" />
          {data.map((point, index) => index % markerStep === 0 || index === data.length - 1 ? <g key={`marker-${point.date}`}><circle className="chart-series-marker chart-income-marker" cx={data.length <= 1 ? 350 : 16 + (index / (data.length - 1)) * 668} cy={200 - (values[index] / scaleMax) * 180} r="2.8" />{dual && <circle className="chart-series-marker chart-expense-marker" cx={data.length <= 1 ? 350 : 16 + (index / (data.length - 1)) * 668} cy={200 - (secondary[index] / scaleMax) * 180} r="2.5" />}</g> : null)}
          {data.length > 1 && <><g className="chart-mountain-endpoint chart-income-endpoint"><circle className="chart-endpoint-halo" cx={lastX} cy={lastIncomeY} r="9" /><circle className="chart-endpoint-dot" cx={lastX} cy={lastIncomeY} r="4" /></g>{dual && <g className="chart-mountain-endpoint chart-expense-endpoint"><circle className="chart-endpoint-halo" cx={lastX} cy={lastExpenseY} r="8" /><circle className="chart-endpoint-dot" cx={lastX} cy={lastExpenseY} r="3.5" /></g>}</>}
        </>}
        {activePoint && <><line className="chart-crosshair" x1={activeX} x2={activeX} y1="20" y2="200" /><circle className="chart-active-income" cx={activeX} cy={activeY} r="6" />{dual && <circle className="chart-active-expense" cx={activeX} cy={activeExpenseY} r="5" />}</>}
      </svg>}
      {hasValues ? <div className="chart-x">{labels.map((point) => <span key={point.date}>{dateLabel(point.date)}</span>)}</div> : <div className="chart-empty"><b>Belum ada data pada periode ini</b><span>Grafik akan terisi setelah transaksi tercatat.</span></div>}
    </div>
  );
}

// Ringkasan angka yang menyertai grafik.
function ChartSummary({ value, caption, change, secondary, mobileColumns = false }: { value: string; caption: string; change?: string; secondary?: { label: string; value: string }; mobileColumns?: boolean }) {
  const changeClass = `chart-change${change?.startsWith("-") ? " is-down" : ""}`;
  const changeContent = change && <>{change.startsWith("-") ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}{change}</>;
  return <div className={`chart-summary${mobileColumns ? " mobile-columns" : ""}`}><div className="chart-summary-main"><strong>{value}</strong><span>{caption}</span>{mobileColumns && change && <span className={`${changeClass} chart-change-mobile`}>{changeContent}</span>}</div><div className="chart-summary-side">{change && <span className={`${changeClass}${mobileColumns ? " chart-change-desktop" : ""}`}>{changeContent}</span>}{secondary && <span className="chart-secondary"><i />{secondary.label} <b>{secondary.value}</b></span>}</div></div>;
}

// Judul panel dengan keterangan dan aksi opsional.
function PanelTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return <div className="panel-title"><div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

// Pemilih periode yang mengirim rentang tanggal ke dashboard.
function PeriodPicker({ onChange, darkMode }: { onChange: (range: { from: string; to: string }) => void; darkMode: boolean }) {
  const [open, setOpen] = useState(false);
  const [mobilePopoverPosition, setMobilePopoverPosition] = useState<{ left: number; top: number; maxHeight: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [period, setPeriod] = useState("Bulan ini");
  const [custom, setCustom] = useState(false);
  const initial = currentMonthRange();
  const [startDate, setStartDate] = useState(initial.from);
  const [endDate, setEndDate] = useState(initial.to);
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setOpen(false);
      setMobilePopoverPosition(null);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);
  const customLabel = startDate && endDate
    ? `${new Date(`${startDate}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} – ${new Date(`${endDate}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`
    : "Pilih rentang tanggal";
  const togglePeriodPicker = () => {
    if (open) { setOpen(false); return; }
    if (window.matchMedia("(max-width: 620px)").matches && triggerRef.current) {
      const bounds = triggerRef.current.getBoundingClientRect();
      const menuWidth = Math.min(260, window.innerWidth - 24);
      const left = Math.max(12, Math.min(bounds.left, window.innerWidth - menuWidth - 12));
      const desiredHeight = custom ? 350 : 230;
      const spaceBelow = Math.max(0, window.innerHeight - bounds.bottom - 12);
      const spaceAbove = Math.max(0, bounds.top - 12);
      const placeBelow = spaceBelow >= Math.min(desiredHeight, 210) || spaceBelow >= spaceAbove;
      const availableSpace = placeBelow ? spaceBelow : spaceAbove;
      const maxHeight = Math.max(120, Math.min(desiredHeight, availableSpace));
      const top = placeBelow ? bounds.bottom + 8 : Math.max(12, bounds.top - maxHeight - 8);
      setMobilePopoverPosition({ left, top, maxHeight });
    } else setMobilePopoverPosition(null);
    setOpen(true);
  };
  const choose = (value: string) => {
    setPeriod(value);
    setCustom(value === "Rentang kustom");
    if (value !== "Rentang kustom") {
      const now = new Date();
      const from = value === "Tahun ini" ? new Date(now.getFullYear(), 0, 1) : value === "7 hari terakhir" ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6) : new Date(now.getFullYear(), now.getMonth(), 1);
      const to = value === "Tahun ini" ? new Date(now.getFullYear(), 11, 31) : value === "Bulan ini" ? new Date(now.getFullYear(), now.getMonth() + 1, 0) : now;
      const fmt = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      onChange({ from: fmt(from), to: fmt(to) }); setOpen(false);
    }
  };
  const popover = open && <div ref={popoverRef} className={"period-popover" + (darkMode ? " is-dark" : "")} role="dialog" aria-label="Pilih periode laporan" style={mobilePopoverPosition ? { position: "fixed", left: mobilePopoverPosition.left, right: "auto", top: mobilePopoverPosition.top, width: "min(260px, calc(100vw - 24px))", maxHeight: mobilePopoverPosition.maxHeight, overflowY: "auto" } : undefined}>
    <p>Periode laporan</p>
    <div className="period-options">{["Bulan ini", "Tahun ini", "7 hari terakhir", "Rentang kustom"].map((value) => <button type="button" key={value} className={period === value ? "selected" : ""} onClick={() => choose(value)}>{value}</button>)}</div>
    {custom && <div className="period-dates"><label>Mulai<input type="date" value={startDate} max={endDate} onChange={(event) => setStartDate(event.target.value)} /></label><label>Sampai<input type="date" value={endDate} min={startDate} onChange={(event) => setEndDate(event.target.value)} /></label><button type="button" className="period-apply" onClick={() => { if (startDate && endDate) onChange({ from: startDate, to: endDate }); setOpen(false); }}>Terapkan</button></div>}
  </div>;
  return <div className="period-picker">
    <button ref={triggerRef} className="dashboard-month" type="button" aria-expanded={open} aria-haspopup="dialog" onClick={togglePeriodPicker}>
      <CalendarDays className="calendar-icon" size={17} aria-hidden="true" /><span>{custom ? customLabel : period}</span><ChevronDown className={`period-chevron${open ? " is-open" : ""}`} size={15} aria-hidden="true" />
    </button>
    {mobilePopoverPosition && popover ? createPortal(popover, document.body) : popover}
  </div>;
}

// Halaman utama berisi KPI, grafik, dan ringkasan aktivitas usaha.
function Dashboard({ goTo, darkMode }: { goTo: (page: PageKey) => void; darkMode: boolean }) {
  const [range, setRange] = useState(currentMonthRange);
  const [data, setData] = useState<any>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const [analysisLoading, setAnalysisLoading] = useState(true);
  const [analysisError, setAnalysisError] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [clockNow, setClockNow] = useState(() => new Date());
  useEffect(() => { let active = true; setLoading(true); setLoadError(false); apiRequest<any>(`/dashboard?from=${range.from}&to=${range.to}`).then((response) => { if (active) setData(response.data); }).catch(() => { if (active) { setData(null); setLoadError(true); } }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [range.from, range.to]);
  useEffect(() => { let active = true; setAnalysisLoading(true); setAnalysisError(false); apiRequest<any>(`/analysis?month=${range.from.slice(0, 7)}`).then((response) => { if (active) setAnalysis(response.data); }).catch(() => { if (active) { setAnalysis(null); setAnalysisError(true); } }).finally(() => { if (active) setAnalysisLoading(false); }); return () => { active = false; }; }, [range.from]);
  useEffect(() => { const timer = window.setInterval(() => setClockNow(new Date()), 60_000); return () => window.clearInterval(timer); }, []);
  const stats = data?.stats;
  const trends: TrendPoint[] = data?.trends || [];
  const statuses = data?.order_status;
  const statusTotal = statuses ? Object.values(statuses).reduce((sum: number, value: any) => sum + Number(value), 0) : null;
  const waitingEnd = statusTotal ? Number(statuses.waiting) / statusTotal * 100 : 0;
  const processingEnd = waitingEnd + (statusTotal ? Number(statuses.processing) / statusTotal * 100 : 0);
  const completedEnd = processingEnd + (statusTotal ? Number(statuses.completed) / statusTotal * 100 : 0);
  const statusGradient = statusTotal ? `conic-gradient(#dfcf91 0 ${waitingEnd}%, #829bc3 ${waitingEnd}% ${processingEnd}%, #76998b ${processingEnd}% ${completedEnd}%, #a9adb5 ${completedEnd}% 100%)` : "conic-gradient(#d7d9de 0 100%)";
  const displayPercent = (value: number | null | undefined) => value == null ? undefined : `${value > 0 ? "+" : ""}${value}%`;
  const todayLabel = clockNow.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase();
  const hour = clockNow.getHours();
  const greeting = hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 18 ? "Selamat sore" : "Selamat malam";
  return (
    <div className="dashboard-page">
      <div className="welcome-row">
        <div><p className="eyebrow">{todayLabel}</p><h1>{greeting}</h1><p>Ringkasan aktivitas {periodLabel(range.from, range.to)}.</p></div>
        <PeriodPicker darkMode={darkMode} onChange={setRange} />
      </div>
      <div className="stat-grid dashboard-stat-grid">
        <StatCard label="Total Unit Pesanan" value={loading ? "Memuat…" : stats ? String(stats.orders) : "—"} icon={ClipboardList} change={displayPercent(stats?.orders_change_percent)} changeCaption="dari periode sebelumnya" />
        <StatCard label="Total Pelanggan" value={loading ? "Memuat…" : stats ? String(stats.customers) : "—"} icon={Users} tone="teal" />
        <StatCard label="Total Pendapatan" value={loading ? "Memuat…" : stats ? idr(stats.revenue) : "—"} icon={TrendingUp} change={displayPercent(stats?.revenue_change_percent)} changeCaption="dari periode sebelumnya" tone="blue" />
        <StatCard label="Total Pengeluaran" value={loading ? "Memuat…" : stats ? idr(stats.expenses) : "—"} icon={Wallet} tone="amber" />
      </div>
      <section className={`glass-card dashboard-recommendation ${analysis?.category === "Tinggi" ? "high" : analysis?.category === "Rendah" ? "low" : "medium"}`} aria-labelledby="dashboard-recommendation-title">
        <div className="dashboard-recommendation-content">
          <p className="eyebrow">ANALISIS &amp; REKOMENDASI · {periodLabel(range.from, range.to)}</p>
          <h2 id="dashboard-recommendation-title">{analysisLoading ? "Memuat rekomendasi…" : analysis?.no_data ? "Prioritas rekomendasi: —" : analysis ? `Prioritas rekomendasi: ${analysis.category}` : analysisError ? "Rekomendasi belum tersedia" : "Belum ada rekomendasi"}</h2>
          <p>{analysisLoading ? "Hasil analisis sedang dihitung dari data usaha." : analysis?.no_data ? "Belum ada pesanan atau pemasukan pada periode ini." : analysis ? analysis.recommendation : analysisError ? "Coba buka analisis kembali setelah koneksi pulih." : "Hasil analisis akan tampil di sini."}</p>
        </div>
        <div className="dashboard-recommendation-result">
          <span>Skor</span>
          <strong>{analysisLoading || analysis?.no_data ? "—" : analysis ? Number(analysis.score).toLocaleString("id-ID") : "—"}<small>/100</small></strong>
        </div>
        <button className="dashboard-recommendation-link" type="button" onClick={() => goTo("analisis")}>Lihat analisis <ChevronRight size={16} /></button>
      </section>
      <div className="dashboard-grid">
        <div className="glass-card chart-panel">
          <PanelTitle title="Tren Pendapatan" />
          <ChartSummary value={loading ? "Memuat…" : stats ? idr(stats.revenue) : "—"} caption="Pemasukan" change={displayPercent(stats?.revenue_change_percent)} secondary={{ label: "Pengeluaran", value: loading ? "…" : stats ? idr(stats.expenses) : "—" }} mobileColumns />
          <LineChart data={trends} dual />
        </div>
        <div className="glass-card status-panel">
          <PanelTitle title="Status Unit Pesanan" subtitle={`Total ${statusTotal ?? "—"} unit`} />
          <div className="donut" style={{ background: statusGradient }}><div><strong>{statusTotal ?? "—"}</strong><span>Unit</span></div></div>
          <div className="status-list">
            {[["Menunggu", statuses?.waiting ?? "—", "amber"], ["Diproses", statuses?.processing ?? "—", "blue"], ["Selesai", statuses?.completed ?? "—", "green"], ["Dibatalkan", statuses?.cancelled ?? "—", "slate"]].map(([l, v, c]) => <div key={String(l)}><span><i className={String(c)} />{l}</span><strong>{v}</strong></div>)}
          </div>
        </div>
      </div>
      <div className="dashboard-grid lower">
        <div className="glass-card table-panel">
          <PanelTitle title="Pesanan Terbaru" subtitle="Pesanan yang baru saja masuk" action={<button className="link-button" onClick={() => goTo("pesanan")}>Lihat semua <ChevronRight size={15} /></button>} />
          <div className="table-scroll" role="region" aria-label="Pesanan terbaru" tabIndex={0}><table><thead><tr><th>Kode</th><th>Pelanggan</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>{(data?.recent_orders || []).slice(0, 4).map((r: any) => <tr key={r.id}><td className="code" data-label="Kode">{r.order_code}</td><td data-label="Pelanggan"><b>{r.customer?.name || "—"}</b></td><td data-label="Total">{idr(r.total_amount)}</td><td data-label="Status"><Badge>{r.work_status}</Badge></td></tr>)}</tbody></table>{!loading && !data?.recent_orders?.length && <div className="empty-state"><b>{loadError ? "Data gagal dimuat" : "Belum ada pesanan pada periode ini"}</b></div>}</div>
        </div>
        <div className="glass-card activity-panel">
          <PanelTitle title="Aktivitas Usaha" subtitle="Pembaruan terkini" />
          <div className="timeline">
            {(data?.activities || []).map((item: any) => <div className="timeline-item" key={`${item.type}-${item.created_at}-${item.description}`}><span>{item.type === "income" ? <Check size={15} /> : <Plus size={15} />}</span><div><b>{item.title}</b><p>{item.description || (item.amount ? idr(item.amount) : "")}</p><small>{new Date(item.created_at).toLocaleString("id-ID")}</small></div></div>)}
            {!loading && !data?.activities?.length && <div className="empty-state"><b>{loadError ? "Data aktivitas gagal dimuat" : "Belum ada aktivitas pada periode ini"}</b></div>}
          </div>
        </div>
      </div>
    </div>
  );
}

// Menu aksi untuk melihat, mengubah, atau menghapus satu baris data.
function ActionMenu({ onDetail, onEdit, onDelete }: { onDetail: () => void; onEdit: () => void; onDelete: () => void }) {
  return <div className="actions"><button type="button" aria-label="Lihat detail" title="Detail" onClick={onDetail}><Eye size={16} /></button><button type="button" aria-label="Edit data" title="Edit" onClick={onEdit}><Pencil size={16} /></button><button type="button" className="danger" aria-label="Hapus data" title="Hapus" onClick={onDelete}><Trash2 size={16} /></button></div>;
}

// Dialog bersama untuk formulir tambah/edit dan tampilan detail.
function Modal({ title, detail, wide = false, onClose, onSave, submitLabel = "Simpan Perubahan", pendingLabel = "Menyimpan...", children }: { title: string; detail?: boolean; wide?: boolean; onClose: () => void; onSave?: (data: FormData) => void | Promise<void>; submitLabel?: string; pendingLabel?: string; children: React.ReactNode }) {
  const modalRoot = document.querySelector(".app-shell") || document.body;
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!onSave || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try { await onSave(new FormData(event.currentTarget)); }
    finally { submittingRef.current = false; setSubmitting(false); }
  };
  return createPortal(<div className="modal-backdrop" onMouseDown={(event) => { if (!submitting && event.target === event.currentTarget) onClose(); }}><div className={`modal${wide ? " modal-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby="aywise-modal-title" onMouseDown={(event) => event.stopPropagation()}>
    {submitting && <div className="modal-progress" role="progressbar" aria-label={pendingLabel} />}
    <div className="modal-head"><div><p className="eyebrow">{detail ? "DETAIL DATA" : "FORMULIR AYWISE"}</p><h2 id="aywise-modal-title">{title}</h2></div><button type="button" aria-label="Tutup dialog" disabled={submitting} onClick={onClose}><X size={20} /></button></div>
    <form onSubmit={submit}><fieldset className="modal-fields" disabled={submitting}><div className="modal-body">{children}</div></fieldset>
    <div className="modal-foot"><button type="button" className="btn btn-secondary" disabled={submitting} onClick={onClose}>{detail ? "Tutup" : "Batal"}</button>{!detail && <button className="btn btn-primary" type="submit" disabled={submitting}>{submitting && <span className="button-spinner" aria-hidden="true" />}{submitting ? pendingLabel : submitLabel}</button>}</div></form>
  </div></div>, modalRoot);
}

// Input nominal yang menampilkan nilai dalam format Rupiah.
function RupiahInput({ value, required = false }: { value?: number | string | null; required?: boolean }) {
  const initial = value === null || value === undefined || value === "" ? "" : String(Math.round(Number(value)));
  const [amount, setAmount] = useState(initial);
  return <label className="currency-input-label"><span>Nominal (Rp)</span><div className="currency-input"><b aria-hidden="true">Rp</b><input type="text" inputMode="numeric" autoComplete="off" aria-label="Nominal dalam rupiah" placeholder="0" value={amount ? Number(amount).toLocaleString("id-ID") : ""} onChange={(event) => { const digits = event.target.value.replace(/\D/g, ""); setAmount(digits ? String(Number(digits)) : ""); }} required={required} /></div><input type="hidden" name="amount" value={amount} /><small>Nominal akan disimpan dalam rupiah.</small></label>;
}

// Menyusun field formulir sesuai jenis data yang sedang diedit.
function FormFields({ page, initial, customers: customerOptions = [], orders: orderOptions = [] }: { page: PageKey; initial?: any; customers?: any[]; orders?: any[] }) {
  const text = (label: string, name: string, value = "", type = "text", required = false) => <label key={name}><span>{label}</span><input name={name} type={type} defaultValue={value ?? ""} required={required} /></label>;
  const area = (label: string, name: string, value = "") => <label className="span-2" key={name}><span>{label}</span><textarea name={name} defaultValue={value ?? ""} /></label>;
  const select = (label: string, name: string, options: { value: string | number; label: string }[], value?: string | number, required = true) => {
    const selected = options.find((option) => String(option.value) === String(value))?.label || "Pilih "+label.toLowerCase();
    const labels = ["Pilih "+label.toLowerCase(), ...options.map((option) => option.label)];
    const values = ["", ...options.map((option) => option.value)];
    return <label key={name}><span>{label}</span>{name === "customer_id" ? <CustomerPicker name={name} customers={customerOptions} value={value} initialCustomer={initial?.customer} /> : <CustomDropdown label={label} name={name} options={labels} optionValues={values} value={selected} />}</label>;
  };
  const date = (value?: string) => value?.slice(0, 10) || new Date().toISOString().slice(0, 10);
  const fields: Record<string, React.ReactNode[]> = {
    pelanggan: [text("Nama pelanggan", "name", initial?.name, "text", true), text("Nomor HP", "phone", initial?.phone), area("Alamat", "address", initial?.address), area("Catatan", "notes", initial?.notes)],
    ukuran: [select("Pelanggan", "customer_id", customerOptions.map((item) => ({ value: item.id, label: `${item.customer_code} · ${item.name}` })), initial?.customer_id), text("Tanggal pengukuran", "measurement_date", date(initial?.measurement_date), "date", true), text("Lingkar dada (cm)", "chest_cm", initial?.chest_cm, "number"), text("Lingkar pinggang (cm)", "waist_cm", initial?.waist_cm, "number"), text("Lingkar pinggul (cm)", "hip_cm", initial?.hip_cm, "number"), text("Bahu (cm)", "shoulder_cm", initial?.shoulder_cm, "number"), text("Panjang lengan (cm)", "sleeve_cm", initial?.sleeve_cm, "number"), text("Panjang pakaian (cm)", "garment_length_cm", initial?.garment_length_cm, "number"), area("Catatan", "notes", initial?.notes)],
    layanan: [text("Nama layanan", "service_name", initial?.service_name, "text", true), area("Deskripsi", "description", initial?.description), text("Harga default (Rp)", "default_price", initial?.default_price, "number", true), select("Status layanan", "is_active", [{ value: 1, label: "Aktif" }, { value: 0, label: "Nonaktif" }], initial ? Number(initial.is_active) : 1)],
    pembayaran: [select("Pesanan", "order_id", orderOptions.filter((item) => !item.payment || item.id === initial?.order_id).map((item) => ({ value: item.id, label: `${item.order_code} · ${item.customer?.name || "Pelanggan"}` })), initial?.order_id, !initial), text("Jumlah pembayaran (Rp)", "amount", initial?.amount, "number", true), select("Status pembayaran", "payment_status", [{ value: "Belum Bayar", label: "Belum Bayar" }, { value: "Lunas", label: "Lunas" }], initial?.payment_status || "Belum Bayar"), text("Tanggal pembayaran", "payment_date", initial?.payment_date?.slice(0, 10), "date"), select("Metode pembayaran", "payment_method", [{ value: "Tunai", label: "Tunai" }, { value: "Transfer Bank", label: "Transfer Bank" }, { value: "QRIS", label: "QRIS" }], initial?.payment_method || "Tunai", false)],
    pemasukan: [text("Tanggal", "income_date", date(initial?.income_date), "date", true), text("Deskripsi", "description", initial?.description, "text", true), text("Nominal (Rp)", "amount", initial?.amount, "number", true)],
    pengeluaran: [text("Tanggal", "expense_date", date(initial?.expense_date), "date", true), text("Deskripsi", "description", initial?.description, "text", true), <RupiahInput key="amount" value={initial?.amount} required />, area("Catatan", "notes", initial?.notes)],
  };
  return <div className="form-grid">{fields[page] || []}</div>;
}

// Properti dropdown buatan yang mendukung opsi nonaktif dan ikon responsif.
type CustomDropdownProps = {
  label: string;
  name?: string;
  options: string[];
  optionValues?: (string | number)[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  disabledOptions?: string[];
  disabled?: boolean;
  className?: string;
  mobileIcon?: IconType;
};

// Dropdown kustom untuk pilihan formulir dan filter.
function CustomDropdown({ label, name, options, optionValues, value, defaultValue, onChange, disabledOptions = [], disabled = false, className = "", mobileIcon: MobileIcon }: CustomDropdownProps) {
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
    {name && <input type="hidden" name={name} value={optionValues?.[options.indexOf(selected)] ?? selected} />}
    <button type="button" className="custom-dropdown-trigger" aria-label={`${label}: ${selected}`} aria-haspopup="listbox" aria-expanded={open} disabled={disabled} onClick={() => setOpen((wasOpen) => !wasOpen)} onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>{MobileIcon && <MobileIcon className="custom-dropdown-mobile-icon" size={17} aria-hidden="true" />}<span>{selected}</span><ChevronDown size={15} aria-hidden="true" /></button>
    {open && <div className="custom-dropdown-menu" role="listbox" aria-label={label}>{options.map((option) => <button type="button" role="option" aria-selected={selected === option} disabled={disabledOptions.includes(option)} className={selected === option ? "selected" : ""} key={option} onClick={() => choose(option)}>{option}{selected === option && <Check size={15} />}</button>)}</div>}
  </div>;
}

// Pemilih pelanggan dengan pencarian server agar tetap praktis saat data pelanggan bertambah.
function CustomerPicker({ name = "customer_id", label = "Pilih pelanggan", customers = [], value, initialCustomer, onChange }: { name?: string; label?: string; customers?: any[]; value?: string | number; initialCustomer?: any; onChange?: (customerId: string) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState(customers);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(() => customers.find((customer) => String(customer.id) === String(value)) || initialCustomer || null);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    setOptions(customers);
    if (value === undefined || value === "") { setSelectedCustomer(null); return; }
    const match = customers.find((customer) => String(customer.id) === String(value));
    if (match) setSelectedCustomer(match);
    else if (initialCustomer && String(initialCustomer.id) === String(value)) setSelectedCustomer(initialCustomer);
  }, [customers, value, initialCustomer]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  useEffect(() => {
    if (!open || !search.trim()) { setOptions(customers); setLoading(false); setSearchError(false); return; }
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setSearchError(false);
      apiRequest<any>(`/customers?${new URLSearchParams({ search: search.trim(), per_page: "100" })}`)
        .then((response) => { if (active) setOptions(response.data || []); })
        .catch(() => { if (active) { setOptions([]); setSearchError(true); } })
        .finally(() => { if (active) setLoading(false); });
    }, 220);
    return () => { active = false; window.clearTimeout(timer); };
  }, [customers, open, search]);

  const choose = (customer: any) => {
    setSelectedCustomer(customer);
    onChange?.(String(customer.id));
    setSearch("");
    setOpen(false);
  };

  return <div className="customer-picker" ref={rootRef}>
    <input type="hidden" name={name} value={value ?? selectedCustomer?.id ?? ""} />
    <button type="button" className="custom-dropdown-trigger customer-picker-trigger" aria-label={`${label}: ${selectedCustomer ? `${selectedCustomer.customer_code} · ${selectedCustomer.name}` : "Belum dipilih"}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} onClick={() => { setOpen((current) => !current); setSearch(""); }}>
      <span>{selectedCustomer ? `${selectedCustomer.customer_code} · ${selectedCustomer.name}` : "Pilih pelanggan"}</span><ChevronDown size={15} aria-hidden="true" />
    </button>
    {open && <div className="customer-picker-menu" id={listId}>
      <div className="customer-picker-search"><Search size={15} aria-hidden="true" /><input autoComplete="off" aria-label="Cari pelanggan berdasarkan nama atau kode" placeholder="Cari nama atau kode pelanggan..." value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }} /></div>
      <div className="customer-picker-options" role="listbox" aria-label={label}>
        {loading ? <p>Memuat pelanggan…</p> : searchError ? <p>Pencarian pelanggan gagal. Coba lagi.</p> : options.length ? options.map((customer) => <button type="button" role="option" aria-selected={String(customer.id) === String(value ?? selectedCustomer?.id ?? "")} key={customer.id} onClick={() => choose(customer)}><b>{customer.name}</b><span>{customer.customer_code}{customer.phone ? ` · ${customer.phone}` : ""}</span></button>) : <p>{search ? "Pelanggan tidak ditemukan." : "Belum ada pelanggan."}</p>}
      </div>
    </div>}
  </div>;
}
// Kontrol bulan untuk menyaring data laporan dan analisis.
function MonthPicker({ value, onChange, label, id }: { value: string; onChange: (value: string) => void; label: string; id?: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const [yearText, monthText] = value.split("-");
  const year = Number(yearText) || new Date().getFullYear();
  const month = Number(monthText) || new Date().getMonth() + 1;
  const formattedValue = new Date(year, month - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  const months = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat("id-ID", { month: "long" }).format(new Date(2020, index, 1)));
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);
  return <div className="month-picker" ref={rootRef} onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
    <button id={id} type="button" className="custom-dropdown-trigger month-picker-trigger" aria-label={`${label}: ${formattedValue}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((wasOpen) => !wasOpen)}>
      <CalendarDays size={16} aria-hidden="true" /><span>{formattedValue}</span><ChevronDown size={15} aria-hidden="true" />
    </button>
    {open && <div className="custom-dropdown-menu month-picker-menu" role="dialog" aria-label={label}>
      <label><span>Bulan</span><select aria-label={`${label}, bulan`} value={month} onChange={(event) => onChange(`${year}-${String(event.target.value).padStart(2, "0")}`)}>{months.map((monthName, index) => <option key={monthName} value={index + 1}>{monthName}</option>)}</select></label>
      <label><span>Tahun</span><select aria-label={`${label}, tahun`} value={year} onChange={(event) => onChange(`${event.target.value}-${String(month).padStart(2, "0")}`)}>{Array.from({ length: 201 }, (_, index) => 1900 + index).map((yearOption) => <option key={yearOption} value={yearOption}>{yearOption}</option>)}</select></label>
    </div>}
  </div>;
}
// Navigasi langsung ke nomor halaman tabel.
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
// Halaman CRUD generik: mengambil data, mencari, memfilter, dan mengelola tabel.
function DataPage({ page, notify }: { page: PageKey; notify: (s: string) => void }) {
  const config = configs[page]!;
  const resource = apiResources[page]!;
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const isServiceTable = page === "layanan";
  const canAdd = page !== "pembayaran" && page !== "pemasukan";
  const tableFilterOptions = isServiceTable ? ["Semua Status", "Aktif", "Nonaktif"] : ["Semua Data", "Bulan Ini", "Bulan Lalu", "Tahun Ini"];
  const [tableFilter, setTableFilter] = useState(isServiceTable ? "Semua Status" : "Semua Data");
  const [modal, setModal] = useState<null | { type: "add" | "edit" | "detail"; row?: Row }>(null);
  const [deleteRow, setDeleteRow] = useState<Row | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [lookups, setLookups] = useState<{ customers: any[]; orders: any[] }>({ customers: [], orders: [] });
  const [lookupsLoading, setLookupsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const pageSize = useResponsivePageSize(10);
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));
  const effectivePage = Math.min(currentPage, pageCount);
  const filtered = rows.filter((r) => Object.entries(r).filter(([key]) => !key.startsWith("_")).map(([, value]) => value).join(" ").toLowerCase().includes(query.toLowerCase()));
  const loadRows = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(effectivePage), per_page: String(pageSize) });
      if (debouncedQuery.trim()) params.set("search", debouncedQuery.trim());
      if (isServiceTable) {
        if (tableFilter !== "Semua Status") params.set("status", tableFilter);
      } else {
        const range = tablePeriodRange(tableFilter);
        if (range) { params.set("from", range.from); params.set("to", range.to); }
      }
      const payload = await apiRequest<any>(`/${resource}?${params}`);
      setRows((payload.data || []).map((item: any) => normalizeApiRow(page, item))); setTotalCount(payload.total ?? payload.meta?.total ?? 0);
    }
    catch (error) { notify(error instanceof Error ? error.message : "Data gagal dimuat."); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    void loadRows();
  }, [page, effectivePage, pageSize, debouncedQuery, tableFilter]);
  useEffect(() => {
    const timer = window.setTimeout(() => { setCurrentPage(1); setDebouncedQuery(query); }, 280);
    return () => window.clearTimeout(timer);
  }, [query]);
  const openForm = (type: "add" | "edit", row?: Row) => {
    setModal({ type, row });
    if ((page === "ukuran" || page === "pembayaran") && !lookups.customers.length && !lookups.orders.length) {
      setLookupsLoading(true);
      apiRequest<any>("/form-options").then((response) => setLookups({ customers: response.customers || [], orders: response.orders || [] })).catch((error) => notify(error instanceof Error ? error.message : "Data pilihan gagal dimuat.")).finally(() => setLookupsLoading(false));
    }
  };
  const pageRows = filtered;
  const total = null;
  const remove = async () => {
    if (!deleteRow) return;
    try { await apiRequest(`/${resource}/${deleteRow._id}`, { method: "DELETE" }); await loadRows(); setDeleteRow(null); notify("Data berhasil dihapus dari database."); }
    catch (error) { notify(error instanceof Error ? error.message : "Data gagal dihapus."); }
  };
  const save = async (form: FormData) => {
    const data: Record<string, FormDataEntryValue | boolean | number> = Object.fromEntries(form.entries());
    if (page === "layanan") data.is_active = data.is_active === "1";
    for (const key of ["customer_id", "order_id"]) if (typeof data[key] === "string" && data[key]) data[key] = Number(data[key]);
    try { await apiRequest(`/${resource}${modal?.type === "edit" ? `/${modal.row?._id}` : ""}`, { method: modal?.type === "edit" ? "PUT" : "POST", body: JSON.stringify(data) }); await loadRows(); setModal(null); notify("Perubahan berhasil disimpan ke database."); }
    catch (error) { notify(error instanceof Error ? error.message : "Data gagal disimpan."); }
  };
  const openDetail = async (row: Row) => {
    try { const response = await apiRequest<any>(`/${resource}/${row._id}`); setModal({ type: "detail", row: normalizeApiRow(page, response.data) }); }
    catch (error) { notify(error instanceof Error ? error.message : "Detail data gagal dimuat."); }
  };
  return <>
    <div className="page-heading"><div><h1>{config.title}</h1><p>{config.desc}</p></div>{canAdd && <Button icon={Plus} onClick={() => openForm("add")}>{config.button}</Button>}</div>
    {total && <div className="finance-overview"><StatCard label={page === "pemasukan" ? "Total Pemasukan Bulan Ini" : "Total Pengeluaran Bulan Ini"} value={total} icon={page === "pemasukan" ? ArrowUpRight : ArrowDownRight} tone={page === "pemasukan" ? "teal" : "amber"} change={page === "pemasukan" ? "18%" : undefined} /><div className="glass-card mini-chart"><PanelTitle title={`Grafik ${config.title}`} subtitle="Pergerakan selama bulan Mei" /><LineChart /></div></div>}
    <div className="glass-card data-panel">
      <div className="table-tools"><div className="search-box"><Search size={17} /><input value={query} onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }} placeholder={`Cari ${config.title.toLowerCase()}...`} /></div><div className="filter-group"><div className="filter-dropdown-with-icon">{!isServiceTable && <CalendarDays className="calendar-icon" size={16} />}<CustomDropdown label={isServiceTable ? "Filter status layanan" : "Filter periode data"} value={tableFilter} onChange={(value) => { setTableFilter(value); setCurrentPage(1); }} options={tableFilterOptions} mobileIcon={Equalizer} /></div></div></div>
      <div className="table-scroll" role="region" aria-label={`Tabel ${config.title}`} tabIndex={0}><table><thead><tr>{config.columns.map(([, label]) => <th key={label}>{label}</th>)}<th>Aksi</th></tr></thead>
        <tbody>{pageRows.map((row) => <tr key={row._id}>{config.columns.map(([key, label]) => <td key={key} data-label={label} className={key === "kode" ? "code" : ""}>{["status"].includes(key) ? <Badge>{row[key]}</Badge> : key === "nama" ? ["layanan", "ukuran", "pelanggan"].includes(page) ? <b>{row[key]}</b> : <div className="person-cell"><span>{(row[key] || "?").charAt(0)}</span><b>{row[key]}</b></div> : row[key]}</td>)}<td data-label="Aksi"><ActionMenu onDetail={() => void openDetail(row)} onEdit={() => openForm("edit", row)} onDelete={() => setDeleteRow(row)} /></td></tr>)}</tbody></table>
        {!filtered.length && <div className="empty-state"><span><Search size={19} /></span><b>{loading ? "Memuat data..." : "Data tidak ditemukan"}</b><p>{loading ? "Mengambil data dari database." : page === "pembayaran" ? "Pembayaran akan muncul otomatis setelah pesanan dibuat." : page === "pemasukan" ? "Pemasukan akan muncul otomatis setelah pembayaran pesanan dilunasi." : "Coba kata kunci lain atau tambahkan data baru."}</p></div>}</div>
      <div className="pagination"><span>Menampilkan {totalCount ? (effectivePage - 1) * pageSize + 1 : 0}–{Math.min(effectivePage * pageSize, totalCount)} dari {totalCount} data</span><div className="pagination-controls"><button aria-label="Halaman sebelumnya" disabled={effectivePage <= 1} onClick={() => setCurrentPage(effectivePage - 1)}><ChevronLeft size={15} /></button><PageJump key={effectivePage} page={effectivePage} pageCount={pageCount} onPageChange={setCurrentPage} /><button aria-label="Halaman berikutnya" disabled={effectivePage >= pageCount} onClick={() => setCurrentPage(effectivePage + 1)}><ChevronRight size={15} /></button></div></div>
    </div>
    {modal && <Modal title={`${modal.type === "add" ? "Tambah" : modal.type === "edit" ? "Edit" : "Detail"} ${config.title.replace("Data ", "")}`} detail={modal.type === "detail"} onClose={() => setModal(null)} onSave={save}>
      {modal.type === "detail" ? <EntityDetails page={page} row={modal.row} /> : lookupsLoading ? <div className="empty-state">Memuat pilihan formulir...</div> : <FormFields page={page} initial={modal.type === "edit" ? modal.row?._raw : undefined} customers={lookups.customers} orders={lookups.orders} />}
    </Modal>}
    {deleteRow && <Modal title="Hapus data ini?" submitLabel="Hapus data" pendingLabel="Menghapus..." onClose={() => setDeleteRow(null)} onSave={remove}><div className="confirm-box"><span><Trash2 size={22} /></span><p>Data yang telah dihapus tidak dapat dikembalikan. Pastikan data yang dipilih sudah benar.</p></div></Modal>}
  </>;
}

// Menyamakan struktur pesanan dari API dengan format yang dipakai tabel.
function normalizeOrder(item: any): Row {
  return { _id: item.id, _raw: item, kode: item.order_code, nama: item.customer?.name || "—", pesan: displayDate(item.order_date), selesai: displayDate(item.due_date), total: currency(item.total_amount), kerja: item.work_status, ambil: item.pickup_status, bayar: item.payment?.payment_status || "Belum Bayar" };
}
// Form khusus pesanan, termasuk pelanggan dan rincian layanan jahit.
function OrderFormFields({ customers, services }: { customers: any[]; services: any[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState([{ key: 0, garmentName: "", serviceId: "", measurementId: "", quantity: 1 }]);
  const [nextItemKey, setNextItemKey] = useState(1);
  const [measurements, setMeasurements] = useState<any[]>([]);
  const [orderHistory, setOrderHistory] = useState<any[]>([]);
  const [orderHistoryLoading, setOrderHistoryLoading] = useState(false);
  const serviceChoices = services.filter((item) => item.is_active).map((item) => ({ item, label: `${item.service_name} · ${currency(item.default_price)}` }));
  const measurementLabel = (item: any) => `${displayDate(item.measurement_date)} · #${item.id} · Dada ${item.chest_cm || "—"} cm · Pinggang ${item.waist_cm || "—"} cm`;
  const totalAmount = items.reduce((sum, item) => sum + Number(serviceChoices.find((choice) => String(choice.item.id) === item.serviceId)?.item.default_price || 0) * item.quantity, 0);
  useEffect(() => {
    setItems((current) => current.map((item) => ({ ...item, measurementId: "" })));
    if (!customerId) { setMeasurements([]); setOrderHistory([]); setOrderHistoryLoading(false); return; }
    let active = true;
    setOrderHistory([]);
    setOrderHistoryLoading(true);
    apiRequest<any>(`/measurements?customer_id=${encodeURIComponent(customerId)}&per_page=100`).then((response) => {
      if (!active) return;
      const customerMeasurements = response.data || [];
      setMeasurements(customerMeasurements);
      const latestMeasurementId = customerMeasurements[0]?.id ? String(customerMeasurements[0].id) : "";
      setItems((current) => current.map((item) => ({ ...item, measurementId: latestMeasurementId })));
    }).catch(() => { if (active) setMeasurements([]); });
    apiRequest<any>(`/customers/${encodeURIComponent(customerId)}`).then((response) => {
      if (active) setOrderHistory(response.data?.orders || []);
    }).catch(() => { if (active) setOrderHistory([]); }).finally(() => {
      if (active) setOrderHistoryLoading(false);
    });
    return () => { active = false; };
  }, [customerId]);
  return <div className="form-grid order-create-form">
    <section className="order-form-section span-2">
      <div className="order-section-heading"><b>Informasi pesanan</b><span>Pilih pelanggan dan jadwal pengerjaan.</span></div>
      <div className="order-header-fields">
        <label><span>Pelanggan</span><CustomerPicker label="Pilih pelanggan" customers={customers} value={customerId} onChange={setCustomerId} /></label>
        <label><span>Tanggal pesanan</span><input name="order_date" type="date" defaultValue={today} required /></label>
        <label><span>Tanggal selesai</span><input name="due_date" type="date" /></label>
        <label className="order-notes-field"><span>Catatan pekerjaan</span><textarea name="notes" placeholder="Detail model atau kebutuhan pelanggan" /></label>
      </div>
      {customerId && <section className="order-history-preview" aria-label="Riwayat pesanan pelanggan">
        <div className="order-history-heading"><b>Riwayat pesanan pelanggan</b><span>{orderHistoryLoading ? "Memuat…" : `${orderHistory.length} pesanan`}</span></div>
        {orderHistoryLoading ? <p className="order-history-empty">Memuat semua pesanan pelanggan…</p> : orderHistory.length ? <div className="order-history-list">{orderHistory.map((order) => <article className="order-history-row" key={order.id}>
          <div><b>{order.order_code}</b><span>{displayDate(order.order_date)} · {order.work_status} · {order.payment?.payment_status || "Belum Bayar"}</span></div>
          <strong>{currency(order.total_amount)}</strong>
          <small>{(order.details || []).map((detail: any) => `${detail.garment_name} ×${detail.quantity}`).join(" · ") || "Belum ada rincian pakaian"}</small>
        </article>)}</div> : <p className="order-history-empty">Pelanggan ini belum memiliki pesanan sebelumnya.</p>}
      </section>}
    </section>
    <div className="order-items span-2">
      <input type="hidden" name="detail_count" value={items.length} />
      <div className="order-items-heading"><div><b>Daftar pakaian</b><small>Tambahkan satu baris untuk setiap pakaian atau layanan.</small></div><span>{items.length} item</span></div>
      {items.map((item, index) => {
        const field = `details.${index}`;
        const service = serviceChoices.find((choice) => String(choice.item.id) === item.serviceId)?.item;
        const unitPrice = Number(service?.default_price || 0);
        const measurement = measurements.find((entry) => String(entry.id) === item.measurementId);
        const serviceLabel = serviceChoices.find((choice) => String(choice.item.id) === item.serviceId)?.label || "Pilih layanan";
        return <div className="order-item-card" key={item.key}>
          <div className="order-item-title"><b>Pakaian {index + 1}</b>{items.length > 1 && <button type="button" className="order-item-remove" aria-label={`Hapus pakaian ${index + 1}`} onClick={() => setItems((current) => current.filter((entry) => entry.key !== item.key))}><Trash2 size={15} /></button>}</div>
          <div className="order-item-fields">
            <label><span>Nama pakaian</span><input name={`${field}.garment_name`} value={item.garmentName} onChange={(event) => setItems((current) => current.map((entry) => entry.key === item.key ? { ...entry, garmentName: event.target.value } : entry))} required placeholder="Contoh: Kebaya modern" /></label>
            <label><span>Layanan</span><CustomDropdown label={`Layanan pakaian ${index + 1}`} name={`${field}.service_id`} options={["Pilih layanan", ...serviceChoices.map((choice) => choice.label)]} optionValues={["", ...serviceChoices.map((choice) => choice.item.id)]} value={serviceLabel} onChange={(label) => setItems((current) => current.map((entry) => entry.key === item.key ? { ...entry, serviceId: String(serviceChoices.find((choice) => choice.label === label)?.item.id || "") } : entry))} /></label>
            <label><span>Ukuran pelanggan</span><CustomDropdown label={`Ukuran pakaian ${index + 1}`} name={`${field}.measurement_id`} options={["Tanpa data ukuran", ...measurements.map(measurementLabel)]} optionValues={["", ...measurements.map((entry) => entry.id)]} value={measurement ? measurementLabel(measurement) : "Tanpa data ukuran"} onChange={(label) => { const match = measurements.find((entry) => measurementLabel(entry) === label); setItems((current) => current.map((entry) => entry.key === item.key ? { ...entry, measurementId: String(match?.id || "") } : entry)); }} /></label>
            <label><span>Jumlah</span><input name={`${field}.quantity`} type="number" min="1" value={item.quantity} onChange={(event) => setItems((current) => current.map((entry) => entry.key === item.key ? { ...entry, quantity: Math.max(1, Number(event.target.value) || 1) } : entry))} required /></label>
          </div>
          <div className="order-item-price"><span>Harga layanan <b>{service ? currency(unitPrice) : "Pilih layanan"}</b></span><span>Subtotal <b>{currency(unitPrice * item.quantity)}</b></span></div>
          <input type="hidden" name={`${field}.unit_price`} value={service ? unitPrice : ""} />
        </div>;
      })}
      <Button secondary icon={Plus} onClick={() => { setItems((current) => [...current, { key: nextItemKey, garmentName: "", serviceId: "", measurementId: measurements[0]?.id ? String(measurements[0].id) : "", quantity: 1 }]); setNextItemKey((key) => key + 1); }}>Tambah pakaian</Button>
    </div>
    {customerId && measurements.length === 0 && <p className="order-measurement-note span-2">Pelanggan ini belum memiliki data ukuran. Pesanan tetap dapat dibuat, atau tambahkan ukuran dari menu Data Ukuran.</p>}
    <div className="order-total span-2"><span>Total biaya · {items.length} item</span><strong>{currency(totalAmount)}</strong></div>
  </div>;
}
// Halaman daftar pesanan dengan alur status kerja, pembayaran, dan pengambilan.
function OrdersPage({ notify }: { notify: (s: string) => void }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState({ total_units: 0, waiting: 0, processing: 0, done: 0 });
  const [rows, setRows] = useState<Row[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [formOptionsLoading, setFormOptionsLoading] = useState(false);
  const [formOptionsLoaded, setFormOptionsLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua Status");
  const [modal, setModal] = useState<null | "add" | "detail" | "status" | "edit" | "label">(null);
  const [selected, setSelected] = useState<Row>({ _raw: {}, kode: "", nama: "", pesan: "", kerja: "Menunggu", ambil: "Belum Diambil", bayar: "Belum Bayar" });
  const [deleteRow, setDeleteRow] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const pageSize = useResponsivePageSize(10);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const effectivePage = Math.min(currentPage, pageCount);
  const loadRows = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(effectivePage), per_page: String(pageSize) });
      if (debouncedQuery.trim()) params.set("search", debouncedQuery.trim());
      if (statusFilter !== "Semua Status") params.set("status", statusFilter);
      const response = await apiRequest<any>(`/orders?${params}`);
      setRows((response.data || []).map(normalizeOrder)); setTotal(response.total ?? response.meta?.total ?? 0);
      if (response.stats) setStats(response.stats);
    } catch (error) { notify(error instanceof Error ? error.message : "Pesanan gagal dimuat."); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    void loadRows();
  }, [effectivePage, pageSize, debouncedQuery, statusFilter]);
  useEffect(() => {
    const timer = window.setTimeout(() => { setCurrentPage(1); setDebouncedQuery(query); }, 280);
    return () => window.clearTimeout(timer);
  }, [query]);
  const openAdd = () => {
    setModal("add");
    if (formOptionsLoaded || formOptionsLoading) return;
    setFormOptionsLoading(true);
    apiRequest<any>("/form-options").then((response) => { setCustomers(response.customers || []); setServices((response.services || []).filter((service: any) => service.is_active)); setFormOptionsLoaded(true); }).catch((error) => notify(error instanceof Error ? error.message : "Pilihan formulir gagal dimuat.")).finally(() => setFormOptionsLoading(false));
  };
  const open = async (type: "detail" | "status" | "edit", row: Row) => {
    if (type === "detail") {
      try { const response = await apiRequest<any>(`/orders/${row._id}`); setSelected(normalizeOrder(response.data)); }
      catch (error) { notify(error instanceof Error ? error.message : "Detail pesanan gagal dimuat."); return; }
    } else setSelected(row);
    setModal(type);
  };
  const save = async (form: FormData) => {
    const values = Object.fromEntries(form.entries());
    try {
      if (modal === "add") {
        const detailCount = Number(values.detail_count);
        const details = Array.from({ length: detailCount }, (_, index) => ({ service_id: Number(values[`details.${index}.service_id`]), measurement_id: values[`details.${index}.measurement_id`] ? Number(values[`details.${index}.measurement_id`]) : null, garment_name: values[`details.${index}.garment_name`], quantity: Number(values[`details.${index}.quantity`]), unit_price: Number(values[`details.${index}.unit_price`]), notes: values.notes }));
        const body = { customer_id: Number(values.customer_id), order_date: values.order_date, due_date: values.due_date || null, notes: values.notes, details };
        await apiRequest("/orders", { method: "POST", body: JSON.stringify(body) });
      } else {
        await apiRequest(`/orders/${selected._id}`, { method: "PUT", body: JSON.stringify({ due_date: values.due_date || null, work_status: values.work_status, pickup_status: values.pickup_status }) });
      }
      await loadRows(); setModal(null); notify("Pesanan berhasil disimpan ke database.");
    } catch (error) { notify(error instanceof Error ? error.message : "Pesanan gagal disimpan."); }
  };
  const remove = async () => {
    if (!deleteRow) return;
    try { await apiRequest(`/orders/${deleteRow._id}`, { method: "DELETE" }); await loadRows(); setDeleteRow(null); notify("Pesanan berhasil dihapus dari database."); }
    catch (error) { notify(error instanceof Error ? error.message : "Pesanan gagal dihapus."); }
  };
  return <>
    <div className="page-heading"><div><h1>Data Pesanan</h1><p>Kelola seluruh pesanan dan status pengerjaan AYA Tailor.</p></div><Button icon={Plus} onClick={openAdd}>Tambah Pesanan</Button></div>
    <div className="order-stats"><StatCard label="Total Unit Pesanan" value={String(stats.total_units)} icon={ShoppingBag} /><StatCard label="Unit Menunggu" value={String(stats.waiting)} icon={Time} tone="amber" /><StatCard label="Unit Diproses" value={String(stats.processing)} icon={Scissors} tone="blue" /><StatCard label="Unit Selesai" value={String(stats.done)} icon={CheckboxCircle} tone="teal" /></div>
    <div className="glass-card data-panel">
      <div className="table-tools"><div className="search-box"><Search size={17} /><input value={query} onChange={(event) => { setQuery(event.target.value); setCurrentPage(1); }} placeholder="Cari kode atau pelanggan..." /></div><div className="filter-group"><CustomDropdown label="Filter status pesanan" value={statusFilter} onChange={(value) => { setStatusFilter(value); setCurrentPage(1); }} options={["Semua Status", "Menunggu", "Diproses", "Selesai", "Dibatalkan"]} /></div></div>
      <div className="table-scroll orders-table-scroll" role="region" aria-label="Tabel pesanan" tabIndex={0}><table><thead><tr><th>Kode Pesanan</th><th>Pelanggan</th><th>Tanggal Pesanan</th><th>Tanggal Selesai</th><th>Total Biaya</th><th>Pengerjaan</th><th>Pengambilan</th><th>Pembayaran</th><th>Aksi</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row._id}><td data-label="Kode Pesanan" className="code">{row.kode}</td><td data-label="Pelanggan"><b>{row.nama}</b></td><td data-label="Tanggal Pesanan">{row.pesan}</td><td data-label="Tanggal Selesai">{row.selesai}</td><td data-label="Total Biaya"><b>{row.total}</b></td><td data-label="Status Kerja"><button className="clean" onClick={() => void open("status", row)}><Badge>{row.kerja}</Badge></button></td><td data-label="Pengambilan"><Badge>{row.ambil}</Badge></td><td data-label="Pembayaran"><Badge>{row.bayar}</Badge></td><td data-label="Aksi"><div className="actions"><button aria-label="Lihat pesanan" onClick={() => void open("detail", row)}><Eye size={16} /></button><button aria-label="Edit pesanan" onClick={() => void open("edit", row)}><Pencil size={16} /></button><button className="danger" aria-label="Hapus pesanan" onClick={() => setDeleteRow(row)}><Trash2 size={16} /></button></div></td></tr>)}</tbody></table>
        {!rows.length && <div className="empty-state"><span><Search size={19} /></span><b>{loading ? "Memuat data..." : "Belum ada pesanan"}</b><p>{loading ? "Mengambil pesanan dari database." : "Tambahkan pesanan untuk mulai mencatat pekerjaan."}</p></div>}
      </div>
      <div className="pagination"><span>Menampilkan {total ? (effectivePage - 1) * pageSize + 1 : 0}–{Math.min(effectivePage * pageSize, total)} dari {total} pesanan</span><div className="pagination-controls"><button aria-label="Halaman sebelumnya" disabled={effectivePage <= 1} onClick={() => setCurrentPage(effectivePage - 1)}><ChevronLeft size={15} /></button><PageJump key={effectivePage} page={effectivePage} pageCount={pageCount} onPageChange={setCurrentPage} /><button aria-label="Halaman berikutnya" disabled={effectivePage >= pageCount} onClick={() => setCurrentPage(effectivePage + 1)}><ChevronRight size={15} /></button></div></div>
    </div>
    {modal === "add" && <Modal title="Tambah Pesanan" wide submitLabel="Simpan Pesanan" onClose={() => setModal(null)} onSave={save}>{formOptionsLoading ? <div className="empty-state">Memuat pelanggan dan layanan...</div> : <OrderFormFields customers={customers} services={services} />}</Modal>}
    {(modal === "edit" || modal === "status") && <Modal title={modal === "edit" ? "Edit Pesanan" : "Perbarui Status Pesanan"} onClose={() => setModal(null)} onSave={save}><div className="form-grid"><label><span>Status pengerjaan</span><CustomDropdown name="work_status" label="Status pengerjaan" defaultValue={selected.kerja} options={["Menunggu", "Diproses", "Selesai", "Dibatalkan"]} /></label><label><span>Status pengambilan</span><CustomDropdown name="pickup_status" label="Status pengambilan" defaultValue={selected.ambil} options={["Belum Diambil", "Sudah Diambil"]} disabled={selected.kerja !== "Selesai" || selected.bayar !== "Lunas"} /></label><label><span>Tanggal selesai</span><input type="date" name="due_date" defaultValue={selected._raw.due_date?.slice(0, 10) || ""} /></label></div><div className="info-callout"><Activity size={18} /><p>{selected.kerja !== "Selesai" ? <>Simpan pengerjaan sebagai <b>Selesai</b>, lalu buka Edit lagi untuk mengaktifkan pilihan pengambilan.</> : selected.bayar !== "Lunas" ? <>Pembayaran harus <b>Lunas</b> sebelum pesanan dapat ditandai sudah diambil.</> : <>Pengerjaan sudah selesai dan pembayaran lunas. Status pengambilan dapat diperbarui.</>}</p></div></Modal>}
    {modal === "detail" && <Modal title="Detail Pesanan" detail onClose={() => setModal(null)}><div className="order-detail-head"><div><p>Kode Pesanan</p><strong>{selected.kode}</strong></div><Button icon={Printer} secondary onClick={() => setModal("label")}>Cetak Label</Button></div><div className="detail-list"><div><span>Pelanggan</span><b>{selected.nama}</b></div>{(selected._raw.details || []).map((detail: any) => <div key={detail.id}><span>{detail.garment_name} · {detail.service?.service_name || "Layanan"}{detail.measurement ? ` · Ukuran ${displayDate(detail.measurement.measurement_date)}` : ""}</span><b>{detail.quantity} × {currency(detail.unit_price)}{detail.measurement ? ` · ${measurementSummary(detail.measurement)}` : ""}</b></div>)}{!(selected._raw.details || []).some((detail: any) => detail.measurement_id) && <div><span>Data ukuran</span><b>Belum ada ukuran terhubung ke pesanan ini</b></div>}<div><span>Total Biaya</span><b>{selected.total}</b></div><div><span>Tanggal pesanan</span><b>{selected.pesan}</b></div><div><span>Tanggal selesai</span><b>{selected.selesai}</b></div><div><span>Pengerjaan</span><Badge>{selected.kerja}</Badge></div><div><span>Pengambilan</span><Badge>{selected.ambil}</Badge></div><div><span>Pembayaran</span><Badge>{selected.bayar}</Badge></div></div></Modal>}
    {modal === "label" && <LabelModal order={selected} onClose={() => setModal(null)} />}
    {deleteRow && <Modal title="Hapus pesanan ini?" submitLabel="Hapus pesanan" pendingLabel="Menghapus..." onClose={() => setDeleteRow(null)} onSave={remove}><div className="confirm-box"><span><Trash2 size={22} /></span><p>Pesanan dengan status lunas atau pemasukan terkait tidak dapat dihapus agar riwayat transaksi tetap utuh.</p></div></Modal>}
  </>;
}

// Buat struk PNG pada lebar printable XPrinter 58 mm (384 dot pada 203 dpi).
async function makeThermalReceiptFile(order: Row, details: any[], totalQuantity: number): Promise<File> {
  const width = 384;
  const margin = 18;
  const right = width - margin;
  const contentWidth = right - margin;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = 8192;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Tidak dapat menyiapkan gambar struk.");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, canvas.height);
  context.fillStyle = "#000";
  context.textBaseline = "top";
  let y = 18;

  const font = (size: number) => `400 ${size}px "Roboto Mono", "Courier New", monospace`;
  const wrap = (value: string, maxWidth: number, size: number): string[] => {
    context.font = font(size);
    const lines: string[] = [];
    let line = "";
    for (const word of String(value || "—").split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (context.measureText(candidate).width <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const character of word) {
        const next = line + character;
        if (line && context.measureText(next).width > maxWidth) {
          lines.push(line);
          line = character;
        } else line = next;
      }
    }
    if (line) lines.push(line);
    return lines.length ? lines : ["—"];
  };
  const addText = (value: string, options: { size?: number; align?: CanvasTextAlign; x?: number; maxWidth?: number; gap?: number } = {}) => {
    const size = options.size || 24;
    const x = options.x ?? margin;
    const maxWidth = options.maxWidth ?? contentWidth;
    const align = options.align || "left";
    const lineHeight = size * 1.3;
    context.font = font(size);
    context.textAlign = align;
    for (const line of wrap(value, maxWidth, size)) {
      const drawX = align === "center" ? x + maxWidth / 2 : align === "right" ? x + maxWidth : x;
      context.fillText(line, drawX, y);
      y += lineHeight;
    }
    y += options.gap ?? 0;
  };
  const addPair = (label: string, value: string) => {
    context.font = font(24);
    const labelText = `${label}:`;
    const valueText = String(value || "—");
    if (context.measureText(labelText).width + context.measureText(valueText).width + 14 <= contentWidth) {
      context.textAlign = "left";
      context.fillText(labelText, margin, y);
      context.textAlign = "right";
      context.fillText(valueText, right, y);
      y += 32;
    } else {
      addText(labelText, { size: 24, gap: 0 });
      addText(valueText, { size: 24, align: "right", gap: 0 });
    }
  };
  const addDivider = () => {
    context.save();
    context.setLineDash([6, 5]);
    context.beginPath();
    context.moveTo(margin, y + 2);
    context.lineTo(right, y + 2);
    context.strokeStyle = "#000";
    context.lineWidth = 2;
    context.stroke();
    context.restore();
    y += 18;
  };

  addText("AYA TAILOR", { size: 30, align: "center", gap: 2 });
  addText("STRUK PESANAN", { size: 22, align: "center", gap: 12 });
  addPair("Kode", order.kode);
  addPair("Tanggal", order.pesan);
  addPair("Pelanggan", order.nama);
  addDivider();
  if (details.length) {
    details.forEach((item: any, index: number) => {
      const quantity = Number(item.quantity || 0);
      const unitPrice = Number(item.unit_price || 0);
      addText(`${index + 1}. ${item.garment_name || "Pakaian"}`, { size: 24, gap: 0 });
      if (item.service?.service_name) addText(`  ${item.service.service_name}`, { size: 22, gap: 0 });
      addPair(`${quantity} × ${currency(unitPrice)}`, currency(quantity * unitPrice));
      y += 5;
    });
  } else addText("Rincian pesanan tidak tersedia", { size: 24 });
  addDivider();
  addPair("Total unit", String(totalQuantity));
  addPair("Total", order.total);
  addPair("Pembayaran", order.bayar);
  addDivider();
  addText("Terima kasih", { size: 24, align: "center", gap: 0 });
  addText("Simpan struk ini bersama pakaian", { size: 21, align: "center" });

  const output = document.createElement("canvas");
  output.width = width;
  output.height = Math.ceil(y + margin);
  const outputContext = output.getContext("2d");
  if (!outputContext) throw new Error("Tidak dapat menyiapkan gambar struk.");
  outputContext.drawImage(canvas, 0, 0, width, output.height, 0, 0, width, output.height);
  const blob = await new Promise<Blob>((resolve, reject) => output.toBlob((value) => value ? resolve(value) : reject(new Error("Gambar struk gagal dibuat.")), "image/png"));
  const safeCode = String(order.kode || "pesanan").replace(/[^a-z0-9_-]/gi, "-");
  return new File([blob], `struk-${safeCode}.png`, { type: "image/png" });
}

// Pratinjau label cetak untuk identitas dan ringkasan pesanan.
function LabelModal({ order, onClose }: { order: Row; onClose: () => void }) {
  const modalRoot = document.querySelector(".app-shell") || document.body;
  const details = order._raw?.details || [];
  const totalQuantity = details.reduce((sum: number, item: any) => sum + Number(item.quantity || 0), 0);
  const printLabel = async () => {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (isMobile && navigator.share && navigator.canShare) {
      try {
        const file = await makeThermalReceiptFile(order, details, totalQuantity);
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: `Struk ${order.kode}` });
          return;
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    const label = document.querySelector<HTMLElement>(".thermal-label");
    if (!label) return;

    // Print the receipt alone so app layout and mobile browser styles cannot scale it.
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      window.alert("Izinkan pop-up AYWISE agar struk dapat dicetak.");
      return;
    }

    printWindow.document.open();
    printWindow.document.write(`<!doctype html>
      <html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <title>Struk Pesanan AYWISE</title>
      <style>
        @page { size: auto; margin: 5mm; }
        * { box-sizing: border-box; }
        html, body { width: 48mm; margin: 0; padding: 0; background: #fff; color: #000; }
        body { font: 10pt/1.25 "Roboto Mono", "Courier New", monospace; }
        .thermal-label { width: 48mm; max-width: 48mm; margin: 0 auto; padding: 1.5mm; background: #fff; font: 10pt/1.25 "Roboto Mono", "Courier New", monospace; font-weight: 400; overflow: visible; }
        .thermal-label * { font-weight: 400 !important; }
        .thermal-brand { display: flex; flex-direction: column; align-items: center; gap: 1mm; padding: 1mm 0 2mm; border-bottom: 1px dashed #111; text-align: center; }
        .thermal-shop-name { font-size: 12pt; }
        .thermal-brand > span:last-child { font-size: 9pt; }
        .thermal-meta { padding: 1.5mm 0; }
        .thermal-meta > div, .thermal-totals > div { display: flex; justify-content: space-between; align-items: flex-start; gap: 2mm; padding: 1mm 0; font-size: 10pt; line-height: 1.25; }
        .thermal-meta > div > :last-child, .thermal-totals > div > :last-child { min-width: 0; text-align: right; overflow-wrap: anywhere; }
        .thermal-divider { width: 100%; border-top: 1px dashed #111; }
        .thermal-items { padding: 1mm 0; }
        .thermal-item { padding: 1.5mm 0; font-size: 10pt; line-height: 1.25; }
        .thermal-item-name, .thermal-item-service { overflow-wrap: anywhere; }
        .thermal-item-price { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2mm; padding: 1mm 0; font-size: 10pt; line-height: 1.25; }
        .thermal-item-price > :last-child { text-align: right; }
        .thermal-item-service { padding-top: .5mm; font-size: 9pt; }
        .thermal-totals { padding: 1mm 0; }
        .thermal-totals > div { padding: .8mm 0; }
        .thermal-totals > div:nth-child(2) { font-size: 11pt; }
        .thermal-note { padding-top: 2mm; border-top: 1px dashed #111; text-align: center; font-size: 9pt; line-height: 1.3; }
        @media print { html, body { width: 48mm; } .thermal-label { break-inside: avoid; } }
      </style></head><body>${label.outerHTML}</body></html>`);
    printWindow.document.close();
    printWindow.onafterprint = () => printWindow.close();
    window.setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 250);
  };

  return createPortal(
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal label-modal" role="dialog" aria-modal="true" aria-labelledby="aywise-label-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div><p className="eyebrow">PREVIEW THERMAL</p><h2 id="aywise-label-title">Label Identitas Pakaian</h2></div>
          <button type="button" aria-label="Tutup preview label" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="label-stage">
          <div className="thermal-label">
            <header className="thermal-brand"><span className="thermal-shop-name">AYA TAILOR</span><span>STRUK PESANAN</span></header>
            <section className="thermal-meta">
              <div><span>Kode</span><span>{order.kode}</span></div>
              <div><span>Tanggal</span><span>{order.pesan}</span></div>
              <div><span>Pelanggan</span><span>{order.nama}</span></div>
            </section>
            <div className="thermal-divider" />
            <section className="thermal-items" aria-label="Rincian pesanan">
              {details.length ? details.map((item: any, index: number) => {
                const quantity = Number(item.quantity || 0);
                const unitPrice = Number(item.unit_price || 0);
                return <div className="thermal-item" key={item.id || index}>
                  <div className="thermal-item-name">{index + 1}. {item.garment_name || "Pakaian"}</div>
                  <div className="thermal-item-price"><span>{quantity} × {currency(unitPrice)}</span><span>{currency(quantity * unitPrice)}</span></div>
                  {item.service?.service_name && <div className="thermal-item-service">{item.service.service_name}</div>}
                </div>;
              }) : <div className="thermal-item">Rincian pesanan tidak tersedia</div>}
            </section>
            <div className="thermal-divider" />
            <section className="thermal-totals">
              <div><span>Total unit</span><span>{totalQuantity}</span></div>
              <div><span>Total</span><span>{order.total}</span></div>
              <div><span>Pembayaran</span><span>{order.bayar}</span></div>
            </section>
            <footer className="thermal-note">Terima kasih<br />Simpan struk ini bersama pakaian</footer>
          </div>
        </div>
        <div className="modal-foot"><p className="label-print-help">Di HP, pilih Thermer dari menu Bagikan untuk mengirim struk ke printer Bluetooth. Di laptop, dialog cetak akan terbuka.</p><Button icon={Printer} onClick={printLabel}>Cetak Label</Button></div>
      </div>
    </div>,
    modalRoot,
  );
}

// Halaman laporan periodik beserta ringkasan keuangan.
function ReportsPage() {
  const [selectedMonth, setSelectedMonth] = useState(() => currentMonthRange().from.slice(0, 7));
  const [month, setMonth] = useState(selectedMonth);
  const [transactionPage, setTransactionPage] = useState(1);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { let active = true; setLoading(true); apiRequest<any>(`/dashboard?month=${month}`).then((response) => { if (active) setData(response.data); }).catch(() => { if (active) setData(null); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [month]);
  useEffect(() => { setTransactionPage(1); }, [month]);
  const stats = data?.stats;
  const trends: TrendPoint[] = data?.trends || [];
  const transactions: Row[] = data?.transactions || [];
  const transactionPageSize = useResponsivePageSize(5);
  const transactionPageCount = Math.max(1, Math.ceil(transactions.length / transactionPageSize));
  const effectiveTransactionPage = Math.min(transactionPage, transactionPageCount);
  const pageTransactions = transactions.slice((effectiveTransactionPage - 1) * transactionPageSize, effectiveTransactionPage * transactionPageSize);
  const monthText = new Date(`${month}-01T00:00:00`).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  const downloadReport = () => {
    if (loading || !data) return;
    const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
    const transactions = data.transactions || [];
    const transactionRows = transactions.length
      ? transactions.map((row: any, index: number) => `<tr class="${index % 2 ? "odd" : ""}"><td>${escapeHtml(displayDate(row.date))}</td><td class="reference">${escapeHtml(row.reference || "—")}</td><td>${escapeHtml(row.description || "—")}</td><td>${escapeHtml(row.type || "—")}</td><td class="amount">${Number(row.amount || 0)}</td></tr>`).join("")
      : '<tr><td colspan="5" class="empty">Belum ada transaksi pada periode ini</td></tr>';
    const report = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body{font-family:Arial,sans-serif;color:#243247}table{border-collapse:collapse;width:100%}td,th{padding:9px 12px;border:1px solid #dbe3ec} .title{font-size:22px;font-weight:bold;color:#173b35;padding:18px 12px 5px;border:0}.subtitle{color:#64748b;padding:0 12px 18px;border:0}.section{background:#173b35;color:#fff;font-weight:bold;text-align:left;padding:10px 12px}.metric-label{background:#f1f5f9;font-weight:bold;width:35%}.metric-value{font-weight:bold}.columns{background:#e8f1ee;color:#173b35;font-weight:bold}.odd{background:#f8fafc}.reference{mso-number-format:"\\@"}.amount{mso-number-format:"\\Rp\\ #,##0";text-align:right}.empty{color:#64748b;text-align:center;padding:18px}
    </style></head><body><table><colgroup><col style="width:18%"><col style="width:22%"><col style="width:34%"><col style="width:14%"><col style="width:18%"></colgroup><tr><td class="title" colspan="5">LAPORAN USAHA · AYA TAILOR</td></tr><tr><td class="subtitle" colspan="5">Periode: ${escapeHtml(monthText)}</td></tr><tr><td class="section" colspan="5">RINGKASAN BULANAN</td></tr><tr><td class="metric-label" colspan="3">Jumlah Unit Pesanan</td><td class="metric-value" colspan="2">${Number(stats?.orders ?? 0)}</td></tr><tr><td class="metric-label" colspan="3">Total Pelanggan</td><td class="metric-value" colspan="2">${Number(stats?.customers ?? 0)}</td></tr><tr><td class="metric-label" colspan="3">Total Pendapatan</td><td class="metric-value amount" colspan="2">${Number(stats?.revenue ?? 0)}</td></tr><tr><td class="metric-label" colspan="3">Total Pengeluaran</td><td class="metric-value amount" colspan="2">${Number(stats?.expenses ?? 0)}</td></tr><tr><td colspan="5" style="border:0;height:14px"></td></tr><tr><td class="section" colspan="5">RINCIAN TRANSAKSI</td></tr><tr class="columns"><th>Tanggal</th><th>Referensi</th><th>Keterangan</th><th>Jenis</th><th>Nominal (Rp)</th></tr>${transactionRows}</table></body></html>`;
    const url = URL.createObjectURL(new Blob([`\uFEFF${report}`], { type: "application/vnd.ms-excel;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `Laporan-Usaha-${month}.xls`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="report-page">
    <div className="page-heading"><div><h1>Laporan Usaha</h1><p>Ringkasan kinerja operasional dan keuangan AYA Tailor.</p></div><div className="heading-actions"><Button icon={Download} disabled={loading || !data} onClick={downloadReport}>Export Excel</Button></div></div>
    <p className="report-print-period">Periode laporan: {monthText}</p>
    <div className="glass-card report-filter"><div className="report-period-controls"><MonthPicker label="Pilih periode laporan" value={selectedMonth} onChange={setSelectedMonth} /><Button icon={Search} disabled={loading} onClick={() => setMonth(selectedMonth)}>Tampilkan</Button></div></div>
    <div className="stat-grid"><StatCard label="Jumlah Unit Pesanan" value={loading ? "Memuat…" : stats ? String(stats?.orders ?? "—") : "—"} icon={ClipboardList} change={stats?.orders_change_percent == null ? undefined : `${stats?.orders_change_percent}%`} /><StatCard label="Total Pelanggan" value={loading ? "Memuat…" : String(stats?.customers ?? "—")} icon={Users} tone="teal" /><StatCard label="Total Pendapatan" value={loading ? "Memuat…" : stats ? idr(stats.revenue) : "—"} icon={TrendingUp} change={stats?.revenue_change_percent == null ? undefined : `${stats?.revenue_change_percent}%`} tone="blue" /><StatCard label="Total Pengeluaran" value={loading ? "Memuat…" : stats ? idr(stats.expenses) : "—"} icon={Wallet} tone="amber" /></div>
    <div className="dashboard-grid report-charts"><div className="glass-card chart-panel"><PanelTitle title="Grafik Unit Pesanan" subtitle={`Perkembangan unit pakaian selama ${monthText}`} /><ChartSummary value={loading ? "Memuat…" : stats ? String(stats.orders) : "—"} caption="Total unit pesanan pada periode ini" change={stats?.orders_change_percent == null ? undefined : `${stats.orders_change_percent > 0 ? "+" : ""}${stats.orders_change_percent}%`} /><LineChart data={trends} metric="orders" /></div><div className="glass-card chart-panel"><PanelTitle title="Arus Keuangan" subtitle="Pemasukan dan pengeluaran" /><ChartSummary value={loading ? "Memuat…" : stats ? idr(stats.revenue) : "—"} caption="Total pemasukan pada periode ini" change={stats?.revenue_change_percent == null ? undefined : `${stats.revenue_change_percent > 0 ? "+" : ""}${stats.revenue_change_percent}%`} secondary={{ label: "Pengeluaran", value: loading ? "…" : stats ? idr(stats.expenses) : "—" }} /><LineChart data={trends} dual /></div></div>
    <div className="glass-card table-panel"><PanelTitle title="Ringkasan Transaksi" subtitle={`Transaksi pada ${monthText}`} /><div className="table-scroll" role="region" aria-label="Ringkasan transaksi" tabIndex={0}><table><thead><tr><th>Tanggal</th><th>Referensi</th><th>Keterangan</th><th>Jenis</th><th>Nominal</th></tr></thead><tbody>{pageTransactions.map((row: any, index: number) => <tr key={`${row.type}-${row.reference}-${(effectiveTransactionPage - 1) * transactionPageSize + index}`}><td data-label="Tanggal">{displayDate(row.date)}</td><td data-label="Referensi" className="code">{row.reference}</td><td data-label="Keterangan">{row.description || "—"}</td><td data-label="Jenis"><Badge>{row.type}</Badge></td><td data-label="Nominal"><b>{idr(row.amount)}</b></td></tr>)}</tbody></table>{!loading && !transactions.length && <div className="empty-state"><b>{data ? "Belum ada transaksi pada periode ini" : "Data transaksi gagal dimuat"}</b><p>Transaksi yang tersimpan akan tampil di sini.</p></div>}</div>{transactions.length > transactionPageSize && <div className="pagination report-pagination"><span>Menampilkan {(effectiveTransactionPage - 1) * transactionPageSize + 1}–{Math.min(effectiveTransactionPage * transactionPageSize, transactions.length)} dari {transactions.length} transaksi</span><div className="pagination-controls"><button aria-label="Halaman transaksi sebelumnya" disabled={effectiveTransactionPage <= 1} onClick={() => setTransactionPage(effectiveTransactionPage - 1)}><ChevronLeft size={15} /></button><PageJump key={effectiveTransactionPage} page={effectiveTransactionPage} pageCount={transactionPageCount} onPageChange={setTransactionPage} /><button aria-label="Halaman transaksi berikutnya" disabled={effectiveTransactionPage >= transactionPageCount} onClick={() => setTransactionPage(effectiveTransactionPage + 1)}><ChevronRight size={15} /></button></div></div>}</div>
  </div>;
}
// Halaman hasil analisis fuzzy untuk estimasi kondisi usaha.
function AnalysisPage() {
  const [month, setMonth] = useState(() => currentMonthRange().from.slice(0, 7));
  const [selectedMonth, setSelectedMonth] = useState(() => currentMonthRange().from.slice(0, 7));
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { let active = true; setLoading(true); apiRequest<any>(`/analysis?month=${month}`).then((response) => { if (active) setData(response.data); }).catch(() => { if (active) setData(null); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [month]);
  const monthText = new Date(`${month}-01T00:00:00`).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  const memberships = data?.membership || { orders: { low: 0, medium: 0, high: 0 }, revenue: { low: 0, medium: 0, high: 0 } };
  const output = data?.output_membership || { low: 0, medium: 0, high: 0 };
  const categoryTone = data?.category === "Tinggi" ? "high" : data?.category === "Rendah" ? "low" : "medium";
  return <>
    <div className="page-heading analysis-page-heading"><div><h1>Analisis Kondisi Usaha</h1><p>Ringkasan dan rekomendasi berdasarkan periode usaha yang dipilih.</p></div></div>
    <div className="glass-card analysis-period-card"><div className="analysis-period-heading"><div><p className="eyebrow">PERIODE ANALISIS</p><h2>Pilih bulan laporan</h2><p>Hasil analisis diperbarui dari transaksi yang tersimpan.</p></div><div className="analysis-period-controls"><MonthPicker label="Pilih periode analisis" value={selectedMonth} onChange={setSelectedMonth} /><Button icon={Search} disabled={loading || selectedMonth === month} onClick={() => setMonth(selectedMonth)}>Tampilkan</Button></div></div>
      {loading ? <div className="analysis-no-data">Memuat ringkasan dari database…</div> : data ? <div className="analysis-period-metrics"><div><span>Jumlah Unit Pesanan</span><strong>{data.total_orders}</strong><small>unit dari seluruh pesanan pada {monthText}</small></div><div><span>Total Pendapatan</span><strong>{idr(data.total_revenue)}</strong><small>pemasukan tercatat</small></div><div><span>Total Pengeluaran</span><strong>{idr(data.total_expenses)}</strong><small>pengeluaran tercatat</small></div></div> : <div className="analysis-no-data"><span><CalendarDays className="calendar-icon" size={18} /></span><div><b>Data analisis gagal dimuat</b><p>Periksa koneksi lalu pilih periode lagi.</p></div></div>}
    </div>
    {data && !loading && (data.no_data ? <div className="glass-card analysis-no-data"><span>—</span><div><b>Skor dan rekomendasi: —</b><p>Belum ada pesanan atau pemasukan pada periode ini. Hasil fuzzy akan tersedia setelah data dicatat.</p></div></div> : <>
      <div className="analysis-grid">
        <div className="glass-card fuzzy-summary"><PanelTitle title="Hasil Fuzzifikasi" subtitle={`Derajat keanggotaan dari data ${monthText}`} /><div className="fuzzy-bars">{[["Unit Pesanan", memberships.orders], ["Pendapatan", memberships.revenue]].flatMap(([label, values]: any) => [["Rendah", "low"], ["Sedang", "medium"], ["Tinggi", "high"]].map(([title, key]) => { const value = Number(values[key] || 0); return <div key={`${label}-${key}`}><span>{label} • <b>{title}</b></span><div><i className={`membership-${key}`} style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} /></div><strong>{value.toFixed(2).replace(".", ",")}</strong></div>; }))}</div></div>
        <div className="glass-card fuzzy-summary recommendation-inference"><PanelTitle title="Hasil Inferensi" subtitle="Nilai keluaran berdasarkan data periode" /><div className="fuzzy-bars">{[["Rendah", "low"], ["Sedang", "medium"], ["Tinggi", "high"]].map(([label, key]) => { const value = Number(output[key] || 0); return <div key={key}><span>Rekomendasi • <b>{label}</b></span><div><i className={`membership-${key}`} style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} /></div><strong>{value.toFixed(2).replace(".", ",")}</strong></div>; })}</div></div>
      </div>
      <div className="analysis-grid lower-analysis"><div className={`recommendation-card analyzed ${categoryTone}`} style={{ "--score-progress": `${Math.max(0, Math.min(100, Number(data.score || 0)))}%` } as React.CSSProperties}><div className="score-ring is-ready"><div><strong>{Number(data.score || 0).toLocaleString("id-ID")}</strong><span>/ 100</span></div></div><p>HASIL ANALISIS · {monthText.toUpperCase()}</p><h2>Prioritas rekomendasi: {data.category}</h2><p className="rec-text">{data.recommendation}</p>{data.category === "Tinggi" && <div className="recommendation-alert" role="status"><AlertCircle size={18} /><div><b>Perlu perhatian segera</b><span>Fokuskan tindakan pada faktor usaha yang paling menekan hasil periode ini.</span></div></div>}</div></div>
    </>)}
  </>;
}
// Form masuk yang meneruskan kredensial ke proses autentikasi aplikasi.
function Login({ onLogin }: { onLogin: (email: string, password: string, rememberMe: boolean) => Promise<void> }) {
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(""); setSubmitting(true);
    try { await onLogin(email, password, rememberMe); } catch (failure) { setError(failure instanceof Error ? failure.message : "Gagal masuk. Coba lagi."); }
    finally { setSubmitting(false); }
  };
  return <div className="login-page">
    <div className="login-brand-panel"><div className="brand-mark large"><BrandSymbol size={25} /><span>AYWISE</span></div><div className="login-visual sewing-workbench"><svg viewBox="0 0 720 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Meja kerja dengan mesin jahit di bawah lampu">
        <defs>
          <linearGradient id="atelier-wall" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#273447" /><stop offset="1" stopColor="#171b23" /></linearGradient>
          <linearGradient id="atelier-brick" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#526987" stopOpacity=".42" /><stop offset="1" stopColor="#101923" stopOpacity=".12" /></linearGradient>
          <radialGradient id="atelier-glow"><stop stopColor="#f3d49b" stopOpacity=".92" /><stop offset=".36" stopColor="#d7ae72" stopOpacity=".3" /><stop offset="1" stopColor="#d7ae72" stopOpacity="0" /></radialGradient>
          <linearGradient id="atelier-table" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#9d7955" /><stop offset="1" stopColor="#4c3b31" /></linearGradient>
          <linearGradient id="atelier-machine" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e3e5e7" /><stop offset="1" stopColor="#778392" /></linearGradient>
          <pattern id="atelier-bricks" width="112" height="54" patternUnits="userSpaceOnUse"><path d="M0 0H112M0 27H112M0 54H112M56 0V27M0 27V54M112 27V54" fill="none" stroke="#111a24" strokeOpacity=".62" strokeWidth="4" /><path d="M0 2H112M2 29H110" fill="none" stroke="#8192a6" strokeOpacity=".13" strokeWidth="1" /></pattern>
          <filter id="atelier-shadow" x="-.2" y="-.3" width="1.5" height="1.7"><feGaussianBlur stdDeviation="12" /></filter>
        </defs>
        <rect width="720" height="500" fill="url(#atelier-wall)" />
        <rect width="720" height="500" fill="url(#atelier-bricks)" />
        <rect width="720" height="500" fill="url(#atelier-bricks)" opacity=".8" />
        <ellipse cx="360" cy="180" rx="310" ry="240" fill="url(#atelier-glow)" />
        <path d="M310 0H410L438 88H282Z" fill="#0d1117" opacity=".56" />
        <path d="M288 72H432L416 92H304Z" fill="#35383a" />
        <path d="M303 88H417L410 99H310Z" fill="#f0d6a8" />
        <ellipse cx="360" cy="106" rx="92" ry="17" fill="#f4d7a5" opacity=".48" filter="url(#atelier-shadow)" />
        <path d="M0 366H720V500H0Z" fill="#171a1f" opacity=".52" />
        <path d="M76 342H646L624 365H95Z" fill="url(#atelier-table)" stroke="#c4a177" strokeOpacity=".55" strokeWidth="2" />
        <path d="M118 365H146L134 500H108Z" fill="#493b32" /><path d="M580 365H608L622 500H596Z" fill="#493b32" />
        <path d="M75 342H646" stroke="#d8bd96" strokeOpacity=".6" strokeWidth="3" />
        <ellipse cx="366" cy="344" rx="185" ry="18" fill="#06090e" opacity=".35" />
        <path d="M220 320H548V341H220Z" fill="#707b87" stroke="#d4d8dc" strokeWidth="2" />
        <path d="M255 319V220C255 194 274 176 300 176H408C450 176 473 200 482 238L500 291H442V265C442 246 429 235 411 235H386V319Z" fill="url(#atelier-machine)" stroke="#f1f2f3" strokeWidth="3" />
        <path d="M287 213H397C423 213 434 229 438 250L442 281H385V259H347V319H287Z" fill="#28323e" stroke="#aeb8c3" strokeWidth="2" />
        <path d="M385 258H443V319H385Z" fill="#8995a2" />
        <path d="M431 268V318" stroke="#e7e8e9" strokeWidth="3" />
        <path d="M430 318L422 331" stroke="#e7e8e9" strokeWidth="2" />
        <path d="M392 307H439" stroke="#c7cdd3" strokeWidth="3" />
        <circle cx="469" cy="215" r="25" fill="#596574" stroke="#e5e7e9" strokeWidth="4" /><circle cx="469" cy="215" r="7" fill="#cad0d6" />
        <path d="M319 176V146H353V176" fill="#c8cdd2" stroke="#eef0f1" strokeWidth="2" />
        <path d="M325 145V128H347V145M322 127H350L346 118H326Z" fill="#8793a0" stroke="#d8dce0" strokeWidth="2" />
        <path d="M336 118V95C336 90 340 88 344 89" fill="none" stroke="#ead6b2" strokeWidth="2" />
        <rect x="298" y="326" width="116" height="8" rx="3" fill="#d5d9dd" />
        <path d="M151 337C183 318 206 321 229 337L218 344H145Z" fill="#8195b6" />
        <path d="M152 336C174 332 195 334 218 341" fill="none" stroke="#d4dceb" strokeOpacity=".8" strokeWidth="2" />
        <path d="M514 335C547 322 574 325 600 342H505Z" fill="#343c48" />
        <path d="M520 333L546 328L570 335" fill="none" stroke="#829bc3" strokeWidth="2" />
        <path d="M92 350H631" stroke="#f0d6a8" strokeOpacity=".4" strokeWidth="2" />
      </svg></div><div className="brand-message"><h1>Kelola usaha jahit<br />lebih mudah dan terarah.</h1><p>Dari pesanan hingga analisis usaha, semuanya dalam satu sistem.</p></div>
    </div>
    <div className="login-form-panel"><div className="mobile-brand"><div className="brand-mark dark"><BrandSymbol size={22} /><span>AYWISE</span></div></div><form onSubmit={submit}><p className="eyebrow">SELAMAT DATANG</p><h2>Masuk ke AYWISE</h2><p>Sistem Informasi Manajemen Usaha Jahit</p><label><span>Email</span><div className="login-input"><UserRound size={18} /><input type="email" autoComplete="username" placeholder="Email pemilik usaha" value={email} onChange={(event) => setEmail(event.target.value)} required /></div></label><label><span>Password</span><div className="login-input"><LockKeyhole size={18} /><input type={show ? "text" : "password"} autoComplete="current-password" placeholder="Masukkan password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" aria-label={show ? "Sembunyikan password" : "Tampilkan password"} onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label><div className="login-options"><label><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /><span>Ingat saya</span></label></div>{error && <p className="login-error" role="alert">{error}</p>}<button className="login-button" disabled={submitting}>{submitting ? "Memeriksa akun..." : "Masuk ke Dashboard"} {!submitting && <ChevronRight size={18} />}</button></form><p className="copyright">© 2025 AYWISE • AYA Tailor</p></div>
  </div>;
}

// Placeholder sementara saat isi halaman sedang dimuat.
function PageSkeleton({ dashboard }: { dashboard: boolean }) {
  return <div className={`page-skeleton ${dashboard ? "dashboard-skeleton" : "table-skeleton"}`} aria-label="Memuat halaman" role="status">
    <span className="sr-only">Memuat halaman...</span>
    <div className="skeleton-heading"><div><i className="skeleton-line short" /><i className="skeleton-line title" /><i className="skeleton-line medium" /></div><i className="skeleton-button" /></div>
    <div className="skeleton-stats">{[1, 2, 3, 4].map((item) => <div className="skeleton-card" key={item}><i className="skeleton-icon" /><div><i className="skeleton-line medium" /><i className="skeleton-line value" /><i className="skeleton-line short" /></div></div>)}</div>
    {dashboard ? <><div className="skeleton-columns"><div className="skeleton-card skeleton-chart"><i className="skeleton-line medium" /><i className="skeleton-line short" /><i className="skeleton-chart-area" /></div><div className="skeleton-card skeleton-chart"><i className="skeleton-line medium" /><i className="skeleton-donut" /><i className="skeleton-line medium" /></div></div><div className="skeleton-columns lower"><div className="skeleton-card skeleton-table"><i className="skeleton-line medium" />{[1, 2, 3, 4].map((item) => <i className="skeleton-row" key={item} />)}</div><div className="skeleton-card skeleton-activity"><i className="skeleton-line medium" />{[1, 2, 3].map((item) => <i className="skeleton-row" key={item} />)}</div></div></> : <div className="skeleton-card skeleton-table"><div className="skeleton-toolbar"><i className="skeleton-input" /><i className="skeleton-button" /></div>{[1, 2, 3, 4, 5].map((item) => <i className="skeleton-row" key={item} />)}</div>}
  </div>;
}
// Jam yang diperbarui berkala pada area header aplikasi.
function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 1_000); return () => window.clearInterval(timer); }, []);
  const timeOptions: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  const compactTime = now.toLocaleTimeString("id-ID", timeOptions);
  const fullTime = now.toLocaleTimeString("id-ID", { ...timeOptions, second: "2-digit" });
  const seconds = fullTime.slice(compactTime.length);
  return <div className="topbar-clock" aria-label={`Waktu sekarang ${fullTime}`}><Time size={16} aria-hidden="true" /><time><span>{compactTime}</span><span className="topbar-clock-seconds">{seconds}</span></time></div>;
}

// Komponen akar yang mengatur sesi, navigasi, tema, dan notifikasi.
export default function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [user, setUser] = useState<{ id: number; name: string; email: string } | null>(null);
  const [page, setPage] = useState<PageKey>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [toast, setToast] = useState("");
  const [pageLoading, setPageLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(() => window.localStorage.getItem("aywise-theme") === "dark");
  const [authReady, setAuthReady] = useState(false);
  const currentLabel = useMemo(() => page === "analisis" ? "Analisis" : navItems.find((n) => n.key === page)?.label || "Dashboard", [page]);
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2600); };
  const toggleTheme = (button: HTMLButtonElement) => {
    const bounds = button.getBoundingClientRect();
    const root = document.documentElement;
    root.style.setProperty("--theme-origin-x", `${bounds.left + bounds.width / 2}px`);
    root.style.setProperty("--theme-origin-y", `${bounds.top + bounds.height / 2}px`);
    const updateTheme = () => setDarkMode((isDark) => !isDark);
    const transitionDocument = document as Document & { startViewTransition?: (callback: () => void) => unknown };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !transitionDocument.startViewTransition) updateTheme();
    else transitionDocument.startViewTransition(updateTheme);
  };
  useEffect(() => { window.localStorage.setItem("aywise-theme", darkMode ? "dark" : "light"); }, [darkMode]);
  useEffect(() => {
    if (!getAuthToken()) { setAuthReady(true); return; }
    apiRequest<{ data: { id: number; name: string; email: string } }>("/me").then((response) => { setUser(response.data); setLoggedIn(true); }).catch(() => clearAuthToken()).finally(() => setAuthReady(true));
  }, []);
  useEffect(() => {
    if (!loggedIn || !pageLoading) return;
    const timer = window.setTimeout(() => setPageLoading(false), 420);
    return () => window.clearTimeout(timer);
  }, [loggedIn, pageLoading, page]);
  if (!authReady) return <div className="auth-startup" aria-label="Memeriksa sesi"><BrandSymbol size={30} /><span>AYWISE</span></div>;
  if (!loggedIn) return <Login onLogin={async (email, password, rememberMe) => {
    const result = await apiRequest<{ data: { token: string; user: { id: number; name: string; email: string } } }>("/login", { method: "POST", body: JSON.stringify({ email, password }) });
    saveAuthToken(result.data.token, rememberMe);
    setUser(result.data.user);
    setPageLoading(true); setLoggedIn(true);
  }} />;
  const logout = async () => {
    try { await apiRequest("/logout", { method: "POST" }); } catch { /* The local session still needs to be cleared. */ }
    clearAuthToken(); setUser(null); setLoggedIn(false);
  };
  const navigate = (key: PageKey) => { if (key !== page) setPage(key); setSidebarOpen(false); };
  return <div className={`app-shell${sidebarExpanded ? " sidebar-expanded" : ""}${darkMode ? " dark-mode" : ""}`}>
    <aside className={(sidebarOpen ? "sidebar open" : "sidebar") + (sidebarExpanded ? " expanded" : "")}>
      <div className="sidebar-brand"><div className="sidebar-brand-top"><div className="brand-mark"><BrandSymbol size={21} /><span>AYWISE</span></div><button className="sidebar-expand-toggle" type="button" aria-label={sidebarExpanded ? "Ciutkan sidebar" : "Lebarkan sidebar"} title={sidebarExpanded ? "Ciutkan menu" : "Lebarkan menu"} onClick={() => setSidebarExpanded((expanded) => !expanded)}>{sidebarExpanded ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}</button><button className="sidebar-close" aria-label="Tutup menu" onClick={() => setSidebarOpen(false)}><X size={20} /></button></div></div>
      <nav><span className="nav-section">MENU UTAMA</span>{navItems.map(({ key, label, icon: Icon }) => <button key={key} title={label} aria-label={label} className={page === key ? "active" : ""} onClick={() => navigate(key)}><Icon size={19} className={page === key ? "nav-icon-active" : ""} /><span>{label}</span>{page === key && <i />}</button>)}</nav>
      <div className="sidebar-bottom"><button className="logout-button" onClick={() => void logout()}><LogOut size={19} /><span>Logout</span></button></div>
    </aside>
    {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}
    <div className="main-shell">
      <header className="topbar"><div className="top-left"><button className="menu-button" aria-label="Buka menu" onClick={() => setSidebarOpen(true)}><Menu size={21} /></button><div className="breadcrumb"><span>AYWISE</span><ChevronRight size={14} /><b>{currentLabel}</b></div></div><div className="top-actions"><LiveClock /><button className="theme-toggle" type="button" aria-label={darkMode ? "Aktifkan mode terang" : "Aktifkan mode gelap"} title={darkMode ? "Mode terang" : "Mode gelap"} aria-pressed={darkMode} onClick={(event) => toggleTheme(event.currentTarget)}><span className={`theme-icon-stack${darkMode ? " is-dark" : ""}`} aria-hidden="true"><Moon className="theme-moon" size={18} /><Sun className="theme-sun" size={18} /></span></button><div className="business-name"><div>{(user?.name || "AY").trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</div><span><b>{user?.name || "Pemilik"}</b></span></div></div></header>
      <main>
        {page === "dashboard" && <Dashboard goTo={navigate} darkMode={darkMode} />}
        {configs[page] && <DataPage key={page} page={page} notify={notify} />}
        {page === "pesanan" && <OrdersPage notify={notify} />}
        {page === "laporan" && <ReportsPage />}
        {page === "analisis" && <AnalysisPage />}
        {pageLoading && <div className="page-skeleton-overlay" aria-hidden="true"><PageSkeleton dashboard={page === "dashboard"} /></div>}
      </main>
    </div>
    {toast && <div className="toast"><span><Check size={16} /></span><div><b>Berhasil</b><p>{toast}</p></div><button onClick={() => setToast("")}><X size={16} /></button></div>}
  </div>;
}





