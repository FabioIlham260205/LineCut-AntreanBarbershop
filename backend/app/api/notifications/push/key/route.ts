import { handle, ok } from "@/lib/http";
import { getVapidPublicKey } from "@/lib/web-push";

export async function GET() {
  return handle(async () => ok({ publicKey: getVapidPublicKey() }));
}
