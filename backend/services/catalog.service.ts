import { and, eq, gte, inArray, lt } from "drizzle-orm";

import { db } from "@/db";
import { barbers, bookings, services } from "@/db/schema";
import { ApiError } from "@/lib/errors";
import { getSettings } from "@/lib/settings";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/status";
import {
  addMinutes,
  formatJakartaTime,
  jakartaDateTime,
  jakartaDayOfWeek,
  jakartaDayRange,
  minutesToTime,
  parseTimeToMinutes,
  todayJakarta,
} from "@/lib/time";

export async function getBarbershopPublic() {
  const settings = await getSettings();
  return {
    barbershop: settings.barbershop,
    operatingHours: settings.operating_hours,
    timezone: "Asia/Jakarta",
  };
}

export async function listServices() {
  return db
    .select()
    .from(services)
    .where(eq(services.isActive, true))
    .orderBy(services.sortOrder, services.name);
}

export async function listBarbers() {
  return db
    .select()
    .from(barbers)
    .where(eq(barbers.isActive, true))
    .orderBy(barbers.chairNumber, barbers.name);
}

function scheduleForDay(
  schedule: { day: number; start: string; end: string }[],
  day: number,
): { day: number; start: string; end: string } | undefined {
  return schedule.find((entry) => entry.day === day);
}

export async function listSlots(input: {
  date: string;
  barberId: string;
  serviceId: string;
}) {
  const { date, barberId, serviceId } = input;

  if (date < todayJakarta()) return [];

  const [service] = await db
    .select()
    .from(services)
    .where(and(eq(services.id, serviceId), eq(services.isActive, true)))
    .limit(1);

  if (!service) throw ApiError.notFound("Layanan tidak ditemukan atau tidak aktif.");

  const [barber] = await db
    .select()
    .from(barbers)
    .where(and(eq(barbers.id, barberId), eq(barbers.isActive, true)))
    .limit(1);

  if (!barber) throw ApiError.notFound("Barber tidak ditemukan atau tidak aktif.");

  if (barber.leaveStart && barber.leaveEnd) {
    if (date >= barber.leaveStart && date <= barber.leaveEnd) return [];
  }

  const day = jakartaDayOfWeek(date);
  const schedule = scheduleForDay(barber.schedule, day);
  if (!schedule) return [];

  const settings = await getSettings();
  const operating =
    day === 0 || day === 6
      ? settings.operating_hours.satSun
      : settings.operating_hours.monFri;

  const open = Math.max(
    parseTimeToMinutes(operating.open),
    parseTimeToMinutes(schedule.start),
  );
  const close = Math.min(
    parseTimeToMinutes(operating.close),
    parseTimeToMinutes(schedule.end),
  );

  if (close <= open) return [];

  const duration = service.durationMinutes;
  const gap = settings.queue_rules.slotGapMinutes;
  const interval = settings.queue_rules.slotIntervalMinutes;
  const { start: dayStart, end: dayEnd } = jakartaDayRange(date);

  const existing = await db
    .select({ startAt: bookings.startAt, endAt: bookings.endAt })
    .from(bookings)
    .where(
      and(
        eq(bookings.barberId, barberId),
        gte(bookings.startAt, dayStart),
        lt(bookings.startAt, dayEnd),
        inArray(bookings.status, [...ACTIVE_BOOKING_STATUSES]),
      ),
    );

  const blocked = existing.map((row) => ({
    start: addMinutes(row.startAt, -gap),
    end: addMinutes(row.endAt, gap),
  }));

  const slots: Array<{ startAt: string; endAt: string; label: string }> = [];
  const now = Date.now();

  for (let cursor = open; cursor + duration <= close; cursor += interval) {
    const startAt = jakartaDateTime(date, minutesToTime(cursor));
    const endAt = addMinutes(startAt, duration);

    if (startAt.getTime() <= now) continue;

    const overlaps = blocked.some(
      (range) => startAt < range.end && endAt > range.start,
    );
    if (overlaps) continue;

    slots.push({
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      label: `${formatJakartaTime(startAt)} WIB`,
    });
  }

  return slots;
}
