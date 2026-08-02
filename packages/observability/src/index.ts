type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  context?: Record<string, unknown>;
  error?: Error;
}

export class Logger {
  private readonly service: string;
  private readonly minLevel: LogLevel;
  private readonly levelPriority: Record<LogLevel, number> = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
  };

  constructor(service: string, minLevel: LogLevel = 'info') {
    this.service = service;
    this.minLevel = minLevel;
  }

  private shouldLog(level: LogLevel): boolean {
    return this.levelPriority[level] >= this.levelPriority[this.minLevel];
  }

  private write(entry: LogEntry): void {
    const output = JSON.stringify(entry);
    switch (entry.level) {
      case 'debug':
      case 'info':
        process.stdout.write(output + '\n');
        break;
      case 'warn':
      case 'error':
        process.stderr.write(output + '\n');
        break;
    }
  }

  private log(level: LogLevel, message: string, context?: Record<string, unknown>, error?: Error): void {
    if (!this.shouldLog(level)) return;

    this.write({
      level,
      message,
      timestamp: new Date().toISOString(),
      context: { service: this.service, ...context },
      error,
    });
  }

  debug(message: string, context?: Record<string, unknown>): void {
    this.log('debug', message, context);
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.log('info', message, context);
  }

  warn(message: string, context?: Record<string, unknown>, error?: Error): void {
    this.log('warn', message, context, error);
  }

  error(message: string, context?: Record<string, unknown>, error?: Error): void {
    this.log('error', message, context, error);
  }

  child(bindings: Record<string, unknown>): Logger {
    const childLogger = new Logger(this.service, this.minLevel);
    const originalLog = childLogger.log.bind(childLogger);
    (childLogger as any).log = (level: LogLevel, message: string, ctx?: Record<string, unknown>, err?: Error) => {
      originalLog(level, message, { ...bindings, ...ctx }, err);
    };
    return childLogger;
  }
}

export function createLogger(service: string, minLevel?: LogLevel): Logger {
  return new Logger(service, minLevel);
}
