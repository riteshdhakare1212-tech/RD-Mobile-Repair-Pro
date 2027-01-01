import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import { getPhotoBlobUrl } from '../lib/photoStore';

interface CustomerPhotoTileProps {
  /** Either an IndexedDB photo key or a direct blob/data preview URL */
  photoRef: string;
  alt: string;
  onView?: (resolvedUrl: string) => void;
  onDelete?: () => void;
  className?: string;
}

export const CustomerPhotoTile: React.FC<CustomerPhotoTileProps> = ({
  photoRef,
  alt,
  onView,
  onDelete,
  className = '',
}) => {
  const [url, setUrl] = useState<string | null>(
    photoRef.startsWith('blob:') || photoRef.startsWith('data:') ? photoRef : null
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let revokeUrl: string | null = null;

    if (photoRef.startsWith('blob:') || photoRef.startsWith('data:')) {
      setUrl(photoRef);
      setFailed(false);
      return;
    }

    getPhotoBlobUrl(photoRef).then((resolved) => {
      if (!active) {
        if (resolved && resolved.startsWith('blob:') && resolved !== photoRef) {
          URL.revokeObjectURL(resolved);
        }
        return;
      }
      if (resolved) {
        if (resolved.startsWith('blob:')) revokeUrl = resolved;
        setUrl(resolved);
        setFailed(false);
      } else {
        setFailed(true);
      }
    });

    return () => {
      active = false;
      if (revokeUrl) URL.revokeObjectURL(revokeUrl);
    };
  }, [photoRef]);

  return (
    <div
      className={`relative aspect-square rounded-xl overflow-hidden bg-[#060A12] border border-slate-800 group ${className}`}
    >
      {url && !failed ? (
        <button
          type="button"
          onClick={() => onView?.(url)}
          className="w-full h-full block cursor-pointer"
          aria-label={`View ${alt}`}
        >
          <img
            src={url}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        </button>
      ) : (
        <div className="w-full h-full flex items-center justify-center text-slate-600">
          <ImageIcon className="h-6 w-6" />
        </div>
      )}

      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="absolute top-1.5 right-1.5 h-7 w-7 rounded-full bg-black/80 hover:bg-rose-600 border border-slate-700/80 text-white flex items-center justify-center transition-colors cursor-pointer"
          aria-label={`Remove ${alt}`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
