import React, { useEffect, useMemo, useState } from 'react';
import {
  Heart,
  MessageCircle,
  Share2,
  Search,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Lock,
  ChevronUp,
  ChevronDown,
  X,
  Send,
  Phone,
  MapPin,
  Crown,
  Check,
  UserPlus,
  UserCheck,
  Film,
  ExternalLink,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  PaymentSettings,
  PremiumPaymentRequest,
  RepairCategory,
  RepairVideo,
  ShopUser,
} from '../types';
import {
  formatCompactCount,
  formatRelativeDate,
  getInitials,
  PREMIUM_HERO_URL,
} from '../lib/assets';
import { getVideoBlobUrl } from '../lib/videoStore';
import { parseVideoUrl } from '../lib/videoUrl';
import { PremiumPaymentModal } from './PremiumPaymentModal';

interface RepairingReelsViewProps {
  videos: RepairVideo[];
  users: ShopUser[];
  currentUser: ShopUser | null;
  followedIds: string[];
  paymentSettings: PaymentSettings;
  paymentRequests: PremiumPaymentRequest[];
  onToggleLike: (videoId: string) => void;
  onAddComment: (videoId: string, text: string) => void;
  onShareVideo: (videoId: string) => void;
  onToggleFollow: (targetUserId: string) => void;
  onSubmitPaymentRequest: (data: {
    method: 'upi' | 'bank';
    utrNumber: string;
    note?: string;
  }) => void;
  onRequireAuth: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
  initialSubView?: 'reels' | 'videos' | 'premium';
}

const VideoMedia: React.FC<{
  video: RepairVideo;
  playing: boolean;
  muted: boolean;
  className?: string;
  showPlayHint?: boolean;
  isLocked?: boolean;
}> = ({ video, playing, muted, className = '', isLocked = false }) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    if (video.localVideoKey) {
      getVideoBlobUrl(video.localVideoKey).then((url) => {
        if (!active) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setBlobUrl(url);
      });
    } else {
      setBlobUrl(null);
    }
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [video.localVideoKey]);

  const parsedRemote = useMemo(
    () => (video.videoUrl ? parseVideoUrl(video.videoUrl) : null),
    [video.videoUrl]
  );

  if (parsedRemote?.kind === 'youtube' && !parsedRemote.isProfile && !isLocked && playing) {
    return (
      <iframe
        src={`${parsedRemote.embedUrl}&autoplay=1&mute=${muted ? '1' : '0'}`}
        title={video.title}
        className={`w-full h-full border-0 ${className}`}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  if (parsedRemote?.kind === 'gdrive' && !isLocked && playing) {
    return (
      <iframe
        src={parsedRemote.embedUrl}
        title={video.title}
        className={`w-full h-full border-0 ${parsedRemote.isFolder ? 'bg-white' : 'bg-black'} ${className}`}
        allow="autoplay; fullscreen"
        allowFullScreen
      />
    );
  }

  if (parsedRemote?.kind === 'instagram' && !parsedRemote.isProfile && !isLocked && playing) {
    return (
      <iframe
        src={parsedRemote.embedUrl}
        title={video.title}
        className={`w-full h-full border-0 bg-white ${className}`}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    );
  }

  if (parsedRemote?.kind === 'telegram' && !parsedRemote.isProfile && !isLocked && playing) {
    return (
      <iframe
        src={parsedRemote.embedUrl}
        title={video.title}
        className={`w-full h-full border-0 bg-[#060A12] ${className}`}
        allow="autoplay; encrypted-media; fullscreen"
        allowFullScreen
      />
    );
  }

  if (
    parsedRemote &&
    (parsedRemote.kind === 'youtube' ||
      parsedRemote.kind === 'instagram' ||
      parsedRemote.kind === 'telegram') &&
    parsedRemote.isProfile &&
    !isLocked &&
    playing
  ) {
    const accent =
      parsedRemote.kind === 'youtube'
        ? 'bg-red-600 hover:bg-red-500'
        : parsedRemote.kind === 'instagram'
          ? 'bg-gradient-to-r from-pink-600 via-rose-500 to-amber-500 hover:opacity-95'
          : 'bg-sky-600 hover:bg-sky-500';
    const buttonText =
      parsedRemote.kind === 'youtube'
        ? 'Open YouTube Channel'
        : parsedRemote.kind === 'instagram'
          ? 'Open Instagram Profile'
          : 'Join Premium Telegram';
    return (
      <div className="relative w-full h-full bg-[#060A12] flex items-center justify-center">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10 flex flex-col items-center text-center px-6 gap-3">
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-black/70 border border-slate-700 text-slate-100">
            {parsedRemote.label}
            {video.isPremium ? ` · Premium` : ' · Free'}
          </span>
          <p className="text-lg font-bold text-white leading-snug">{video.title}</p>
          <a
            href={parsedRemote.openUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white shadow-lg transition-all cursor-pointer ${accent}`}
          >
            <ExternalLink className="h-4 w-4" />
            {buttonText}
          </a>
        </div>
      </div>
    );
  }

  if (parsedRemote?.kind === 'direct' && !isLocked) {
    return (
      <video
        src={parsedRemote.src}
        poster={video.thumbnailUrl}
        className={`w-full h-full object-cover ${className}`}
        autoPlay={playing}
        loop
        muted={muted}
        playsInline
        controls={false}
      />
    );
  }

  if (blobUrl && !isLocked) {
    return (
      <video
        src={blobUrl}
        poster={video.thumbnailUrl}
        className={`w-full h-full object-cover ${className}`}
        autoPlay={playing}
        loop
        muted={muted}
        playsInline
        controls={false}
      />
    );
  }

  if (imgError) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#0F2347] via-[#0A1429] to-[#060A12] flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <Film className="h-10 w-10 text-blue-400/70 mb-2" />
        <p className="text-sm font-semibold text-slate-200">{video.category}</p>
        <p className="text-xs text-slate-400 mt-1 max-w-[200px]">{video.title}</p>
      </div>
    );
  }

  return (
    <img
      src={video.thumbnailUrl}
      alt={video.title}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`w-full h-full object-cover transition-transform duration-500 ${
        playing && !isLocked ? 'animate-reel-pan' : ''
      } ${isLocked ? 'blur-[6px] scale-105 brightness-75' : ''} ${className}`}
    />
  );
};

export const RepairingReelsView: React.FC<RepairingReelsViewProps> = ({
  videos,
  users,
  currentUser,
  followedIds,
  paymentSettings,
  paymentRequests,
  onToggleLike,
  onAddComment,
  onShareVideo,
  onToggleFollow,
  onSubmitPaymentRequest,
  onRequireAuth,
  onNotify,
  initialSubView = 'reels',
}) => {
  const [subView, setSubView] = useState<'reels' | 'videos' | 'premium'>(initialSubView);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | RepairCategory>('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [commentVideoId, setCommentVideoId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  const price = paymentSettings.monthlyPrice || 99;
  const hasPremiumAccess = Boolean(currentUser?.isPremium || currentUser?.role === 'admin');

  const isVideoPremiumTier = (v: RepairVideo): boolean => {
    if (v.videoUrl) {
      const kind = parseVideoUrl(v.videoUrl).kind;
      if (kind === 'youtube' || kind === 'instagram') return false;
      if (kind === 'gdrive') return true;
    }
    return v.isPremium;
  };

  const myPaymentRequests = useMemo(
    () => (currentUser ? paymentRequests.filter((r) => r.userId === currentUser.id) : []),
    [paymentRequests, currentUser]
  );

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos
      .filter((v) => {
        if (subView === 'premium') return isVideoPremiumTier(v);
        return true;
      })
      .filter((v) => (selectedCategory === 'All' ? true : v.category === selectedCategory))
      .filter((v) => {
        if (!q) return true;
        return (
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.authorName.toLowerCase().includes(q) ||
          v.shopName.toLowerCase().includes(q) ||
          v.shopCity.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [videos, subView, selectedCategory, search]);

  const matchingTechnicians = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return users.filter(
      (u) =>
        u.ownerName.toLowerCase().includes(q) ||
        u.shopName.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.specialty.toLowerCase().includes(q)
    );
  }, [users, search]);

  useEffect(() => {
    if (activeIndex >= filteredVideos.length) {
      setActiveIndex(0);
    }
  }, [filteredVideos.length, activeIndex]);

  const activeReel = filteredVideos[activeIndex] ?? null;
  const commentVideo = commentVideoId ? videos.find((v) => v.id === commentVideoId) ?? null : null;
  const profileUser = profileUserId ? users.find((u) => u.id === profileUserId) ?? null : null;

  const isLikedByMe = (v: RepairVideo) =>
    currentUser ? v.likedBy.includes(currentUser.id) : false;

  const handleShare = async (v: RepairVideo) => {
    onShareVideo(v.id);
    const shareText = `${v.title} by ${v.shopName} (${v.category}) — RD Mobile Repair Pro`;
    try {
      if (navigator.share) {
        await navigator.share({ title: v.title, text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        onNotify('Video link & title copied to clipboard.', 'success');
      }
    } catch {
      // User dismissed native share dialog
    }
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentVideo) return;
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    const text = commentDraft.trim();
    if (!text) return;
    onAddComment(commentVideo.id, text);
    setCommentDraft('');
    onNotify('Comment posted.', 'success');
  };

  const goPrev = () => {
    setActiveIndex((idx) => (idx > 0 ? idx - 1 : filteredVideos.length - 1));
    setIsPlaying(true);
  };

  const goNext = () => {
    setActiveIndex((idx) => (idx < filteredVideos.length - 1 ? idx + 1 : 0));
    setIsPlaying(true);
  };

  const openVideoInReels = (videoId: string) => {
    const targetVideo = videos.find((v) => v.id === videoId);
    if (!targetVideo) return;
    if (isVideoPremiumTier(targetVideo) && !hasPremiumAccess) {
      setShowPremiumModal(true);
      return;
    }
    setProfileUserId(null);
    setSearch('');
    setSelectedCategory('All');
    const allSorted = [...videos].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const idx = allSorted.findIndex((v) => v.id === videoId);
    setSubView('reels');
    setActiveIndex(idx >= 0 ? idx : 0);
    setIsPlaying(true);
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Header + Sub-View Segmented Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Repairing Reels
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Short videos & chip-level fixes from mobile repair shops across India
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-[#0D1526] border border-slate-800 self-start">
          {(
            [
              { id: 'reels', label: 'Reels' },
              { id: 'videos', label: 'All Videos' },
              { id: 'premium', label: `Premium ₹${price}` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSubView(item.id);
                setActiveIndex(0);
              }}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subView === item.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search repair videos, IC faults, shops or technicians..."
          className="w-full min-h-[46px] rounded-xl bg-[#0D1526] border border-slate-800 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Category Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(['All', ...ALL_CATEGORIES] as const).map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setActiveIndex(0);
              }}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#0D1526] text-slate-300 border border-slate-800 hover:bg-[#131E36] hover:text-white'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Matching Technicians Strip (only visible when searching) */}
      {matchingTechnicians.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-slate-400">
            Matching Technicians ({matchingTechnicians.length})
          </p>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {matchingTechnicians.map((tech) => (
              <button
                key={tech.id}
                type="button"
                onClick={() => setProfileUserId(tech.id)}
                className="flex items-center gap-3 min-w-[230px] rounded-xl bg-[#0D1526] border border-slate-800 hover:border-blue-500/60 p-3 text-left transition-colors shrink-0 cursor-pointer"
              >
                <div className="h-10 w-10 rounded-full bg-blue-600/20 border border-blue-500/30 text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">
                  {getInitials(tech.shopName)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{tech.shopName}</p>
                  <p className="text-xs text-slate-400 truncate">
                    {tech.ownerName} · {tech.city}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Premium Banner inside Premium tab */}
      {subView === 'premium' && (
        <div className="relative overflow-hidden rounded-2xl border border-blue-500/25 bg-[#0D1526]">
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center gap-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400">
                <Crown className="h-4 w-4" />
                RD Pro Learning Membership
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                Master chip-level repair for ₹{price} / month
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                Unlock admin-curated motherboard training videos covering UFS programming,
                5G network IC diagnostics, schematic tracing, and dead-boot recovery.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {hasPremiumAccess ? (
                  <span className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-emerald-950/60 border border-emerald-700/60 text-sm font-semibold text-emerald-300">
                    <Check className="h-4 w-4" />
                    Premium Active
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUser) {
                        onRequireAuth();
                        return;
                      }
                      setShowPremiumModal(true);
                    }}
                    className="min-h-[46px] px-6 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors cursor-pointer"
                  >
                    Pay ₹{price} / month to Unlock
                  </button>
                )}
              </div>
            </div>
            <div className="md:col-span-5 relative min-h-[180px] md:min-h-full">
              <img
                src={PREMIUM_HERO_URL}
                alt="Micro-soldering training workbench"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-[#0D1526] via-[#0D1526]/40 to-transparent" />
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {filteredVideos.length === 0 ? (
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 p-10 text-center">
          <p className="text-base font-semibold text-white">No repairing videos match your filter</p>
          <p className="text-sm text-slate-400 mt-1">
            Try another category or clear your search query.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('All');
            }}
            className="mt-4 min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white"
          >
            Show All Videos
          </button>
        </div>
      ) : subView === 'reels' && activeReel ? (
        /* REELS PLAYER LAYOUT */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Vertical 9:16 Stage */}
          <div className="lg:col-span-6 xl:col-span-5 mx-auto w-full max-w-[420px]">
            <div className="relative aspect-[9/16] w-full max-h-[70vh] sm:max-h-[640px] rounded-2xl overflow-hidden bg-[#0A1120] border border-slate-800 shadow-2xl shadow-black/60">
              <div
                onClick={() => {
                  if (isVideoPremiumTier(activeReel) && !hasPremiumAccess) {
                    setShowPremiumModal(true);
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                className="w-full h-full cursor-pointer"
              >
                <VideoMedia
                  video={activeReel}
                  playing={isPlaying}
                  muted={isMuted}
                  isLocked={isVideoPremiumTier(activeReel) && !hasPremiumAccess}
                />
              </div>

              {/* Scrim Overlay for high contrast */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/30" />

              {/* Top Bar Overlay */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-100 bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-md">
                  {activeReel.category} · {activeReel.duration}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsMuted((m) => !m)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-black/50 backdrop-blur-md text-white hover:bg-black/70 transition-colors cursor-pointer"
                    aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                  >
                    {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-black/50 backdrop-blur-md text-white hover:bg-black/70 transition-colors cursor-pointer"
                    aria-label={isPlaying ? 'Pause video' : 'Play video'}
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Locked Overlay for Premium / Google Drive */}
              {isVideoPremiumTier(activeReel) && !hasPremiumAccess && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                  <div className="h-14 w-14 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center mb-3">
                    <Lock className="h-6 w-6 text-amber-300" />
                  </div>
                  <p className="text-base font-bold text-white">Premium Training Video</p>
                  <p className="text-xs text-slate-300 mt-1 max-w-[240px]">
                    Transfer ₹{price} / month to unlock after verification.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPremiumModal(true)}
                    className="mt-4 min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Unlock for ₹{price}/mo
                  </button>
                </div>
              )}

              {/* Right Action Rail */}
              <div className="absolute right-3 bottom-24 flex flex-col items-center gap-3 z-10">
                <button
                  type="button"
                  onClick={() => {
                    if (!currentUser) {
                      onRequireAuth();
                      return;
                    }
                    onToggleLike(activeReel.id);
                  }}
                  className="flex flex-col items-center gap-1 min-w-[44px] cursor-pointer"
                  aria-label="Like video"
                >
                  <span
                    className={`h-11 w-11 rounded-full flex items-center justify-center backdrop-blur-md transition-transform active:scale-90 ${
                      isLikedByMe(activeReel)
                        ? 'bg-rose-600 text-white'
                        : 'bg-black/55 text-white hover:bg-black/75'
                    }`}
                  >
                    <Heart
                      className={`h-5 w-5 ${isLikedByMe(activeReel) ? 'fill-current' : ''}`}
                    />
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-white">
                    {formatCompactCount(activeReel.likes)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setCommentVideoId(activeReel.id)}
                  className="flex flex-col items-center gap-1 min-w-[44px] cursor-pointer"
                  aria-label="View comments"
                >
                  <span className="h-11 w-11 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-md">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-white">
                    {activeReel.comments.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleShare(activeReel)}
                  className="flex flex-col items-center gap-1 min-w-[44px] cursor-pointer"
                  aria-label="Share video"
                >
                  <span className="h-11 w-11 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-md">
                    <Share2 className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-white">
                    {formatCompactCount(activeReel.shares)}
                  </span>
                </button>
              </div>

              {/* Bottom Caption & Shop Owner Info */}
              <div className="absolute bottom-3 left-3 right-16 space-y-2 z-10">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setProfileUserId(activeReel.authorId)}
                    className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                  >
                    <div className="h-9 w-9 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(activeReel.shopName)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {activeReel.shopName}
                      </p>
                      <p className="text-[11px] text-slate-300 truncate">
                        {activeReel.authorName} · {activeReel.shopCity}
                      </p>
                    </div>
                  </button>
                  {currentUser?.id !== activeReel.authorId && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUser) {
                          onRequireAuth();
                          return;
                        }
                        onToggleFollow(activeReel.authorId);
                      }}
                      className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        followedIds.includes(activeReel.authorId)
                          ? 'bg-slate-800/90 text-slate-200 border border-slate-600'
                          : 'bg-blue-600 text-white'
                      }`}
                    >
                      {followedIds.includes(activeReel.authorId) ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>

                <h3 className="text-sm font-bold text-white leading-snug line-clamp-2">
                  {activeReel.title}
                </h3>
                <p className="text-xs text-slate-200/90 line-clamp-2 leading-relaxed">
                  {activeReel.description}
                </p>
                {activeReel.videoUrl && !(isVideoPremiumTier(activeReel) && !hasPremiumAccess) && (
                  <a
                    href={activeReel.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-black/65 hover:bg-black/85 border border-slate-600/60 px-2.5 py-1 text-[11px] font-semibold text-blue-300"
                  >
                    <ExternalLink className="h-3 w-3" />
                    {(() => {
                      const p = parseVideoUrl(activeReel.videoUrl);
                      if (p.kind === 'gdrive' && p.isFolder) return 'Open Drive Folder';
                      if (p.kind === 'youtube' && p.isProfile) return 'Open YouTube Channel';
                      if (p.kind === 'instagram' && p.isProfile) return 'Open Instagram';
                      if (p.kind === 'telegram' && p.isProfile) return 'Join Premium Telegram';
                      return 'Open Video Link';
                    })()}
                  </a>
                )}
              </div>
            </div>

            {/* Reel Navigation Buttons */}
            <div className="flex items-center justify-between gap-3 mt-3">
              <button
                type="button"
                onClick={goPrev}
                className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0D1526] border border-slate-800 hover:bg-[#131E36] text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <ChevronUp className="h-4 w-4" />
                Previous
              </button>
              <span className="text-xs font-mono tabular-nums text-slate-400 px-2">
                {activeIndex + 1} / {filteredVideos.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0D1526] border border-slate-800 hover:bg-[#131E36] text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Next
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Desktop Queue List beside the Reel */}
          <div className="lg:col-span-6 xl:col-span-7 space-y-3">
            <h2 className="text-sm font-semibold text-slate-300">
              Up Next ({filteredVideos.length})
            </h2>
            <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 divide-y divide-slate-800/70 overflow-hidden">
              {filteredVideos.map((v, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setIsPlaying(true);
                    }}
                    className={`w-full flex items-center gap-3.5 p-3.5 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#131E36]' : 'hover:bg-[#131E36]/60'
                    }`}
                  >
                    <div className="relative h-16 w-12 rounded-lg overflow-hidden bg-slate-900 shrink-0">
                      <img
                        src={v.thumbnailUrl}
                        alt={v.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {isVideoPremiumTier(v) && !hasPremiumAccess && (
                        <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                          <Lock className="h-3.5 w-3.5 text-amber-300" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold line-clamp-1 ${
                          isSelected ? 'text-blue-400' : 'text-white'
                        }`}
                      >
                        {v.title}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5 truncate">
                        {v.shopName} · {v.category} · {v.duration}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {formatCompactCount(v.views)} views · {formatCompactCount(v.likes)} likes
                        {isVideoPremiumTier(v) ? ` · Premium ₹${price}` : ''}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* VIDEO FEED GRID (All Videos or Premium) */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredVideos.map((v) => {
            const isTierPremium = isVideoPremiumTier(v);
            const locked = isTierPremium && !hasPremiumAccess;
            return (
              <div
                key={v.id}
                className="group rounded-2xl bg-[#0D1526] border border-slate-800/80 overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => openVideoInReels(v.id)}
                  className="relative aspect-video w-full overflow-hidden bg-slate-900 cursor-pointer text-left"
                >
                  <VideoMedia
                    video={v}
                    playing={false}
                    muted
                    isLocked={locked}
                    className="group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                  <span className="absolute bottom-2.5 right-2.5 text-[11px] font-mono tabular-nums text-white bg-black/70 px-2 py-0.5 rounded">
                    {v.duration}
                  </span>
                  {locked ? (
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 bg-black/75 px-2.5 py-1 rounded">
                      <Lock className="h-3 w-3" />
                      Premium ₹{price}
                    </span>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="h-12 w-12 rounded-full bg-blue-600/90 text-white flex items-center justify-center">
                        <Play className="h-5 w-5 ml-0.5" />
                      </span>
                    </div>
                  )}
                </button>

                <div className="p-4 flex-1 flex flex-col gap-2">
                  <p className="text-xs text-blue-400 font-medium">
                    {v.category}
                    {isTierPremium && (
                      <>
                        <span className="text-slate-600 mx-1.5">·</span>
                        <span className="text-amber-400">Premium</span>
                      </>
                    )}
                  </p>
                  <h3 className="text-sm font-bold text-white leading-snug line-clamp-2">
                    {v.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setProfileUserId(v.authorId)}
                    className="text-xs text-slate-400 hover:text-white text-left truncate cursor-pointer"
                  >
                    {v.shopName} · {v.shopCity}
                  </button>

                  <div className="mt-auto pt-3 border-t border-slate-800/70 flex items-center justify-between text-xs text-slate-400 tabular-nums">
                    <span>{formatCompactCount(v.views)} views</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUser) {
                            onRequireAuth();
                            return;
                          }
                          onToggleLike(v.id);
                        }}
                        className={`inline-flex items-center gap-1 cursor-pointer ${
                          isLikedByMe(v) ? 'text-rose-400' : 'hover:text-white'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${isLikedByMe(v) ? 'fill-current' : ''}`} />
                        {v.likes}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCommentVideoId(v.id)}
                        className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {v.comments.length}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShare(v)}
                        className="hover:text-white cursor-pointer"
                        aria-label="Share video"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Comments Slide-Up Sheet */}
      {commentVideo && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setCommentVideoId(null)}
        >
          <div
            className="w-full sm:max-w-md max-h-[80vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#0D1526] border border-slate-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">
                  Comments ({commentVideo.comments.length})
                </h3>
                <p className="text-xs text-slate-400 truncate max-w-[260px]">
                  {commentVideo.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCommentVideoId(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white"
                aria-label="Close comments"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {commentVideo.comments.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">
                  No comments yet. Ask a repair question or share a tip.
                </p>
              ) : (
                commentVideo.comments.map((c) => (
                  <div key={c.id} className="flex gap-3">
                    <div className="h-8 w-8 rounded-full bg-blue-600/25 text-blue-300 text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(c.authorName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-400">
                        <span className="font-semibold text-white">{c.authorName}</span>
                        <span className="mx-1.5">·</span>
                        <span>{c.shopName}</span>
                        <span className="mx-1.5">·</span>
                        <span>{formatRelativeDate(c.createdAt)}</span>
                      </p>
                      <p className="text-sm text-slate-200 mt-1 leading-relaxed">{c.text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handlePostComment}
              className="p-3 border-t border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                placeholder={currentUser ? 'Add a repair comment...' : 'Sign in to comment'}
                className="flex-1 min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-500 text-white shrink-0 cursor-pointer"
                aria-label="Post comment"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Shop Owner Profile Drawer */}
      {profileUser && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setProfileUserId(null)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[85vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0D1526] border border-slate-800 p-5 sm:p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="h-14 w-14 rounded-2xl bg-blue-600/20 border border-blue-500/30 text-blue-300 text-lg font-bold flex items-center justify-center shrink-0">
                  {getInitials(profileUser.shopName)}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{profileUser.shopName}</h3>
                  <p className="text-xs text-slate-400">
                    {profileUser.ownerName} · {profileUser.specialty} Specialist
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileUserId(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white"
                aria-label="Close profile"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {profileUser.bio && (
              <p className="text-sm text-slate-300 leading-relaxed">{profileUser.bio}</p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-blue-400" />
                {profileUser.city}
              </span>
              <a
                href={`tel:${profileUser.phone}`}
                className="inline-flex items-center gap-1.5 text-blue-400 font-mono tabular-nums"
              >
                <Phone className="h-3.5 w-3.5" />
                {profileUser.phone}
              </a>
              <span className="tabular-nums text-slate-400">
                {formatCompactCount(profileUser.followersCount)} followers
              </span>
            </div>

            {currentUser?.id !== profileUser.id && (
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) {
                    onRequireAuth();
                    return;
                  }
                  onToggleFollow(profileUser.id);
                }}
                className={`w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  followedIds.includes(profileUser.id)
                    ? 'bg-[#131E36] border border-slate-700 text-slate-200'
                    : 'bg-blue-600 hover:bg-blue-500 text-white'
                }`}
              >
                {followedIds.includes(profileUser.id) ? (
                  <>
                    <UserCheck className="h-4 w-4" />
                    Following
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Follow Shop
                  </>
                )}
              </button>
            )}

            <div className="space-y-2.5 pt-2 border-t border-slate-800">
              <p className="text-xs font-semibold text-slate-400">
                Uploaded Videos ({videos.filter((v) => v.authorId === profileUser.id).length})
              </p>
              <div className="space-y-2">
                {videos
                  .filter((v) => v.authorId === profileUser.id)
                  .map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => openVideoInReels(v.id)}
                      className="w-full flex items-center gap-3 rounded-xl bg-[#060A12] border border-slate-800/80 hover:border-blue-500/50 p-2.5 text-left transition-colors cursor-pointer"
                    >
                      <img
                        src={v.thumbnailUrl}
                        alt={v.title}
                        referrerPolicy="no-referrer"
                        className="h-12 w-16 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-white line-clamp-1">{v.title}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                          {v.category} · {v.duration} · {formatCompactCount(v.views)} views
                        </p>
                      </div>
                    </button>
                  ))}
                {videos.filter((v) => v.authorId === profileUser.id).length === 0 && (
                  <p className="text-xs text-slate-500 py-3">No videos uploaded yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Premium ₹99 Account Transfer Verification Modal */}
      {showPremiumModal && (
        <PremiumPaymentModal
          currentUser={currentUser}
          paymentSettings={paymentSettings}
          userRequests={myPaymentRequests}
          onSubmitRequest={onSubmitPaymentRequest}
          onRequireAuth={onRequireAuth}
          onClose={() => setShowPremiumModal(false)}
          onNotify={onNotify}
        />
      )}
    </div>
  );
};
