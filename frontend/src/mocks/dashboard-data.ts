import { mockAdminBookings } from "@/mocks/admin-booking-data";
import { listMockAdminQueues } from "@/mocks/admin-queue-data";
import { mockBarbers } from "@/mocks/admin-data";
import { mockAuditLogs } from "@/mocks/audit-data";
import type {
  AdminDashboard,
  AdminDashboardHourly,
} from "@/types/admin-dashboard";

const HOURS = Array.from({ length: 12 }, (_, index) => 10 + index);

function todayJakarta(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function jakartaHour(isoTimestamp: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(isoTimestamp));

  return Number(parts.find((part) => part.type === "hour")?.value ?? "0");
}

function emptyHourly(): AdminDashboardHourly[] {
  return HOURS.map((hour) => ({
    hour: `${String(hour).padStart(2, "0")}:00`,
    bookings: 0,
    walkIns: 0,
  }));
}

export function getMockAdminDashboard(date = todayJakarta()): AdminDashboard {
  const queues = listMockAdminQueues({ date });
  const hourly = emptyHourly();

  for (const entry of queues) {
    const bucket = hourly.find(
      (item) => Number(item.hour.slice(0, 2)) === jakartaHour(entry.queue.createdAt),
    );
    if (!bucket) continue;
    if (entry.queue.source === "WALK_IN") bucket.walkIns += 1;
    else bucket.bookings += 1;
  }

  const serving = queues.filter((entry) => entry.queue.status === "DILAYANI");
  const barberStatus = mockBarbers
    .filter((barber) => barber.isActive)
    .sort((left, right) => (left.chairNumber ?? 99) - (right.chairNumber ?? 99))
    .map((barber) => {
      const active = serving.find((entry) => entry.queue.barberId === barber.id);
      return {
        id: barber.id,
        name: barber.name,
        chairNumber: barber.chairNumber,
        specialty: barber.specialty,
        status: active ? ("DILAYANI" as const) : ("TERSEDIA" as const),
        currentQueueCode: active?.queue.queueCode ?? null,
        currentService: active?.queue.serviceName ?? null,
        startedAt: active?.queue.startedAt ?? null,
      };
    });

  const nextQueues = queues
    .filter((entry) => ["MENUNGGU", "DIPANGGIL"].includes(entry.queue.status))
    .sort((left, right) => left.queue.queueNumber - right.queue.queueNumber)
    .slice(0, 5)
    .map((entry) => ({
      queue: entry.queue,
      customerName: entry.customerName,
      barberName: entry.barberName,
    }));

  return {
    date,
    totals: {
      bookings: mockAdminBookings.filter((booking) => booking.visitDate === date)
        .length,
      queues: queues.length,
      walkIns: queues.filter((entry) => entry.queue.source === "WALK_IN").length,
      bookingQueues: queues.filter((entry) => entry.queue.source === "BOOKING")
        .length,
      waiting: queues.filter((entry) => entry.queue.status === "MENUNGGU").length,
      inService: serving.length,
      completed: queues.filter((entry) => entry.queue.status === "SELESAI")
        .length,
      noShow: queues.filter((entry) => entry.queue.status === "NO_SHOW").length,
    },
    hourly,
    barberStatus,
    nextQueues,
    activity: mockAuditLogs.slice(0, 8),
  };
}
