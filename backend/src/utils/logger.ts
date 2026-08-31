type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const currentLevel: LogLevel = (process.env.LOG_LEVEL as LogLevel) || 'info';

const formatMessage = (level: LogLevel, message: string, meta?: unknown): string => {
  const timestamp = new Date().toISOString();
  const formattedMeta = meta ? ` | ${typeof meta === 'object' ? JSON.stringify(meta) : meta}` : '';
  return `[${timestamp}] [${level.toUpperCase()}] ${message}${formattedMeta}`;
};

export const logger = {
  debug(message: string, meta?: unknown) {
    if (LOG_LEVELS[currentLevel] <= LOG_LEVELS.debug) {
      console.debug(`\x1b[34m${formatMessage('debug', message, meta)}\x1b[0m`);
    }
  },
  info(message: string, meta?: unknown) {
    if (LOG_LEVELS[currentLevel] <= LOG_LEVELS.info) {
      console.info(`\x1b[32m${formatMessage('info', message, meta)}\x1b[0m`);
    }
  },
  warn(message: string, meta?: unknown) {
    if (LOG_LEVELS[currentLevel] <= LOG_LEVELS.warn) {
      console.warn(`\x1b[33m${formatMessage('warn', message, meta)}\x1b[0m`);
    }
  },
  error(message: string, meta?: unknown) {
    if (LOG_LEVELS[currentLevel] <= LOG_LEVELS.error) {
      console.error(`\x1b[31m${formatMessage('error', message, meta)}\x1b[0m`);
    }
  },
};
