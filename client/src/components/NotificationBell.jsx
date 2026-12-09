import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  AlertTriangle,
  CheckCircle2,
  Flame,
  MessageSquarePlus,
  Clock,
  Trash2,
  BellRing
} from 'lucide-react';
import { citizenApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  isPushSupported,
  isPushEnabled,
  enableBrowserPush,
  disableBrowserPush
} from '../utils/browserPush';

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
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pushOn, setPushOn] = useState(() => isPushEnabled());

  const wrapRef = useRef(null);
  const listContainerRef = useRef(null);
  const rowRefs = useRef(new Map());
  const pendingReadTimersRef = useRef(new Map());
  const syncedReadIdsRef = useRef(new Set());

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated || user?.role === 'SUPER_ADMIN') return;
    try {
      setLoading(true);
      const res = await citizenApi.getNotifications();
      if (res.data?.success) {
        const incoming = Array.isArray(res.data.data) ? res.data.data : [];
        setItems(
          incoming.map((n) => ({
            ...n,
            isRead: Boolean(n.isRead || syncedReadIdsRef.current.has(n.id))
          }))
        );
      }
    } catch {
      // Silent fallback
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || user?.role === 'SUPER_ADMIN') {
      setItems([]);
      syncedReadIdsRef.current.clear();
      return undefined;
    }
    fetchNotifications();
    const id = setInterval(fetchNotifications, 30000);
    const onFocus = () => fetchNotifications();
    const onRealtime = () => fetchNotifications();
    window.addEventListener('focus', onFocus);
    window.addEventListener('jansahayata:realtime', onRealtime);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('jansahayata:realtime', onRealtime);
    };
  }, [isAuthenticated, user?.role, fetchNotifications]);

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

  const markIdsAsRead = useCallback((idsToMark) => {
    const freshIds = (idsToMark || []).filter(
      (id) => id && !syncedReadIdsRef.current.has(id)
    );
    if (freshIds.length === 0) return;

    freshIds.forEach((id) => syncedReadIdsRef.current.add(id));

    setItems((prev) =>
      prev.map((item) =>
        freshIds.includes(item.id) ? { ...item, isRead: true } : item
      )
    );

    citizenApi.markNotificationsRead(freshIds).catch(() => {
      // Keep optimistic state; next sync will retry if needed
    });
  }, []);

  const scheduleRead = useCallback(
    (notifId) => {
      const timersMap = pendingReadTimersRef.current;
      if (!notifId || syncedReadIdsRef.current.has(notifId) || timersMap.has(notifId)) {
        return;
      }
      const tid = window.setTimeout(() => {
        timersMap.delete(notifId);
        markIdsAsRead([notifId]);
      }, 320);
      timersMap.set(notifId, tid);
    },
    [markIdsAsRead]
  );

  // Automatically mark visible notifications as read on open and as the user scrolls down
  useEffect(() => {
    const timersMap = pendingReadTimersRef.current;
    const container = listContainerRef.current;
    if (!open || !container || items.length === 0) {
      return undefined;
    }

    const checkVisibleBounds = () => {
      const cRect = container.getBoundingClientRect();
      items.forEach((n) => {
        if (n.isRead || syncedReadIdsRef.current.has(n.id)) return;
        const el = rowRefs.current.get(n.id);
        if (!el) return;
        const r = el.getBoundingClientRect();
        const visibleHeight = Math.min(r.bottom, cRect.bottom) - Math.max(r.top, cRect.top);
        if (visibleHeight >= Math.min(r.height * 0.5, 24)) {
          scheduleRead(n.id);
        } else if (timersMap.has(n.id)) {
          window.clearTimeout(timersMap.get(n.id));
          timersMap.delete(n.id);
        }
      });
    };

    let observer = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const notifId = entry.target.getAttribute('data-notif-id');
            if (!notifId) return;
            if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
              scheduleRead(notifId);
            } else if (timersMap.has(notifId)) {
              window.clearTimeout(timersMap.get(notifId));
              timersMap.delete(notifId);
            }
          });
        },
        { root: container, threshold: 0.5 }
      );

      items.forEach((n) => {
        if (!n.isRead && !syncedReadIdsRef.current.has(n.id)) {
          const el = rowRefs.current.get(n.id);
          if (el) observer.observe(el);
        }
      });
    }

    // Immediate bounds check + scroll listener ensures fast/slow scrolling always marks visible rows
    const rafId = window.requestAnimationFrame(checkVisibleBounds);
    container.addEventListener('scroll', checkVisibleBounds, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      container.removeEventListener('scroll', checkVisibleBounds);
      if (observer) observer.disconnect();
      timersMap.forEach((tid) => window.clearTimeout(tid));
      timersMap.clear();
    };
  }, [open, items, scheduleRead]);

  if (!isAuthenticated || user?.role === 'SUPER_ADMIN') return null;

  const unreadCount = items.filter((n) => !n.isRead).length;

  const handleClearAll = async () => {
    setItems([]);
    syncedReadIdsRef.current.clear();
    try {
      await citizenApi.clearNotifications();
    } catch {
      fetchNotifications();
    }
  };

  const handleTogglePush = async () => {
    if (pushOn) {
      disableBrowserPush();
      setPushOn(false);
      return;
    }
    try {
      await enableBrowserPush();
      setPushOn(true);
    } catch (err) {
      if (toast?.error) {
        toast.error(err.message || 'Could not enable browser notifications.');
      }
    }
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
            <span className="text-xs font-bold text-[#0b2545]">Notifications</span>
            <div className="flex items-center gap-2">
              {isPushSupported() && (
                <button
                  type="button"
                  onClick={handleTogglePush}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold cursor-pointer transition-colors ${
                    pushOn
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-white border-slate-300 text-[#0b2545] hover:bg-slate-100'
                  }`}
                  title={pushOn ? 'Disable browser pop-up alerts' : 'Allow browser pop-up alerts even when tab is in background'}
                >
                  <BellRing className="w-3 h-3" />
                  <span>{pushOn ? 'Alerts On' : 'Allow Alerts'}</span>
                </button>
              )}
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          <div
            ref={listContainerRef}
            className="max-h-80 overflow-y-auto divide-y divide-slate-100"
          >
            {loading && items.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">Loading alerts...</div>
            ) : items.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                You&apos;re all caught up. No recent alerts.
              </div>
            ) : (
              items.map((n) => {
                const isUnread = !n.isRead;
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
