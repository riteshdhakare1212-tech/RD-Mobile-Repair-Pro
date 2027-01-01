import {
  CustomerJob,
  RepairCategory,
  RepairStatus,
  RepairVideo,
  ShopUser,
} from '../types';
import {
  PREMIUM_HERO_URL,
  REEL_CHARGING_URL,
  REEL_CPU_URL,
  REEL_DISPLAY_URL,
  REEL_UFS_URL,
} from './assets';

const STORAGE_KEYS = {
  users: 'rd_pro_users_v1',
  sessionUserId: 'rd_pro_session_uid_v1',
  customers: 'rd_pro_customers_v1',
  videos: 'rd_pro_videos_v1',
  follows: 'rd_pro_follows_v1',
};

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
const daysAgo = (d: number) => new Date(now - d * 24 * 3600 * 1000).toISOString();

export const DEFAULT_USERS: ShopUser[] = [
  {
    id: 'user-rd-owner',
    ownerName: 'Ritesh Dhakare',
    shopName: 'RD Mobile Care & Lab',
    phone: '9826012345',
    email: 'ritesh@rdmobile.in',
    password: 'password123',
    city: 'Indore',
    specialty: RepairCategory.CPU,
    bio: 'Chip-level motherboard specialist. Double-decker CPU reballing, UFS programming, and OLED flex restoration.',
    role: 'owner',
    isPremium: false,
    followersCount: 1420,
    createdAt: daysAgo(120),
  },
  {
    id: 'user-rd-admin',
    ownerName: 'Admin Lab Lead',
    shopName: 'RD Pro Academy',
    phone: '9826000001',
    email: 'admin@rdmobile.in',
    password: 'admin123',
    city: 'Mumbai',
    specialty: RepairCategory.UFS,
    bio: 'Official RD Mobile Repair Pro training division. Curated schematic guides, dead-boot recovery, and IC diagnostics.',
    role: 'admin',
    isPremium: true,
    premiumExpiresAt: new Date(now + 365 * 24 * 3600 * 1000).toISOString(),
    followersCount: 8450,
    createdAt: daysAgo(300),
  },
  {
    id: 'user-surya',
    ownerName: 'Suresh Verma',
    shopName: 'Apex Micro Soldering',
    phone: '9811234567',
    email: 'suresh@apexfix.in',
    password: 'password123',
    city: 'Jaipur',
    specialty: RepairCategory.CHARGING,
    bio: 'Fast charging IC, PMI8998 diagnosis, and type-C sub-board trace rebuilding.',
    role: 'owner',
    isPremium: true,
    premiumExpiresAt: new Date(now + 30 * 24 * 3600 * 1000).toISOString(),
    followersCount: 980,
    createdAt: daysAgo(90),
  },
  {
    id: 'user-kiran',
    ownerName: 'Kiran Patil',
    shopName: 'Patil Display Point',
    phone: '9765432109',
    email: 'kiran@patildisplay.in',
    password: 'password123',
    city: 'Pune',
    specialty: RepairCategory.DISPLAY,
    bio: 'Edge OLED glass replacement, green-line flex bonding, and TrueTone programming.',
    role: 'owner',
    isPremium: false,
    followersCount: 640,
    createdAt: daysAgo(65),
  },
];

export const DEFAULT_CUSTOMERS: CustomerJob[] = [
  {
    id: 'job-101',
    ownerId: 'user-rd-owner',
    ticketNo: 'RD-1048',
    customerName: 'Amit Sharma',
    phone: '9893122410',
    model: 'OnePlus 11R 5G',
    imei: '864209061234518',
    category: RepairCategory.CPU,
    problem: 'Dead boot after update — Qualcomm crashdump mode, requires CPU reballing.',
    status: RepairStatus.IN_PROGRESS,
    partsCost: 1200,
    labourCost: 1800,
    notes: 'Checked primary lines: no short. Secondary buck rails fluctuating.',
    warrantyDays: 30,
    createdAt: hoursAgo(4),
    updatedAt: hoursAgo(1),
  },
  {
    id: 'job-102',
    ownerId: 'user-rd-owner',
    ticketNo: 'RD-1047',
    customerName: 'Neha Joshi',
    phone: '9754209812',
    model: 'iPhone 13 Pro',
    imei: '356812119045231',
    category: RepairCategory.DISPLAY,
    problem: 'Cracked outer OLED glass, touch working intermittently.',
    status: RepairStatus.READY,
    partsCost: 6500,
    labourCost: 1200,
    notes: 'Original display assembly fitted and TrueTone transferred.',
    warrantyDays: 90,
    createdAt: daysAgo(1),
    updatedAt: hoursAgo(2),
  },
  {
    id: 'job-103',
    ownerId: 'user-rd-owner',
    ticketNo: 'RD-1046',
    customerName: 'Vikram Singh',
    phone: '9425011298',
    model: 'Samsung Galaxy A54 5G',
    imei: '352910448712309',
    category: RepairCategory.CHARGING,
    problem: 'Slow charging and moisture warning alert on USB-C port.',
    status: RepairStatus.RECEIVED,
    partsCost: 450,
    labourCost: 500,
    notes: 'Sub-board connector corroded near VBUS pin.',
    warrantyDays: 30,
    createdAt: hoursAgo(7),
    updatedAt: hoursAgo(7),
  },
  {
    id: 'job-104',
    ownerId: 'user-rd-owner',
    ticketNo: 'RD-1045',
    customerName: 'Priya Nair',
    phone: '9981234091',
    model: 'Redmi Note 12 Pro',
    imei: '861923055412890',
    category: RepairCategory.UFS,
    problem: 'Stuck on logo; UFS storage health warning 90% consumed.',
    status: RepairStatus.WAITING_PARTS,
    partsCost: 1850,
    labourCost: 1400,
    notes: 'Ordered 128GB UFS 2.2 IC; data backup requested if readable.',
    warrantyDays: 30,
    createdAt: daysAgo(2),
    updatedAt: daysAgo(1),
  },
  {
    id: 'job-105',
    ownerId: 'user-rd-owner',
    ticketNo: 'RD-1044',
    customerName: 'Deepak Meena',
    phone: '9630445512',
    model: 'Vivo V27 Pro',
    imei: '867741068823412',
    category: RepairCategory.NETWORK_IC,
    problem: 'No service / emergency calls only after light drop.',
    status: RepairStatus.DELIVERED,
    partsCost: 650,
    labourCost: 1100,
    notes: 'Reballed RF transceiver and replaced cracked 5G filter coil.',
    warrantyDays: 30,
    createdAt: daysAgo(4),
    updatedAt: daysAgo(3),
  },
];

export const DEFAULT_VIDEOS: RepairVideo[] = [
  {
    id: 'vid-1',
    authorId: 'user-rd-owner',
    authorName: 'Ritesh Dhakare',
    shopName: 'RD Mobile Care & Lab',
    shopCity: 'Indore',
    title: 'Double-Decker CPU Reballing — Exact 320°C Heat Profile',
    description:
      'Step-by-step clean removal of black epoxy paste around RAM and SoC without ripping ground pads. Stencil alignment tip at the end.',
    category: RepairCategory.CPU,
    format: 'reel',
    thumbnailUrl: REEL_CPU_URL,
    duration: '0:58',
    isPremium: false,
    likes: 342,
    likedBy: [],
    views: 6840,
    shares: 74,
    comments: [
      {
        id: 'c-1',
        userId: 'user-surya',
        authorName: 'Suresh Verma',
        shopName: 'Apex Micro Soldering',
        text: 'Clean stencil lift! Which solder paste micron size are you using here?',
        createdAt: hoursAgo(5),
      },
      {
        id: 'c-2',
        userId: 'user-kiran',
        authorName: 'Kiran Patil',
        shopName: 'Patil Display Point',
        text: 'Saved me on a Poco X3 Pro today. Thanks bhai.',
        createdAt: hoursAgo(3),
      },
    ],
    createdAt: hoursAgo(12),
  },
  {
    id: 'vid-2',
    authorId: 'user-surya',
    authorName: 'Suresh Verma',
    shopName: 'Apex Micro Soldering',
    shopCity: 'Jaipur',
    title: 'USB-C Charging IC Micro-Soldering & VBUS Short Fix',
    description:
      'Diagnosing dead charging on Galaxy & Redmi boards using diode mode values before swapping MAX77812 / PMI IC.',
    category: RepairCategory.CHARGING,
    format: 'reel',
    thumbnailUrl: REEL_CHARGING_URL,
    duration: '0:49',
    isPremium: false,
    likes: 218,
    likedBy: [],
    views: 4120,
    shares: 45,
    comments: [
      {
        id: 'c-3',
        userId: 'user-rd-owner',
        authorName: 'Ritesh Dhakare',
        shopName: 'RD Mobile Care & Lab',
        text: 'Diode value check first saves so much rework time.',
        createdAt: hoursAgo(8),
      },
    ],
    createdAt: hoursAgo(22),
  },
  {
    id: 'vid-3',
    authorId: 'user-kiran',
    authorName: 'Kiran Patil',
    shopName: 'Patil Display Point',
    shopCity: 'Pune',
    title: 'OLED Display Assembly Seal & Flex Safe Alignment',
    description:
      'How to seat delicate AMOLED flex connectors flush and keep dust out of the front camera lens cavity before final screw torque.',
    category: RepairCategory.DISPLAY,
    format: 'reel',
    thumbnailUrl: REEL_DISPLAY_URL,
    duration: '0:44',
    isPremium: false,
    likes: 184,
    likedBy: [],
    views: 3590,
    shares: 31,
    comments: [],
    createdAt: daysAgo(1),
  },
  {
    id: 'vid-4',
    authorId: 'user-rd-admin',
    authorName: 'Admin Lab Lead',
    shopName: 'RD Pro Academy',
    shopCity: 'Mumbai',
    title: 'UFS 2.2 / 3.1 Socket Read & RPMB Partition Backup',
    description:
      'Complete workflow for reading damaged UFS memory inside a BGA153 socket, verifying LUN partitions, and reprogramming clean dump safely.',
    category: RepairCategory.UFS,
    format: 'tutorial',
    thumbnailUrl: REEL_UFS_URL,
    duration: '18:24',
    isPremium: true,
    likes: 615,
    likedBy: [],
    views: 12900,
    shares: 210,
    comments: [
      {
        id: 'c-4',
        userId: 'user-rd-owner',
        authorName: 'Ritesh Dhakare',
        shopName: 'RD Mobile Care & Lab',
        text: 'Best Hindi-English reference on UFS health warning repair.',
        createdAt: daysAgo(2),
      },
    ],
    createdAt: daysAgo(3),
  },
  {
    id: 'vid-5',
    authorId: 'user-rd-admin',
    authorName: 'Admin Lab Lead',
    shopName: 'RD Pro Academy',
    shopCity: 'Mumbai',
    title: 'Network IC, 5G PA & RFFE Bus Tracing Masterclass',
    description:
      'Read baseband voltage rails with an oscilloscope and locate missing 1.8V VIO / VPA_APT lines on modern 5G flagship boards.',
    category: RepairCategory.NETWORK_IC,
    format: 'tutorial',
    thumbnailUrl: PREMIUM_HERO_URL,
    duration: '24:10',
    isPremium: true,
    likes: 489,
    likedBy: [],
    views: 9430,
    shares: 142,
    comments: [],
    createdAt: daysAgo(5),
  },
  {
    id: 'vid-6',
    authorId: 'user-surya',
    authorName: 'Suresh Verma',
    shopName: 'Apex Micro Soldering',
    shopCity: 'Jaipur',
    title: 'eMMC Dead Boot Recovery & ISP Pinout Soldering',
    description:
      'Quick jumper soldering technique for CMD, CLK, and DAT0 lines using 0.01mm enameled wire under 20x magnification.',
    category: RepairCategory.EMMC,
    format: 'reel',
    thumbnailUrl: REEL_UFS_URL,
    duration: '1:05',
    isPremium: false,
    likes: 276,
    likedBy: [],
    views: 5210,
    shares: 68,
    comments: [],
    createdAt: daysAgo(6),
  },
];

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadUsers(): ShopUser[] {
  const users = readJson<ShopUser[]>(STORAGE_KEYS.users, []);
  if (users.length === 0) {
    writeJson(STORAGE_KEYS.users, DEFAULT_USERS);
    return DEFAULT_USERS;
  }
  return users;
}

export function saveUsers(users: ShopUser[]): void {
  writeJson(STORAGE_KEYS.users, users);
}

export function loadSessionUserId(): string | null {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.sessionUserId);
    // First-time visit defaults to Ritesh's shop owner account so Customer Details works immediately
    if (val === null) {
      localStorage.setItem(STORAGE_KEYS.sessionUserId, DEFAULT_USERS[0].id);
      return DEFAULT_USERS[0].id;
    }
    return val === '' ? null : val;
  } catch {
    return DEFAULT_USERS[0].id;
  }
}

export function saveSessionUserId(uid: string | null): void {
  try {
    localStorage.setItem(STORAGE_KEYS.sessionUserId, uid ?? '');
  } catch {
    // Ignore
  }
}

export function loadCustomers(): CustomerJob[] {
  const list = readJson<CustomerJob[]>(STORAGE_KEYS.customers, []);
  if (list.length === 0 && !localStorage.getItem(STORAGE_KEYS.customers)) {
    writeJson(STORAGE_KEYS.customers, DEFAULT_CUSTOMERS);
    return DEFAULT_CUSTOMERS;
  }
  return list;
}

export function saveCustomers(customers: CustomerJob[]): void {
  writeJson(STORAGE_KEYS.customers, customers);
}

export function loadVideos(): RepairVideo[] {
  const list = readJson<RepairVideo[]>(STORAGE_KEYS.videos, []);
  if (list.length === 0 && !localStorage.getItem(STORAGE_KEYS.videos)) {
    writeJson(STORAGE_KEYS.videos, DEFAULT_VIDEOS);
    return DEFAULT_VIDEOS;
  }
  return list;
}

export function saveVideos(videos: RepairVideo[]): void {
  writeJson(STORAGE_KEYS.videos, videos);
}

export function loadFollows(): Record<string, string[]> {
  return readJson<Record<string, string[]>>(STORAGE_KEYS.follows, {
    'user-rd-owner': ['user-rd-admin', 'user-surya'],
  });
}

export function saveFollows(follows: Record<string, string[]>): void {
  writeJson(STORAGE_KEYS.follows, follows);
}

export function generateTicketNo(existing: CustomerJob[]): string {
  const maxNum = existing.reduce((max, job) => {
    const match = job.ticketNo.match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 1000;
    return Math.max(max, num);
  }, 1048);
  return `RD-${maxNum + 1}`;
}
