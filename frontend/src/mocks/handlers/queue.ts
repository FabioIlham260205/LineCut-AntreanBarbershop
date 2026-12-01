import { delay, http, HttpResponse } from "msw";
import { getMockQueue, getMockQueueSummary } from "@/mocks/data";

const MOCK_DELAY = 250;

export const queueHandlers = [
  http.get("/api/queue/today", async () => {
    await delay(MOCK_DELAY);
    return HttpResponse.json(getMockQueueSummary());
  }),

  http.get("/api/queue/:code", async ({ params }) => {
    await delay(MOCK_DELAY);

    const queue = getMockQueue(String(params.code));
    if (!queue) {
      return HttpResponse.json(
        { code: "BOOKING_NOT_FOUND", message: "Kode booking tidak ditemukan." },
        { status: 404 },
      );
    }

    return HttpResponse.json(queue);
  }),
];
