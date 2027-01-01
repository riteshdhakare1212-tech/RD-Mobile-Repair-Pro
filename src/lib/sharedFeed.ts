import { RepairCategory, RepairVideo } from '../types';
import { PREMIUM_HERO_URL, REEL_CPU_URL } from './assets';

/**
 * Built-in shared videos & course folders bundled with the app so every user
 * who installs or updates RD Mobile Repair Pro receives them automatically.
 * Google Drive links are strictly locked behind ₹99 verified Premium access.
 */
export const SHARED_VIDEOS: RepairVideo[] = [
  {
    id: 'shared-gdrive-level-1',
    authorId: 'user-rd-owner',
    authorName: 'Ritesh Dhakare',
    shopName: 'RD Mobile Care & Lab',
    shopCity: 'India',
    title: 'Level 1 Hardware & Software',
    description:
      'Complete Level 1 mobile hardware & software repairing course folder on Google Drive. Unlocks after ₹99 payment verification.',
    category: RepairCategory.HARDWARE,
    format: 'tutorial',
    thumbnailUrl: REEL_CPU_URL,
    videoUrl: 'https://drive.google.com/drive/folders/1hf4yMdQCxVX6hK0TDH3kox5AvDoyDKHL',
    duration: 'Level 1',
    isPremium: true,
    likes: 0,
    likedBy: [],
    views: 0,
    shares: 0,
    comments: [],
    createdAt: '2027-01-01T05:18:00.000Z',
  },
  {
    id: 'shared-gdrive-level-2',
    authorId: 'user-rd-owner',
    authorName: 'Ritesh Dhakare',
    shopName: 'RD Mobile Care & Lab',
    shopCity: 'India',
    title: 'Level 2 Hardware & Software',
    description:
      'Complete Level 2 advanced hardware & software repairing course folder on Google Drive. Unlocks after ₹99 payment verification.',
    category: RepairCategory.SOFTWARE,
    format: 'tutorial',
    thumbnailUrl: PREMIUM_HERO_URL,
    videoUrl: 'https://drive.google.com/drive/folders/10RX22FRweNGtwtjRWxKawnt0Vx4KELJ3',
    duration: 'Level 2',
    isPremium: true,
    likes: 0,
    likedBy: [],
    views: 0,
    shares: 0,
    comments: [],
    createdAt: '2027-01-01T05:18:30.000Z',
  },
];
