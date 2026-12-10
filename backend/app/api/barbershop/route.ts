import { handle, ok } from "@/lib/http";
import { getBarbershopPublic } from "@/services/catalog.service";

export async function GET() {
  return handle(async () => ok(await getBarbershopPublic()));
}
