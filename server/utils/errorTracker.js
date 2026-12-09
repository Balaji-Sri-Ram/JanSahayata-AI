import crypto from 'crypto';
import { logger } from './logger.js';

function parseSentryDsn(dsn) {
  if (!dsn) return null;
  try {
    const parsed = new URL(dsn.trim());
    const projectId = parsed.pathname.replace(/^\/+/, '');
    if (!projectId || !parsed.username) return null;
    const envelopeUrl = `${parsed.protocol}//${parsed.host}/api/${projectId}/envelope/`;
    return {
      dsn: dsn.trim(),
      publicKey: parsed.username,
      envelopeUrl
    };
  } catch {
    return null;
  }
}

function buildSentryEvent(err, context = {}) {
  const eventId = crypto.randomUUID().replace(/-/g, '');
  const req = context.req;

  return {
    event_id: eventId,
    timestamp: new Date().toISOString(),
    platform: 'node',
    level: 'error',
    environment: process.env.NODE_ENV || 'development',
    server_name: 'jansahayata-api',
    exception: {
      values: [
        {
          type: err?.name || 'Error',
          value: err?.message || String(err),
          stacktrace: err?.stack
            ? {
                frames: err.stack
                  .split('\n')
                  .slice(1, 15)
                  .map((line) => ({ function: line.trim() }))
              }
            : undefined
        }
      ]
    },
    request: req
      ? {
          method: req.method,
          url: req.originalUrl || req.url,
          headers: {
            'x-request-id': req.requestId
          }
        }
      : undefined,
    extra: context.extra || {}
  };
}

export async function captureException(err, context = {}) {
  logger.error('captured_exception', {
    requestId: context.req?.requestId,
    err,
    extra: context.extra
  });

  const sentryConfig = parseSentryDsn(process.env.SENTRY_DSN);
  if (!sentryConfig) {
    return { sent: false, reason: 'SENTRY_DSN not configured' };
  }

  try {
    const event = buildSentryEvent(err, context);
    const header = JSON.stringify({
      event_id: event.event_id,
      sent_at: new Date().toISOString(),
      dsn: sentryConfig.dsn
    });
    const itemHeader = JSON.stringify({ type: 'event' });
    const payload = `${header}\n${itemHeader}\n${JSON.stringify(event)}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    const res = await fetch(sentryConfig.envelopeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${sentryConfig.publicKey}, sentry_client=jansahayata/1.0`
      },
      body: payload,
      signal: controller.signal
    });

    clearTimeout(timeout);
    return { sent: res.ok, eventId: event.event_id, status: res.status };
  } catch (sendErr) {
    logger.warn('sentry_dispatch_failed', { err: sendErr });
    return { sent: false, reason: sendErr.message };
  }
}

export function initProcessErrorTracking() {
  if (process.env.NODE_ENV === 'test') return;

  process.on('unhandledRejection', (reason) => {
    const err = reason instanceof Error ? reason : new Error(String(reason));
    captureException(err, { extra: { source: 'unhandledRejection' } });
  });

  process.on('uncaughtException', (err) => {
    captureException(err, { extra: { source: 'uncaughtException' } });
  });
}
