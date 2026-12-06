import React, { useEffect, useState } from 'react';
import api from '../services/api';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
const SERVER_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

const isProtectedUploadSrc = (src) => {
  if (!src || typeof src !== 'string') return false;
  if (src.startsWith('data:') || src.startsWith('blob:')) return false;
  if (src.startsWith('/uploads/')) return true;
  if (src.startsWith(SERVER_ORIGIN + '/uploads/')) return true;
  if (/^https?:\/\/localhost:\d+\/uploads\//i.test(src)) return true;
  return false;
};

const toAbsoluteMediaUrl = (src) => {
  if (!src) return '';
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:') || src.startsWith('blob:')) {
    return src;
  }
  return `${SERVER_ORIGIN}${src.startsWith('/') ? src : `/${src}`}`;
};

export function useAuthenticatedMediaUrl(src, fallbackSrc = '') {
  const [resolvedUrl, setResolvedUrl] = useState(() => (
    isProtectedUploadSrc(src) ? '' : toAbsoluteMediaUrl(src)
  ));
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
    if (!src) {
      setResolvedUrl('');
      return undefined;
    }

    if (!isProtectedUploadSrc(src)) {
      setResolvedUrl(toAbsoluteMediaUrl(src));
      return undefined;
    }

    let active = true;
    let objectUrl = '';

    const loadBlob = async () => {
      try {
        const res = await api.get(toAbsoluteMediaUrl(src), { responseType: 'blob' });
        if (!active) return;
        objectUrl = URL.createObjectURL(res.data);
        setResolvedUrl(objectUrl);
      } catch {
        if (!active) return;
        setHasError(true);
        setResolvedUrl(fallbackSrc || '');
      }
    };

    loadBlob();

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src, fallbackSrc]);

  return { resolvedUrl, hasError };
}

export function AuthenticatedImage({ src, fallbackSrc = '', alt = '', className = '', ...props }) {
  const { resolvedUrl } = useAuthenticatedMediaUrl(src, fallbackSrc);
  if (!resolvedUrl) {
    return <div className={`bg-slate-100 animate-pulse ${className}`} aria-label={alt} />;
  }
  return <img src={resolvedUrl} alt={alt} className={className} {...props} />;
}

export function AuthenticatedAudio({ src, className = '', ...props }) {
  const { resolvedUrl } = useAuthenticatedMediaUrl(src);
  if (!resolvedUrl) return null;
  return <audio src={resolvedUrl} className={className} {...props} />;
}

export function AuthenticatedVideo({ src, className = '', ...props }) {
  const { resolvedUrl } = useAuthenticatedMediaUrl(src);
  if (!resolvedUrl) return null;
  return <video src={resolvedUrl} className={className} {...props} />;
}

export function AuthenticatedMediaLink({ src, fallbackSrc = '', className = '', children, ...props }) {
  const { resolvedUrl } = useAuthenticatedMediaUrl(src, fallbackSrc);
  return (
    <a
      href={resolvedUrl || '#'}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => {
        if (!resolvedUrl) e.preventDefault();
      }}
      className={className}
      {...props}
    >
      {children}
    </a>
  );
}
