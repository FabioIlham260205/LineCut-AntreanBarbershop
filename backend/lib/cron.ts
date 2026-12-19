import { ApiError } from "./errors";

export function verifyCronSecret(request: Request): void {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    if (process.env.NODE_ENV === "production") {
      throw new ApiError(500, "CONFIG_ERROR", "CRON_SECRET belum dikonfigurasi.");
    }
    return;
  }

  const authorization = request.headers.get("authorization");
  const bearer = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : null;
  const query = new URL(request.url).searchParams.get("secret");

  if (bearer !== expected && query !== expected) {
    throw ApiError.unauthorized("Cron secret tidak valid.");
  }
}
