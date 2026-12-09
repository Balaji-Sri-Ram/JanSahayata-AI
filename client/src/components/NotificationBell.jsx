import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  AlertTriangle,
  CheckCircle2,
  Flame,
  MessageSquarePlus,
  Clock,
  Trash2
} from 'lucide-react';
import { citizenApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

function formatRelative(ts) {
  if (!ts) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const TYPE_STYLE = {
  sla_breach: { Icon: AlertTriangle, bg: 'bg-red-100 text-red-700' },
  escalated: { Icon: Flame, bg: 'bg-purple-100 text-purple-700' },
  disputed: { Icon: AlertTriangle, bg: 'bg-red-100 text-red-700' },
  info_request: { Icon: MessageSquarePlus, bg: 'bg-amber-100 text-amber-800' },
  resolved: { Icon: CheckCircle2, bg: 'bg-emerald-100 text-emerald-700' },
  update: { Icon: Clock, bg: 'bg-blue-100 text-[#0b2545]' }
};

export default function NotificationBell() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [readIds, setReadIds] = useState(() => new Set());
  const [legacySeenAt, setLegacySeenAt] = useState(0);
  const [clearedAt, setClearedAt] = useState(0);

  const wrapRef = useRef(null);
  const listContainerRef = useRef(null);
  const rowRefs = useRef(new Map());
  const pendingReadTimersRef = useRef(new Map());

  const userKey = user?._id || user?.id || user?.email || 'user';
  const legacySeenKey = `jansahayata_notif_seen_${userKey}`;
  const readIdsKey = `jansahayata_notif_read_ids_${userKey}`;
  const clearedAtKey = `jansahayata_notif_cleared_${userKey}`;

  useEffect(() => {
    try {
      const savedSeen = Number(localStorage.getItem(legacySeenKey) || '0');
      setLegacySeenAt(Number.isFinite(savedSeen) ? savedSeen : 0);

      const savedCleared = Number(localStorage.getItem(clearedAtKey) || '0');
      setClearedAt(Number.isFinite(savedCleared) ? savedCleared : 0);

      const rawIds = localStorage.getItem(readIdsKey);
      const parsedIds = rawIds ? JSON.parse(rawIds) : [];
      setReadIds(new Set(Array.isArray(parsedIds) ? parsedIds : []));
    } catch {
      setLegacySeenAt(0);
      setClearedAt(0);
      setReadIds(new Set());
    }
  }, [legacySeenKey, readIdsKey, clearedAtKey]);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const res = await citizenApi.getNotifications();
      if (res.data?.success) {
        setItems(res.data.data || []);
      }
    } catch {
      // Silent fallback
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setItems([]);
      return undefined;
    }
    fetchNotifications();
    const id = setInterval(fetchNotifications, 60000);
    return () => clearInterval(id);
  }, [isAuthenticated, fetchNotifications]);

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const visibleItems = useMemo(
    () => items.filter((n) => new Date(n.timestamp).getTime() > clearedAt),
    [items, clearedAt]
  );

  const isNotificationRead = useCallback(
    (n) => {
      if (!n) return true;
      if (readIds.has(n.id)) return true;
      const ts = new Date(n.timestamp).getTime();
      return legacySeenAt > 0 && ts <= legacySeenAt;
    },
    [readIds, legacySeenAt]
  );

  const markIdsAsRead = useCallback(
    (idsToMark) => {
      if (!idsToMark || idsToMark.length === 0) return;
      setReadIds((prev) => {
        let changed = false;
        const next = new Set(prev);
        idsToMark.forEach((id) => {
          if (id && !next.has(id)) {
            next.add(id);
            changed = true;
          }
        });
        if (!changed) return prev;
        try {
          // Keep latest 300 IDs bounded in localStorage
          const arr = Array.from(next).slice(-300);
          localStorage.setItem(readIdsKey, JSON.stringify(arr));
        } catch {}
        return next;
      });
    },
    [readIdsKey]
  );

  // Automatically mark visible notifications as read on open and as the user scrolls down
  useEffect(() => {
    const timersMap = pendingReadTimersRef.current;
    if (!open || !listContainerRef.current || visibleItems.length === 0) {
      return undefined;
    }

    if (typeof IntersectionObserver === 'undefined') {
      markIdsAsRead(visibleItems.map((n) => n.id));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const notifId = entry.target.getAttribute('data-notif-id');
          if (!notifId) return;

          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            if (!timersMap.has(notifId)) {
              const tid = window.setTimeout(() => {
                timersMap.delete(notifId);
                markIdsAsRead([notifId]);
              }, 350);
              timersMap.set(notifId, tid);
            }
          } else if (timersMap.has(notifId)) {
            window.clearTimeout(timersMap.get(notifId));
            timersMap.delete(notifId);
          }
        });
      },
      {
        root: listContainerRef.current,
        threshold: 0.5
      }
    );

    visibleItems.forEach((n) => {
      if (!isNotificationRead(n)) {
        const el = rowRefs.current.get(n.id);
        if (el) observer.observe(el);
      }
    });

    return () => {
      observer.disconnect();
      timersMap.forEach((tid) => window.clearTimeout(tid));
      timersMap.clear();
    };
  }, [open, visibleItems, isNotificationRead, markIdsAsRead]);

  if (!isAuthenticated) return null;

  const unreadCount = visibleItems.filter((n) => !isNotificationRead(n)).length;

  const handleClearAll = () => {
    const maxItemTs = visibleItems.reduce(
      (max, n) => Math.max(max, new Date(n.timestamp).getTime() || 0),
      0
    );
    const nextClearedAt = Math.max(Date.now(), maxItemTs);
    setClearedAt(nextClearedAt);
    try {
      localStorage.setItem(clearedAtKey, String(nextClearedAt));
    } catch {}
  };

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) fetchNotifications();
        }}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className="relative w-9 h-9 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[#0b2545] inline-flex items-center justify-center transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="In-app notifications"
          className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-[90]"
        >
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#0b2545]">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
                  {unreadCount} new
                </span>
              )}
            </div>
            {visibleItems.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear all</span>
              </button>
            )}
          </div>

          <div
            ref={listContainerRef}
            className="max-h-80 overflow-y-auto divide-y divide-slate-100"
          >
            {loading && visibleItems.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">Loading alerts...</div>
            ) : visibleItems.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                You&apos;re all caught up. No recent alerts.
              </div>
            ) : (
              visibleItems.map((n) => {
                const isUnread = !isNotificationRead(n);
                const style = TYPE_STYLE[n.type] || TYPE_STYLE.update;
                const Icon = style.Icon;
                return (
                  <button
                    key={n.id}
                    ref={(el) => {
                      if (el) rowRefs.current.set(n.id, el);
                      else rowRefs.current.delete(n.id);
                    }}
                    data-notif-id={n.id}
                    type="button"
                    onClick={() => {
                      markIdsAsRead([n.id]);
                      setOpen(false);
                      navigate(n.link);
                    }}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                      isUnread ? 'bg-blue-50/40' : 'bg-white'
                    }`}
                  >
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${style.bg}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 truncate">{n.title}</span>
                        <span className="text-[10px] text-slate-500 shrink-0 tabular-nums">
                          {formatRelative(n.timestamp)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{n.message}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
