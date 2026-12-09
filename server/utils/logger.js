import crypto from 'crypto';

const SERVICE_NAME = 'jansahayata-api';

function serializeError(err) {
  if (!err) return undefined;
  return {
    name: err.name || 'Error',
    message: err.message || String(err),
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack
  };
}

function writeLog(level, message, meta = {}) {
  if (process.env.NODE_ENV === 'test' && level !== 'error' && process.env.LOG_IN_TEST !== 'true') {
    return;
  }

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: SERVICE_NAME,
    env: process.env.NODE_ENV || 'development',
    message,
    ...meta
  };

  if (entry.err instanceof Error) {
    entry.err = serializeError(entry.err);
  }

  const line = JSON.stringify(entry);
  if (level === 'error') {
    process.stderr.write(`${line}\n`);
  } else {
    process.stdout.write(`${line}\n`);
  }
}

export const logger = {
  info: (message, meta) => writeLog('info', message, meta),
  warn: (message, meta) => writeLog('warn', message, meta),
  error: (message, meta) => writeLog('error', message, meta)
};

export const requestLoggerMiddleware = (req, res, next) => {
  const startNs = process.hrtime.bigint();
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.requestId = String(requestId);
  res.setHeader('X-Request-Id', req.requestId);

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    const statusCode = res.statusCode;
    const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';

    writeLog(level, 'http_request', {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl || req.url,
      statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
      ip: req.ip,
      userId: req.user?._id ? String(req.user._id) : undefined,
      role: req.user?.role || undefined
    });
  });

  next();
};
