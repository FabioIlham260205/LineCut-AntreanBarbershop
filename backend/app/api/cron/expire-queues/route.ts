import { ApiError } from "@/lib/errors";
import { handle, ok } from "@/lib/http";
import { expireQueues } from "@/services/queue.service";

function verifyCronSecret(request: Request): void {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    if (process.env.NODE_ENV === "production") {
      throw new ApiError(
        500,
        "CONFIG_ERROR",
        "CRON_SECRET belum dikonfigurasi.",
      );
    }
    return;
  }

  const authorization = request.headers.get("authorization");
  const bearer = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : null;
  const url = new URL(request.url);
  const query = url.searchParams.get("secret");

  if (bearer !== expected && query !== expected) {
    throw ApiError.unauthorized("Cron secret tidak valid.");
  }
}

export async function GET(request: Request) {
  return handle(async () => {
    verifyCronSecret(request);
    return ok(await expireQueues());
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    verifyCronSecret(request);
    return ok(await expireQueues());
  });
}
