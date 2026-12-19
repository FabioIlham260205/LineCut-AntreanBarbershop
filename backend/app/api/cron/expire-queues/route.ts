import { verifyCronSecret } from "@/lib/cron";
import { handle, ok } from "@/lib/http";
import { expireQueues } from "@/services/queue.service";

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
