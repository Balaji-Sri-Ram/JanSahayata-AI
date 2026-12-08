import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  AlertTriangle,
  CheckCircle2,
  Flame,
  MessageSquarePlus,
  Clock,
  CheckCheck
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
  const [lastSeenAt, setLastSeenAt] = useState(0);
  const wrapRef = useRef(null);

  const storageKey = `jansahayata_notif_seen_${user?._id || user?.id || user?.email || 'user'}`;

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(storageKey) || '0');
      setLastSeenAt(Number.isFinite(saved) ? saved : 0);
    } catch {
      setLastSeenAt(0);
    }
  }, [storageKey]);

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

  if (!isAuthenticated) return null;

  const unreadCount = items.filter((n) => new Date(n.timestamp).getTime() > lastSeenAt).length;

  const markAllRead = () => {
    const nowMs = Date.now();
    setLastSeenAt(nowMs);
    try {
      localStorage.setItem(storageKey, String(nowMs));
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
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0b2545] hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {loading && items.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">Loading alerts...</div>
            ) : items.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                You&apos;re all caught up. No recent alerts.
              </div>
            ) : (
              items.map((n) => {
                const isUnread = new Date(n.timestamp).getTime() > lastSeenAt;
                const style = TYPE_STYLE[n.type] || TYPE_STYLE.update;
                const Icon = style.Icon;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markAllRead();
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
