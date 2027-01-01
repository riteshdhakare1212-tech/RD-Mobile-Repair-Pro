import { RepairCategory } from '../types';

export const BRAND_LOGO_URL = '/src/assets/images/rd_logo_1798802971101.jpg';
export const REEL_CPU_URL = '/src/assets/images/reel_cpu_reball_1798802970072.jpg';
export const REEL_DISPLAY_URL = '/src/assets/images/reel_display_repair_1798802973736.jpg';
export const REEL_CHARGING_URL = '/src/assets/images/reel_charging_ic_1798802973784.jpg';
export const REEL_UFS_URL = '/src/assets/images/reel_ufs_chip_1798802973557.jpg';
export const PREMIUM_HERO_URL = '/src/assets/images/premium_schematic_hero_1798802975275.jpg';

export const CATEGORY_THUMBNAIL: Record<RepairCategory, string> = {
  [RepairCategory.CPU]: REEL_CPU_URL,
  [RepairCategory.UFS]: REEL_UFS_URL,
  [RepairCategory.EMMC]: REEL_UFS_URL,
  [RepairCategory.NETWORK_IC]: PREMIUM_HERO_URL,
  [RepairCategory.CHARGING]: REEL_CHARGING_URL,
  [RepairCategory.DISPLAY]: REEL_DISPLAY_URL,
  [RepairCategory.SOFTWARE]: PREMIUM_HERO_URL,
  [RepairCategory.HARDWARE]: REEL_CPU_URL,
};

export const THUMBNAIL_CHOICES: { label: string; url: string }[] = [
  { label: 'CPU Reballing', url: REEL_CPU_URL },
  { label: 'OLED Display', url: REEL_DISPLAY_URL },
  { label: 'Charging IC', url: REEL_CHARGING_URL },
  { label: 'UFS / eMMC', url: REEL_UFS_URL },
  { label: 'Micro-Soldering Lab', url: PREMIUM_HERO_URL },
];

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatCompactCount(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return String(num);
}

export function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'RD';
}
