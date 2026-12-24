import {
  MapPin,
  BadgeDollarSign,
  Smartphone,
  HeartPulse,
  ShoppingBag,
  Sparkles,
  Bus,
  Utensils,
  Coffee,
  Info,
  ShieldCheck,
  Car,
  Anchor,
  Wifi,
  Camera,
  Luggage,
  Building2,
  DoorOpen,
} from 'lucide-react';

export const POI_ICON_MAP = {
  MapPin,
  BadgeDollarSign,
  Smartphone,
  HeartPulse,
  ShoppingBag,
  Sparkles,
  Bus,
  Utensils,
  Coffee,
  Info,
  ShieldCheck,
  Car,
  Anchor,
  Wifi,
  Camera,
  Luggage,
  Building2,
  DoorOpen,
};

export const POI_ICON_OPTIONS = [
  { key: 'BadgeDollarSign', label: 'ATM / Đổi tiền' },
  { key: 'Smartphone', label: 'SIM 4G / Viễn thông' },
  { key: 'HeartPulse', label: 'Y tế / Sơ cứu' },
  { key: 'ShoppingBag', label: 'Miễn thuế / Mua sắm' },
  { key: 'Sparkles', label: 'Nhà vệ sinh (WC)' },
  { key: 'Bus', label: 'Xe Shuttle / Bus' },
  { key: 'Car', label: 'Bãi đón Taxi' },
  { key: 'Info', label: 'Quầy Thông tin' },
  { key: 'ShieldCheck', label: 'An ninh / Kiểm soát' },
  { key: 'Utensils', label: 'Ẩm thực / Nhà hàng' },
  { key: 'Coffee', label: 'Cà phê / Giải khát' },
  { key: 'Wifi', label: 'Điểm Wi-Fi' },
  { key: 'Anchor', label: 'Cầu bến / Tàu' },
  { key: 'Luggage', label: 'Gửi hành lý' },
  { key: 'Camera', label: 'Điểm check-in' },
  { key: 'Building2', label: 'Nhà ga hành khách' },
  { key: 'DoorOpen', label: 'Cổng ra / vào' },
  { key: 'MapPin', label: 'Ghim vị trí mặc định' },
];

export const CATEGORY_DEFAULT_ICON = {
  currency: 'BadgeDollarSign',
  sim: 'Smartphone',
  medical: 'HeartPulse',
  dutyfree: 'ShoppingBag',
  wc: 'Sparkles',
  shuttle: 'Bus',
};

export const POI_COLOR_OPTIONS = [
  { hex: '#0A2540', label: 'Xanh Hải Quân' },
  { hex: '#00A896', label: 'Xanh Ngọc CRIP' },
  { hex: '#E63946', label: 'Đỏ Khẩn Cấp' },
  { hex: '#D97706', label: 'Vàng Cam' },
  { hex: '#2563EB', label: 'Xanh Dương' },
  { hex: '#059669', label: 'Xanh Lá' },
  { hex: '#7C3AED', label: 'Tím' },
  { hex: '#DB2777', label: 'Hồng Đậm' },
];

export const POI_SIZE_OPTIONS = [
  { key: 'sm', label: 'Nhỏ', imgClass: 'w-7 h-7', btnPad: 'p-1.5', iconClass: 'w-3.5 h-3.5' },
  { key: 'md', label: 'Vừa', imgClass: 'w-9 h-9', btnPad: 'p-2', iconClass: 'w-4 h-4' },
  { key: 'lg', label: 'Lớn', imgClass: 'w-11 h-11', btnPad: 'p-2.5', iconClass: 'w-5 h-5' },
];

export const BUILTIN_PLACE_PHOTOS = [
  { url: '/images/places/poi-currency.jpg', label: 'Quầy Đổi tiền / ATM' },
  { url: '/images/places/poi-sim.jpg', label: 'Quầy SIM 4G' },
  { url: '/images/places/poi-medical.jpg', label: 'Phòng Y tế Cảng' },
  { url: '/images/places/poi-dutyfree.jpg', label: 'Cửa hàng Miễn thuế' },
  { url: '/images/places/poi-wc.jpg', label: 'Nhà vệ sinh (WC)' },
  { url: '/images/places/poi-shuttle.jpg', label: 'Trạm Shuttle Bus' },
  { url: '/images/places/bai-dai-beach.jpg', label: 'Bãi Dài Cam Ranh' },
  { url: '/images/places/tu-van-pagoda.jpg', label: 'Chùa Từ Vân' },
  { url: '/images/places/ponagar-towers.jpg', label: 'Tháp Bà Ponagar' },
  { url: '/images/places/dam-market.jpg', label: 'Chợ Đầm Nha Trang' },
  { url: '/images/places/i-resort-mud.jpg', label: 'Tắm bùn I-Resort' },
  { url: '/images/places/long-son-buddha.jpg', label: 'Chùa Long Sơn' },
];

export function getPoiSizeSpec(sizeKey) {
  return POI_SIZE_OPTIONS.find((s) => s.key === sizeKey) || POI_SIZE_OPTIONS[1];
}

export function getPoiIconComponent(iconKey) {
  return POI_ICON_MAP[iconKey] || MapPin;
}
