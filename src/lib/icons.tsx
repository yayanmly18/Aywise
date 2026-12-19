import type { ComponentType, HTMLAttributes } from "react";

// Properti umum ikon agar ukuran, warna, dan atribut aksesibilitas konsisten.
type IconProps = Omit<HTMLAttributes<HTMLElement>, "color"> & {
  size?: number | string;
  color?: string;
};

// Membuat komponen ikon Remix; ikon aktif memakai varian filled.
function icon(lineName: string, fillName = lineName.replace(/-line$/, "-fill")): ComponentType<IconProps> {
  return function RemixIcon({ size = 20, color, className = "", style, ...props }) {
    const active = className.split(/\s+/).includes("nav-icon-active");
    return <i
      className={`ri ri-${active ? fillName : lineName}${className ? ` ${className}` : ""}`}
      style={{ ...style, fontSize: typeof size === "number" ? `${size}px` : size, color }}
      aria-hidden={props["aria-hidden"] ?? true}
      {...props}
    />;
  };
}

export const Activity = icon("pulse-line");
export const AlertCircle = icon("error-warning-line");
export const ArrowDownRight = icon("arrow-down-right-line");
export const ArrowUpRight = icon("arrow-up-right-line");
export const BarChart3 = icon("bar-chart-box-line");
export const CalendarDays = icon("calendar-2-line");
export const Check = icon("check-line");
export const CheckboxCircle = icon("checkbox-circle-line");
export const ChevronDown = icon("arrow-down-s-line");
export const ChevronLeft = icon("arrow-left-s-line");
export const ChevronRight = icon("arrow-right-s-line");
export const CircleDollarSign = icon("money-dollar-circle-line");
export const ClipboardList = icon("file-list-3-line");
export const CreditCard = icon("bank-card-line");
export const Download = icon("download-2-line");
export const Equalizer = icon("equalizer-line");
export const Eye = icon("eye-line");
export const EyeOff = icon("eye-off-line");
export const FileBarChart = icon("file-chart-line");
export const LockKeyhole = icon("lock-2-line");
export const LogOut = icon("logout-box-r-line");
export const Menu = icon("menu-2-line");
export const Moon = icon("moon-line");
export const MoreHorizontal = icon("more-2-line");
export const Pencil = icon("edit-2-line");
export const Plus = icon("add-line");
export const Printer = icon("printer-line");
export const Ruler = icon("ruler-2-line");
export const Scissors = icon("scissors-2-line");
export const Search = icon("search-line");
export const Shirt = icon("t-shirt-2-line");
export const Sparkles = icon("sparkling-2-line");
export const Sun = icon("sun-line");
export const ShoppingBag = icon("shopping-bag-3-line");
export const Time = icon("time-line");
export const Trash2 = icon("delete-bin-6-line");
export const TrendingUp = icon("line-chart-line");
export const UserRound = icon("user-3-line");
export const Users = icon("team-line");
export const Wallet = icon("wallet-3-line");
export const X = icon("close-line");
