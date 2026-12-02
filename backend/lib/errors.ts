export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message: string, details?: unknown) {
    return new ApiError(400, "VALIDATION_ERROR", message, details);
  }

  static unauthorized(message = "Silakan masuk terlebih dahulu.") {
    return new ApiError(401, "UNAUTHORIZED", message);
  }

  static forbidden(message = "Anda tidak memiliki akses ke resource ini.") {
    return new ApiError(403, "FORBIDDEN", message);
  }

  static notFound(message = "Data tidak ditemukan.") {
    return new ApiError(404, "NOT_FOUND", message);
  }

  static conflict(code: string, message: string, details?: unknown) {
    return new ApiError(409, code, message, details);
  }

  static tooManyRequests(message = "Terlalu banyak permintaan. Coba lagi nanti.") {
    return new ApiError(429, "RATE_LIMITED", message);
  }
}

export type PostgresError = Error & { code?: string; detail?: string; constraint?: string };

export function isPostgresError(error: unknown): error is PostgresError {
  return typeof error === "object" && error !== null && "code" in error;
}
