import { handle, ok } from "@/lib/http";
import { getLivePreview } from "@/services/queue.service";

export async function GET() {
  return handle(async () => ok(await getLivePreview()));
}
