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

export function getPoiIconComponent(iconKey) {
  return POI_ICON_MAP[iconKey] || MapPin;
}
