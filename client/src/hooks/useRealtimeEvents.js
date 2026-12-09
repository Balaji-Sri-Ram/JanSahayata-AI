import { useEffect, useRef, useState } from 'react';
import { showBrowserNotification } from '../utils/browserPush';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export function useRealtimeEvents({ token, isAuthenticated, userRole }) {
  const [connected, setConnected] = useState(false);
  const esRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setConnected(false);
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
      return undefined;
    }

    const streamUrl = `${API_BASE_URL}/realtime/stream?token=${encodeURIComponent(token)}`;
    const es = new EventSource(streamUrl);
    esRef.current = es;

    es.addEventListener('connected', () => {
      setConnected(true);
    });

    es.addEventListener('grievance_event', (event) => {
      try {
        const payload = JSON.parse(event.data || '{}');
        window.dispatchEvent(new CustomEvent('jansahayata:realtime', { detail: payload }));

        if (payload?.title) {
          const targetUrl =
            userRole === 'SUPER_ADMIN'
              ? '/admin/dashboard'
              : userRole === 'EMPLOYEE'
              ? `/staff/complaints/${payload.complaintId || ''}`
              : `/complaint/${payload.complaintId || ''}`;
          showBrowserNotification({
            title: payload.title,
            body: payload.message || `Complaint ${payload.complaintId || ''} updated.`,
            url: targetUrl
          });
        }
      } catch {
        // Ignore malformed SSE payload
      }
    });

    es.onerror = () => {
      setConnected(false);
    };

    return () => {
      setConnected(false);
      es.close();
      esRef.current = null;
    };
  }, [token, isAuthenticated, userRole]);

  return { connected };
}
