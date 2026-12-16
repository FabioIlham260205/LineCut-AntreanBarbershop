import assert from "node:assert/strict";
import test from "node:test";

import {
  bookingDtoSchema,
  guestBookingInputSchema,
  queueTrackDtoSchema,
  type QueueStatus,
} from "@linecut/shared";

import { toBookingDto, toQueueTrackDto } from "../lib/serializers";

const START_AT = new Date("2026-12-05T10:00:00+07:00");
const NOW = new Date("2026-12-04T04:00:00.000Z");

const bookingRow = {
  bookingCode: "LC-2026-001",
  status: "CHECK_IN" as const,
  serviceName: "Potong Rambut",
  startAt: START_AT,
  createdAt: NOW,
  updatedAt: NOW,
  customer: { name: "Budi", phone: "081234567890" },
  barber: { name: "Andi" },
  queue: {
    trackingCode: "TRK-ABCDEF123456",
    queueCode: "A-001",
    queueNumber: 1,
    status: "MENUNGGU" as const,
    queueDate: "2026-12-05",
    updatedAt: NOW,
  },
};

test("booking DTO matches the shared contract", () => {
  const dto = toBookingDto(bookingRow, {
    position: 1,
    total: 3,
    estimatedWaitMinutes: 0,
  });

  const parsed = bookingDtoSchema.parse(dto);

  assert.equal(parsed.code, "LC-2026-001");
  assert.equal(parsed.status, "MENUNGGU");
  assert.equal(parsed.bookingStatus, "CHECK_IN");
  assert.equal(parsed.queueCode, "A-001");
  assert.equal(parsed.visitDate, "2026-12-05");
  assert.equal(parsed.timeSlot, "10:00");
  assert.equal(parsed.trackingCode, "TRK-ABCDEF123456");
});

test("queue tracking DTO matches the shared contract and hides trackingCode", () => {
  const dto = toQueueTrackDto(
    {
      queueCode: "A-001",
      queueNumber: 1,
      status: "MENUNGGU" as QueueStatus,
      queueDate: "2026-12-05",
      source: "BOOKING",
      serviceName: "Potong Rambut",
      calledAt: null,
      updatedAt: NOW,
      barber: { name: "Andi", chairNumber: 1 },
      booking: { bookingCode: "LC-2026-001" },
    },
    { position: 1, total: 3, estimatedWaitMinutes: 0 },
    false,
  );

  const parsed = queueTrackDtoSchema.parse(dto);

  assert.equal(parsed.bookingCode, "LC-2026-001");
  assert.equal(parsed.queueCode, "A-001");
  assert.equal(parsed.canManage, false);
  assert.equal("trackingCode" in parsed, false);
});

test("guest booking input only requires name, phone, date, and time", () => {
  const parsed = guestBookingInputSchema.parse({
    customerName: "Budi",
    phone: "081234567890",
    visitDate: "2026-12-05",
    timeSlot: "10:00",
  });

  assert.equal(parsed.customerName, "Budi");
  assert.equal(parsed.serviceId, undefined);
  assert.equal(parsed.barberId, undefined);
});
