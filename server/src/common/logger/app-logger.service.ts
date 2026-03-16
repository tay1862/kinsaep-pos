import { ConsoleLogger, Injectable, LogLevel } from '@nestjs/common';

@Injectable()
export class AppLogger extends ConsoleLogger {
  private readonly isProduction = process.env.NODE_ENV === 'production';

  protected formatMessage(
    logLevel: LogLevel,
    message: unknown,
    pidMessage: string,
    formattedLogLevel: string,
    contextMessage: string,
    timestampDiff: string,
  ): string {
    if (this.isProduction) {
      // Structured JSON for production
      const entry = {
        timestamp: new Date().toISOString(),
        level: logLevel,
        context: contextMessage.trim().replace(/[[\]]/g, '') || undefined,
        message: typeof message === 'object' ? JSON.stringify(message) : String(message),
        pid: process.pid,
      };
      return JSON.stringify(entry) + '\n';
    }

    // Default pretty format for development
    return super.formatMessage(
      logLevel,
      message,
      pidMessage,
      formattedLogLevel,
      contextMessage,
      timestampDiff,
    );
  }
}
