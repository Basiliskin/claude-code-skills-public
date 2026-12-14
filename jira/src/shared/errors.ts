/** Error categories map 1:1 to process exit codes. Shared by both contexts and the CLI. */
export const ExitCode = {
  OK: 0,
  USAGE: 1,
  CONFIG: 2,
  AUTH: 3,
  NOT_FOUND: 4,
  REJECTED: 5,
  REFUSED: 6,
  NETWORK: 7,
} as const;

export type ErrorCode = keyof typeof ExitCode;

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly hint?: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }

  get exitCode(): number {
    return ExitCode[this.code];
  }
}

export const usageError = (message: string, hint?: string): AppError => new AppError('USAGE', message, hint);
export const configError = (message: string, hint?: string): AppError => new AppError('CONFIG', message, hint);
export const authError = (message: string, hint?: string): AppError => new AppError('AUTH', message, hint);
export const notFoundError = (message: string, hint?: string): AppError => new AppError('NOT_FOUND', message, hint);
export const rejectedError = (message: string, details?: unknown, hint?: string): AppError =>
  new AppError('REJECTED', message, hint, details);
export const refusedError = (message: string, hint?: string): AppError => new AppError('REFUSED', message, hint);
export const networkError = (message: string, hint?: string): AppError => new AppError('NETWORK', message, hint);
