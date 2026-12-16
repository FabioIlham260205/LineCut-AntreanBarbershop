import { handle, ok } from "@/lib/http";
import { listBarbers } from "@/services/catalog.service";

export async function GET() {
  return handle(async () => ok(await listBarbers()));
}
