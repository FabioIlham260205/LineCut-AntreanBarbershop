import { z } from "zod";

import { handle, ok } from "@/lib/http";
import { todayJakarta } from "@/lib/time";
import { dateOnlySchema, uuidSchema } from "@/lib/validation";
import { listSlots } from "@/services/catalog.service";

const querySchema = z.object({
  date: dateOnlySchema.optional(),
  barberId: uuidSchema,
  serviceId: uuidSchema,
});

export async function GET(request: Request) {
  return handle(async () => {
    const url = new URL(request.url);
    const input = querySchema.parse({
      date: url.searchParams.get("date") ?? undefined,
      barberId: url.searchParams.get("barberId") ?? undefined,
      serviceId: url.searchParams.get("serviceId") ?? undefined,
    });

    return ok(
      await listSlots({
        date: input.date ?? todayJakarta(),
        barberId: input.barberId,
        serviceId: input.serviceId,
      }),
    );
  });
}
