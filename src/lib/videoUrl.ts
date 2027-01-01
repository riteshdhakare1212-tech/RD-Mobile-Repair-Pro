export type ParsedVideoSource =
  | {
      kind: 'youtube';
      label: 'YouTube';
      videoId: string;
      embedUrl: string;
      thumbnailUrl: string;
      isShort: boolean;
      isProfile?: boolean;
      openUrl: string;
    }
  | {
      kind: 'gdrive';
      label: 'Google Drive';
      fileId: string;
      isFolder: boolean;
      embedUrl: string;
      thumbnailUrl: string;
      openUrl: string;
    }
  | {
      kind: 'instagram';
      label: 'Instagram';
      shortcode: string;
      embedUrl: string;
      isProfile?: boolean;
      openUrl: string;
    }
  | {
      kind: 'telegram';
      label: 'Telegram';
      channel: string;
      postId: string;
      embedUrl: string;
      isProfile?: boolean;
      openUrl: string;
    }
  | {
      kind: 'direct';
      label: 'Direct Video';
      src: string;
      openUrl: string;
    }
  | {
      kind: 'invalid';
    };

export function parseYouTubeId(rawUrl: string): { id: string; isShort: boolean } | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? { id, isShort: false } : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts[0] === 'shorts' && parts[1] && /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1])) {
        return { id: parts[1], isShort: true };
      }
      if (parts[0] === 'embed' && parts[1] && /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1])) {
        return { id: parts[1], isShort: false };
      }
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return { id: v, isShort: false };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function parseYouTubeChannel(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^(www\.|m\.)/, '').toLowerCase();
    if (host !== 'youtube.com') return null;
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0]?.startsWith('@') && parts[0].length > 1) return parts[0];
    if ((parts[0] === 'channel' || parts[0] === 'c' || parts[0] === 'user') && parts[1]) {
      return parts[1];
    }
    return null;
  } catch {
    return null;
  }
}

export function parseGoogleDriveSource(
  rawUrl: string
): { id: string; isFolder: boolean } | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 'drive.google.com' && host !== 'docs.google.com') {
      return null;
    }

    const parts = url.pathname.split('/').filter(Boolean);
    const foldersIdx = parts.indexOf('folders');
    if (
      foldersIdx !== -1 &&
      parts[foldersIdx + 1] &&
      /^[a-zA-Z0-9_-]{10,80}$/.test(parts[foldersIdx + 1])
    ) {
      return { id: parts[foldersIdx + 1], isFolder: true };
    }

    const dIndex = parts.indexOf('d');
    if (dIndex !== -1 && parts[dIndex + 1] && /^[a-zA-Z0-9_-]{10,80}$/.test(parts[dIndex + 1])) {
      return { id: parts[dIndex + 1], isFolder: false };
    }

    const idParam = url.searchParams.get('id');
    if (idParam && /^[a-zA-Z0-9_-]{10,80}$/.test(idParam)) {
      return { id: idParam, isFolder: false };
    }

    return null;
  } catch {
    return null;
  }
}

export function parseInstagramPost(
  rawUrl: string
): { type: 'reel' | 'p' | 'tv'; code: string } | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^(www\.|m\.)/, '').toLowerCase();
    if (host !== 'instagram.com' && host !== 'instagr.am') {
      return null;
    }
    const parts = url.pathname.split('/').filter(Boolean);
    if (
      (parts[0] === 'reel' || parts[0] === 'reels' || parts[0] === 'p' || parts[0] === 'tv') &&
      parts[1] &&
      /^[a-zA-Z0-9_-]{5,32}$/.test(parts[1])
    ) {
      const normalizedType: 'reel' | 'p' | 'tv' = parts[0] === 'reels' ? 'reel' : parts[0];
      return { type: normalizedType, code: parts[1] };
    }
    return null;
  } catch {
    return null;
  }
}

export function parseInstagramProfile(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^(www\.|m\.)/, '').toLowerCase();
    if (host !== 'instagram.com' && host !== 'instagr.am') return null;
    const parts = url.pathname.split('/').filter(Boolean);
    const reserved = new Set(['reel', 'reels', 'p', 'tv', 'explore', 'accounts', 'stories', 'direct']);
    if (parts[0] && !reserved.has(parts[0].toLowerCase())) {
      return parts[0];
    }
    return null;
  } catch {
    return null;
  }
}

export function parseTelegramPost(
  rawUrl: string
): { channel: string; postId: string } | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 't.me' && host !== 'telegram.me' && host !== 'telegram.dog') {
      return null;
    }
    const parts = url.pathname.split('/').filter(Boolean);
    // Public post: t.me/channelName/123 or t.me/s/channelName/123
    const startIdx = parts[0] === 's' ? 1 : 0;
    const channel = parts[startIdx];
    const postId = parts[startIdx + 1];
    if (
      channel &&
      postId &&
      /^[a-zA-Z0-9_]{4,64}$/.test(channel) &&
      /^\d+$/.test(postId)
    ) {
      return { channel, postId };
    }
    return null;
  } catch {
    return null;
  }
}

export function parseTelegramChannelOrInvite(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 't.me' && host !== 'telegram.me' && host !== 'telegram.dog') return null;
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0]?.startsWith('+') && parts[0].length > 2) return parts[0];
    if (parts[0] === 'joinchat' && parts[1]) return parts[1];
    if (parts[0] === 's' && parts[1]) return parts[1];
    if (parts[0] && /^[a-zA-Z0-9_]{4,64}$/.test(parts[0])) return parts[0];
    return null;
  } catch {
    return null;
  }
}

export function parseVideoUrl(rawUrl: string): ParsedVideoSource {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { kind: 'invalid' };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { kind: 'invalid' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { kind: 'invalid' };
  }

  const yt = parseYouTubeId(trimmed);
  if (yt) {
    return {
      kind: 'youtube',
      label: 'YouTube',
      videoId: yt.id,
      isShort: yt.isShort,
      isProfile: false,
      embedUrl: `https://www.youtube.com/embed/${yt.id}?rel=0&modestbranding=1&playsinline=1`,
      thumbnailUrl: `https://img.youtube.com/vi/${yt.id}/hqdefault.jpg`,
      openUrl: trimmed,
    };
  }

  const ytChannel = parseYouTubeChannel(trimmed);
  if (ytChannel) {
    return {
      kind: 'youtube',
      label: 'YouTube',
      videoId: ytChannel,
      isShort: false,
      isProfile: true,
      embedUrl: '',
      thumbnailUrl: '',
      openUrl: trimmed,
    };
  }

  const drive = parseGoogleDriveSource(trimmed);
  if (drive) {
    return {
      kind: 'gdrive',
      label: drive.isFolder ? ('Google Drive Folder' as 'Google Drive') : 'Google Drive',
      fileId: drive.id,
      isFolder: drive.isFolder,
      embedUrl: drive.isFolder
        ? `https://drive.google.com/embeddedfolderview?id=${drive.id}#list`
        : `https://drive.google.com/file/d/${drive.id}/preview`,
      thumbnailUrl: drive.isFolder
        ? ''
        : `https://drive.google.com/thumbnail?id=${drive.id}&sz=w800`,
      openUrl: trimmed,
    };
  }

  const ig = parseInstagramPost(trimmed);
  if (ig) {
    return {
      kind: 'instagram',
      label: 'Instagram',
      shortcode: ig.code,
      isProfile: false,
      embedUrl: `https://www.instagram.com/${ig.type}/${ig.code}/embed/`,
      openUrl: trimmed,
    };
  }

  const igProfile = parseInstagramProfile(trimmed);
  if (igProfile) {
    return {
      kind: 'instagram',
      label: 'Instagram',
      shortcode: igProfile,
      isProfile: true,
      embedUrl: '',
      openUrl: trimmed,
    };
  }

  const tg = parseTelegramPost(trimmed);
  if (tg) {
    return {
      kind: 'telegram',
      label: 'Telegram',
      channel: tg.channel,
      postId: tg.postId,
      isProfile: false,
      embedUrl: `https://t.me/${tg.channel}/${tg.postId}?embed=1&dark=1`,
      openUrl: trimmed,
    };
  }

  const tgInvite = parseTelegramChannelOrInvite(trimmed);
  if (tgInvite) {
    return {
      kind: 'telegram',
      label: 'Telegram',
      channel: tgInvite,
      postId: '',
      isProfile: true,
      embedUrl: '',
      openUrl: trimmed,
    };
  }

  return { kind: 'direct', label: 'Direct Video', src: trimmed, openUrl: trimmed };
}
