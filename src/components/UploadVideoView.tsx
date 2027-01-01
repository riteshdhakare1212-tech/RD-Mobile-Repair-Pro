import React, { useMemo, useRef, useState } from 'react';
import {
  UploadCloud,
  Film,
  Trash2,
  Play,
  Crown,
  CheckCircle2,
  X,
  Link2,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  RepairCategory,
  RepairVideo,
  ShopUser,
  VideoFormat,
} from '../types';
import {
  CATEGORY_THUMBNAIL,
  formatCompactCount,
  formatRelativeDate,
  THUMBNAIL_CHOICES,
} from '../lib/assets';
import { saveVideoBlob } from '../lib/videoStore';
import { parseVideoUrl } from '../lib/videoUrl';
import { AuthPanel } from './AuthModal';

interface UploadVideoViewProps {
  currentUser: ShopUser | null;
  users: ShopUser[];
  videos: RepairVideo[];
  onPublishVideo: (video: Omit<RepairVideo, 'id' | 'likes' | 'likedBy' | 'views' | 'shares' | 'comments' | 'createdAt'>) => void;
  onDeleteVideo: (videoId: string) => void;
  onOpenReels: () => void;
  onSignIn: (email: string, password: string) => boolean;
  onSignUp: (data: {
    ownerName: string;
    shopName: string;
    phone: string;
    email: string;
    password: string;
    city: string;
    specialty: RepairCategory;
  }) => { ok: boolean; error?: string };
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export const UploadVideoView: React.FC<UploadVideoViewProps> = ({
  currentUser,
  users,
  videos,
  onPublishVideo,
  onDeleteVideo,
  onOpenReels,
  onSignIn,
  onSignUp,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<RepairCategory>(
    currentUser?.specialty ?? RepairCategory.CPU
  );
  const [format, setFormat] = useState<VideoFormat>('reel');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>(CATEGORY_THUMBNAIL[RepairCategory.CPU]);
  const [isPremium, setIsPremium] = useState(false);
  const [sourceMode, setSourceMode] = useState<'link' | 'file'>('link');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [durationText, setDurationText] = useState('0:45');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const parsedUrl = useMemo(() => parseVideoUrl(videoUrlInput), [videoUrlInput]);

  const myVideos = useMemo(() => {
    if (!currentUser) return [];
    return videos
      .filter((v) => v.authorId === currentUser.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [videos, currentUser]);

  if (!currentUser) {
    return (
      <div className="py-6 sm:py-10">
        <AuthPanel
          users={users}
          onSignIn={onSignIn}
          onSignUp={onSignUp}
          heading="Sign in to upload repair videos"
        />
      </div>
    );
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file (MP4, WebM, or MOV).');
      return;
    }
    if (file.size > 120 * 1024 * 1024) {
      setError('Video file must be under 120 MB for browser storage.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const url = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(url);

    // Try reading video duration automatically
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        const mins = Math.floor(probe.duration / 60);
        const secs = Math.floor(probe.duration % 60);
        setDurationText(`${mins}:${String(secs).padStart(2, '0')}`);
      }
    };
  };

  const clearSelectedFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCategoryChange = (nextCat: RepairCategory) => {
    setCategory(nextCat);
    setThumbnailUrl(CATEGORY_THUMBNAIL[nextCat]);
  };

  const handleVideoUrlChange = (nextVal: string) => {
    setError('');
    setVideoUrlInput(nextVal);
    const parsed = parseVideoUrl(nextVal);
    if (parsed.kind === 'youtube') {
      if (parsed.thumbnailUrl) setThumbnailUrl(parsed.thumbnailUrl);
      setFormat(parsed.isShort ? 'reel' : 'tutorial');
      setIsPremium(false);
    } else if (parsed.kind === 'instagram') {
      setFormat('reel');
      setIsPremium(false);
    } else if (parsed.kind === 'gdrive') {
      setIsPremium(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Please enter a video title.');
      return;
    }
    if (!description.trim()) {
      setError('Please add a brief repair description or steps.');
      return;
    }

    if (sourceMode === 'link' && videoUrlInput.trim() && parsedUrl.kind === 'invalid') {
      setError(
        'Please enter a valid https:// YouTube, Google Drive, Instagram, Telegram, or direct MP4 link.'
      );
      return;
    }

    setUploading(true);
    try {
      let localVideoKey: string | undefined;
      let finalVideoUrl: string | undefined;

      if (sourceMode === 'file' && selectedFile) {
        localVideoKey = `vid_blob_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        await saveVideoBlob(localVideoKey, selectedFile);
      } else if (sourceMode === 'link' && videoUrlInput.trim() && parsedUrl.kind !== 'invalid') {
        finalVideoUrl = videoUrlInput.trim();
      }

      const autoPremium =
        sourceMode === 'link' && parsedUrl.kind === 'gdrive'
          ? true
          : sourceMode === 'link' &&
              (parsedUrl.kind === 'youtube' || parsedUrl.kind === 'instagram')
            ? false
            : currentUser.role === 'admin'
              ? isPremium
              : false;

      onPublishVideo({
        authorId: currentUser.id,
        authorName: currentUser.ownerName,
        shopName: currentUser.shopName,
        shopCity: currentUser.city,
        title: title.trim(),
        description: description.trim(),
        category,
        format,
        thumbnailUrl,
        localVideoKey,
        videoUrl: finalVideoUrl,
        duration: durationText.trim() || (format === 'reel' ? '0:45' : '5:00'),
        isPremium: autoPremium,
      });

      setTitle('');
      setDescription('');
      setVideoUrlInput('');
      setIsPremium(false);
      clearSelectedFile();
      onNotify(
        finalVideoUrl
          ? 'Video link published to Repairing Reels!'
          : 'Video saved to Repairing Reels on this device!',
        'success'
      );
    } catch {
      setError('Failed to store video file in browser storage. Try a smaller clip.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Upload Video
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Share your repair reels & tutorials with technicians from {currentUser.shopName}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl bg-[#0D1526] border border-slate-800/80 p-5 sm:p-6 space-y-5"
        >
          {/* Video Source Selector */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#060A12] border border-slate-800 p-1">
              <button
                type="button"
                onClick={() => {
                  setSourceMode('link');
                  setError('');
                }}
                className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  sourceMode === 'link'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-[#0D1526]'
                }`}
              >
                <Link2 className="h-3.5 w-3.5 shrink-0" />
                Video Link (Shareable)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceMode('file');
                  setError('');
                }}
                className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  sourceMode === 'file'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-[#0D1526]'
                }`}
              >
                <UploadCloud className="h-3.5 w-3.5 shrink-0" />
                Phone Video File
              </button>
            </div>

            {sourceMode === 'link' ? (
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-slate-300">
                  Permanent Video Link (YouTube / Google Drive / Instagram / Telegram / MP4)
                </label>
                <input
                  type="url"
                  value={videoUrlInput}
                  onChange={(e) => handleVideoUrlChange(e.target.value)}
                  placeholder="https://drive.google.com/file/d/... or YouTube / Instagram / t.me link"
                  className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
                {videoUrlInput.trim() && parsedUrl.kind !== 'invalid' && (
                  <p
                    className={`text-[11px] font-medium ${
                      parsedUrl.kind === 'gdrive'
                        ? 'text-amber-400'
                        : parsedUrl.kind === 'youtube' || parsedUrl.kind === 'instagram'
                          ? 'text-emerald-400'
                          : 'text-blue-400'
                    }`}
                  >
                    Detected: {parsedUrl.label}
                    {parsedUrl.kind === 'gdrive' && ' · Locked behind ₹99 Premium'}
                    {(parsedUrl.kind === 'youtube' || parsedUrl.kind === 'instagram') &&
                      ' · Opens FREE for all users'}
                  </p>
                )}
                {videoUrlInput.trim() && parsedUrl.kind === 'youtube' && (
                  <div className="relative rounded-xl overflow-hidden bg-black border border-slate-700 aspect-video">
                    <iframe
                      src={parsedUrl.embedUrl}
                      title="YouTube video preview"
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )}
                {videoUrlInput.trim() && parsedUrl.kind === 'gdrive' && (
                  <div className="space-y-1.5">
                    <div className="relative rounded-xl overflow-hidden bg-black border border-slate-700 aspect-video">
                      <iframe
                        src={parsedUrl.embedUrl}
                        title="Google Drive video preview"
                        className="w-full h-full border-0"
                        allow="autoplay; fullscreen"
                        allowFullScreen
                      />
                    </div>
                    <p className="text-[11px] text-amber-300/90">
                      Set Google Drive file sharing to &ldquo;Anyone with the link&rdquo; so other users can watch it.
                    </p>
                  </div>
                )}
                {videoUrlInput.trim() && parsedUrl.kind === 'instagram' && (
                  <div className="relative rounded-xl overflow-hidden bg-black border border-slate-700 aspect-[4/5] max-h-[420px] mx-auto w-full max-w-[340px]">
                    <iframe
                      src={parsedUrl.embedUrl}
                      title="Instagram Reel preview"
                      className="w-full h-full border-0 bg-white"
                      allow="autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )}
                {videoUrlInput.trim() && parsedUrl.kind === 'telegram' && (
                  <div className="relative rounded-xl overflow-hidden bg-[#060A12] border border-slate-700 min-h-[260px]">
                    <iframe
                      src={parsedUrl.embedUrl}
                      title="Telegram video preview"
                      className="w-full min-h-[300px] border-0"
                      allow="autoplay; encrypted-media; fullscreen"
                      allowFullScreen
                    />
                  </div>
                )}
                {videoUrlInput.trim() && parsedUrl.kind === 'direct' && (
                  <div className="relative rounded-xl overflow-hidden bg-black border border-slate-700 aspect-video">
                    <video
                      src={parsedUrl.src}
                      controls
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
                <p className="text-xs text-slate-400 leading-relaxed">
                  Paste a permanent public link from YouTube, Shorts, Google Drive, Instagram Reel, Telegram channel post, or a direct MP4 URL.
                </p>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-2">
                  Video File (MP4 / WebM / MOV)
                </label>
                {previewUrl ? (
                  <div className="relative rounded-xl overflow-hidden bg-black border border-slate-700 aspect-video">
                    <video src={previewUrl} controls className="w-full h-full object-contain" />
                    <button
                      type="button"
                      onClick={clearSelectedFile}
                      className="absolute top-2.5 right-2.5 h-9 w-9 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
                      aria-label="Remove selected video"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full min-h-[150px] rounded-xl border border-dashed border-slate-700 hover:border-blue-500/80 bg-[#060A12] hover:bg-[#0A1324] transition-colors flex flex-col items-center justify-center gap-2 p-6 text-center cursor-pointer"
                  >
                    <div className="h-12 w-12 rounded-xl bg-blue-600/15 text-blue-400 flex items-center justify-center">
                      <UploadCloud className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-semibold text-white">
                      Tap to choose a repairing video
                    </p>
                    <p className="text-xs text-slate-400">
                      Saved on this device only — plays inside Repairing Reels
                    </p>
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {selectedFile && (
                  <p className="text-xs text-emerald-400 flex items-center gap-1.5 mt-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(1)} MB) · {durationText}
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Video Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Poco X3 Pro Dead Boot CPU Reballing Fix"
              className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Category + Format + Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Repair Category
              </label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as RepairCategory)}
                className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                {ALL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Video Format
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as VideoFormat)}
                className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                <option value="reel">Short Reel (9:16)</option>
                <option value="tutorial">Tutorial Video (16:9)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Duration
              </label>
              <input
                type="text"
                value={durationText}
                onChange={(e) => setDurationText(e.target.value)}
                placeholder="0:45"
                className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Cover Thumbnail Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Cover Thumbnail
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {THUMBNAIL_CHOICES.map((choice) => {
                const active = thumbnailUrl === choice.url;
                return (
                  <button
                    key={choice.label}
                    type="button"
                    onClick={() => setThumbnailUrl(choice.url)}
                    className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                      active ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                    title={choice.label}
                  >
                    <img
                      src={choice.url}
                      alt={choice.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Repair Steps / Description *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain tools used, temperature profile, diode readings, or IC replacement tips..."
              className="w-full rounded-xl bg-[#060A12] border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>

          {/* Admin-only Premium Toggle (hidden when URL rule decides tier automatically) */}
          {currentUser.role === 'admin' &&
            !(
              sourceMode === 'link' &&
              (parsedUrl.kind === 'gdrive' ||
                parsedUrl.kind === 'youtube' ||
                parsedUrl.kind === 'instagram')
            ) && (
              <label className="flex items-center justify-between gap-3 rounded-xl bg-[#060A12] border border-amber-500/30 px-4 py-3 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Crown className="h-4 w-4 text-amber-400 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Premium Training Video (₹99 Plan)
                    </p>
                    <p className="text-xs text-slate-400">
                      Unlocked only after ₹99 account transfer verification
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isPremium}
                  onChange={(e) => setIsPremium(e.target.checked)}
                  className="h-5 w-5 accent-blue-600 rounded"
                />
              </label>
            )}

          {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              disabled={uploading}
              className="min-h-[48px] flex-1 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {uploading ? 'Publishing...' : 'Publish Video'}
            </button>
            <button
              type="button"
              onClick={onOpenReels}
              className="min-h-[48px] px-5 rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 text-sm font-semibold text-slate-200 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="h-4 w-4" />
              Watch Reels
            </button>
          </div>
        </form>

        {/* My Uploaded Videos Sidebar */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-300">
              Your Uploaded Videos ({myVideos.length})
            </h2>
          </div>

          {myVideos.length === 0 ? (
            <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 p-8 text-center">
              <Film className="h-8 w-8 text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-white">No uploads yet</p>
              <p className="text-xs text-slate-400 mt-1">
                Publish your first repair reel to build your shop profile.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 divide-y divide-slate-800/70 overflow-hidden">
              {myVideos.map((v) => (
                <div key={v.id} className="p-3.5 flex items-center gap-3">
                  <img
                    src={v.thumbnailUrl}
                    alt={v.title}
                    referrerPolicy="no-referrer"
                    className="h-14 w-20 rounded-lg object-cover shrink-0 bg-slate-900"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white line-clamp-1">{v.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                      {v.category} · {v.duration}
                      {v.videoUrl
                        ? ' · Public link'
                        : v.localVideoKey
                          ? ' · Local video'
                          : ''}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      {formatCompactCount(v.views)} views · {v.likes} likes ·{' '}
                      {formatRelativeDate(v.createdAt)}
                    </p>
                  </div>
                  {confirmDeleteId === v.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteVideo(v.id);
                        setConfirmDeleteId(null);
                        onNotify('Video deleted.', 'info');
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white shrink-0 cursor-pointer"
                    >
                      Confirm
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(v.id)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 shrink-0 cursor-pointer"
                      aria-label={`Delete ${v.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
