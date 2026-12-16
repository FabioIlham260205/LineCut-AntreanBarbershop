import { delay, http, HttpResponse } from "msw";
import { currentMockCustomer } from "@/mocks/admin-data";
import { addMockWalkIn, getMockQueue, getMockQueueSummary } from "@/mocks/data";

const MOCK_DELAY = 250;

function ok(data: unknown, status = 200) {
  return HttpResponse.json({ data }, { status });
}

function fail(status: number, code: string, message: string) {
  return HttpResponse.json(
    { error: { code, message, details: null } },
    { status },
  );
}

export const queueHandlers = [
  http.get("/api/queues/live", async () => {
    await delay(MOCK_DELAY);
    return ok(getMockQueueSummary());
  }),

  http.post("/api/queues/walk-in", async ({ request }) => {
    await delay(MOCK_DELAY);

    const body = (await request.json().catch(() => ({}))) as {
      name?: string;
      phone?: string;
      serviceId?: string;
      barberId?: string | null;
      notes?: string;
    };

    if (typeof body.serviceId !== "string" || !body.serviceId) {
      return fail(400, "VALIDATION_ERROR", "Layanan wajib dipilih.");
    }

    const customer = currentMockCustomer();
    const name = customer?.name ?? body.name?.trim();
    const phone = customer?.phone ?? body.phone?.trim();

    if (!name || !phone) {
      return fail(
        400,
        "VALIDATION_ERROR",
        "Nama dan nomor telepon wajib diisi untuk walk-in tanpa akun.",
      );
    }

    return ok(
      addMockWalkIn({
        name,
        phone,
        serviceId: body.serviceId,
        barberId: body.barberId,
        notes: body.notes,
      }),
      201,
    );
  }),

  http.get("/api/queues/track/:code", async ({ params }) => {
    await delay(MOCK_DELAY);

    const queue = getMockQueue(String(params.code));
    if (!queue) {
      return fail(404, "NOT_FOUND", "Kode booking tidak ditemukan.");
    }

    return ok(queue);
  }),
];
