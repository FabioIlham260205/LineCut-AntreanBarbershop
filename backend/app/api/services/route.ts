import { handle, ok } from "@/lib/http";
import { listServices } from "@/services/catalog.service";

export async function GET() {
  return handle(async () => ok(await listServices()));
}
