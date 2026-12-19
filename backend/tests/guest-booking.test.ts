import assert from "node:assert/strict";
import test from "node:test";

import { jakartaDateTime } from "../lib/time";
import { guestBookingCreateSchema } from "../lib/validation";

const input = {
  customerName: "Budi",
  phone: "+6281234567890",
  visitDate: "2026-12-20",
  timeSlot: "10:00",
};

test("input guest menormalkan HP 62/+62 dan menolak HP invalid", () => {
  assert.equal(guestBookingCreateSchema.parse(input).phone, "081234567890");
  assert.equal(
    guestBookingCreateSchema.parse({ ...input, phone: "6281234567890" }).phone,
    "081234567890",
  );
  assert.throws(() => guestBookingCreateSchema.parse({ ...input, phone: "123" }));
});

test("jadwal guest memakai offset Asia/Jakarta", () => {
  assert.equal(
    jakartaDateTime(input.visitDate, input.timeSlot).toISOString(),
    "2026-12-20T03:00:00.000Z",
  );
});
