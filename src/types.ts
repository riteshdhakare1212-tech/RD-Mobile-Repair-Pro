export enum AppTab {
  CUSTOMERS = 'customers',
  REELS = 'reels',
  UPLOAD = 'upload',
  ACCOUNT = 'account',
}

export enum RepairCategory {
  CPU = 'CPU',
  UFS = 'UFS',
  EMMC = 'eMMC',
  NETWORK_IC = 'Network IC',
  CHARGING = 'Charging',
  DISPLAY = 'Display',
  SOFTWARE = 'Software',
  HARDWARE = 'Hardware',
}

export const ALL_CATEGORIES: RepairCategory[] = [
  RepairCategory.CPU,
  RepairCategory.UFS,
  RepairCategory.EMMC,
  RepairCategory.NETWORK_IC,
  RepairCategory.CHARGING,
  RepairCategory.DISPLAY,
  RepairCategory.SOFTWARE,
  RepairCategory.HARDWARE,
];

export enum RepairStatus {
  RECEIVED = 'Received',
  IN_PROGRESS = 'In Progress',
  WAITING_PARTS = 'Waiting Parts',
  READY = 'Ready',
  DELIVERED = 'Delivered',
}

export const ALL_STATUSES: RepairStatus[] = [
  RepairStatus.RECEIVED,
  RepairStatus.IN_PROGRESS,
  RepairStatus.WAITING_PARTS,
  RepairStatus.READY,
  RepairStatus.DELIVERED,
];

export type UserRole = 'owner' | 'admin';

export interface ShopUser {
  id: string;
  ownerName: string;
  shopName: string;
  phone: string;
  email: string;
  password: string;
  city: string;
  specialty: RepairCategory;
  bio: string;
  role: UserRole;
  isPremium: boolean;
  premiumExpiresAt?: string;
  isSuspended?: boolean;
  followersCount: number;
  createdAt: string;
}

export type DeviceLockType = 'none' | 'pin' | 'pattern' | 'password';

export interface CustomerJob {
  id: string;
  ownerId: string;
  ticketNo: string;
  customerName: string;
  phone: string;
  model: string;
  imei: string;
  category: RepairCategory;
  problem: string;
  status: RepairStatus;
  partsCost: number;
  labourCost: number;
  notes?: string;
  warrantyDays: number;
  photos?: string[];
  lockType?: DeviceLockType;
  lockValue?: string;
  customerEmail?: string;
  accessories?: string[];
  otherAccessory?: string;
  noticeLanguage?: string;
  customerAgreedNotice?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VideoComment {
  id: string;
  userId: string;
  authorName: string;
  shopName: string;
  text: string;
  createdAt: string;
}

export type VideoFormat = 'reel' | 'tutorial';

export interface RepairVideo {
  id: string;
  authorId: string;
  authorName: string;
  shopName: string;
  shopCity: string;
  title: string;
  description: string;
  category: RepairCategory;
  format: VideoFormat;
  thumbnailUrl: string;
  /** Key in IndexedDB video store when uploaded locally */
  localVideoKey?: string;
  /** Public video URL (direct MP4/WebM or YouTube / Shorts link) playable on any device */
  videoUrl?: string;
  /** Duration text shown in feed */
  duration: string;
  isPremium: boolean;
  likes: number;
  likedBy: string[];
  views: number;
  shares: number;
  comments: VideoComment[];
  createdAt: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'info' | 'success' | 'error';
}

export interface PaymentSettings {
  monthlyPrice: number;
  upiId: string;
  accountHolderName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  supportPhone: string;
  qrImageUrl?: string;
}

export type PaymentRequestStatus = 'pending' | 'approved' | 'rejected';

export interface PremiumPaymentRequest {
  id: string;
  userId: string;
  ownerName: string;
  shopName: string;
  phone: string;
  email: string;
  amount: number;
  method: 'upi' | 'bank';
  utrNumber: string;
  note?: string;
  status: PaymentRequestStatus;
  createdAt: string;
  reviewedAt?: string;
}
