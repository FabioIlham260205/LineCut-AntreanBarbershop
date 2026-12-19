import { delay, http } from "msw";
import type { CustomerSummary } from "@/types/auth";
import { MOCK_DELAY, ok } from "./shared";

const demoCustomer: CustomerSummary = {
  id: "c0000000-0000-4000-8000-000000000001",
  name: "Rizky Pratama",
  phone: "081234567890",
  email: "rizky.pratama@email.com",
  isRegistered: true,
  hairNotes: "Suka fade tipis",
  lastLoginAt: new Date().toISOString(),
  createdAt: "2026-10-01T04:00:00.000Z",
  updatedAt: new Date().toISOString(),
};

const demoHistory = [
  { kind: "BOOKING" as const, id: "LC-2026-001", code: "LC-2026-001", date: new Date().toISOString(), serviceName: "Potong Rambut", barberName: "Andi", type: "Booking", status: "TERKONFIRMASI", price: 35000 },
  { kind: "QUEUE" as const, id: "A-003", code: "A-003", date: "2026-12-01T07:00:00.000Z", serviceName: "Potong + Cuci", barberName: "Budi", type: "Walk-in", status: "SELESAI", price: 50000 },
];

let profile: CustomerSummary = { ...demoCustomer };

export const customerHandlers = [
  http.get("/api/customer/dashboard", async () => {
    await delay(MOCK_DELAY);
    return ok({
      activeQueue: { id: "q1", queueCode: "A-001", trackingCode: "TRK-DEMO-001", status: "MENUNGGU", serviceName: "Potong Rambut", position: 1, total: 3, estimatedWaitMinutes: 15 },
      activeBooking: { bookingCode: "LC-2026-001", startAt: `${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })}T14:00:00+07:00`, status: "TERKONFIRMASI", serviceName: "Potong Rambut", barber: { name: "Andi" } },
      recent: demoHistory,
      unreadNotificationCount: 1,
    });
  }),

  http.get("/api/customer/profile", async () => {
    await delay(MOCK_DELAY);
    return ok(profile);
  }),

  http.patch("/api/customer/profile", async ({ request }) => {
    await delay(MOCK_DELAY);
    const body = (await request.json().catch(() => ({}))) as { name?: string; email?: string; hairNotes?: string | null };
    profile = {
      ...profile,
      name: typeof body.name === "string" && body.name.trim() ? body.name.trim() : profile.name,
      email: typeof body.email === "string" ? (body.email.trim() || null) : profile.email,
      hairNotes: body.hairNotes !== undefined ? body.hairNotes : profile.hairNotes,
      updatedAt: new Date().toISOString(),
    };
    return ok(profile);
  }),

  http.get("/api/history", async () => {
    await delay(MOCK_DELAY);
    return ok(demoHistory);
  }),
];
