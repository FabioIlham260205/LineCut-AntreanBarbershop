import { delay, http, HttpResponse } from "msw";
import { getMockQueue, getMockQueueSummary } from "@/mocks/data";

const MOCK_DELAY = 250;

function ok(data: unknown) {
  return HttpResponse.json({ data });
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

  http.get("/api/queues/track/:code", async ({ params }) => {
    await delay(MOCK_DELAY);

    const queue = getMockQueue(String(params.code));
    if (!queue) {
      return fail(404, "NOT_FOUND", "Kode booking tidak ditemukan.");
    }

    return ok(queue);
  }),
];
