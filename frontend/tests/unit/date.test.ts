import { describe, expect, it } from "vitest";
import {
  formatDateId,
  formatWait,
  getTimeSlotsForDate,
  todayInJakarta,
} from "@/lib/date";

describe("todayInJakarta", () => {
  it("memakai zona waktu Asia/Jakarta", () => {
    expect(todayInJakarta(new Date("2026-12-02T17:00:00.000Z"))).toBe("2026-12-03");
  });
});

describe("formatWait", () => {
  it("menampilkan teks untuk antrean yang sedang berjalan", () => {
    expect(formatWait(0)).toBe("Sekarang");
  });

  it("menampilkan menit di bawah satu jam", () => {
    expect(formatWait(20)).toBe("± 20 menit");
  });

  it("menampilkan jam dan menit di atas satu jam", () => {
    expect(formatWait(75)).toBe("± 1 jam 15 menit");
  });
});

describe("getTimeSlotsForDate", () => {
  it("menghasilkan slot 30 menit dari jam buka sampai sebelum tutup", () => {
    const slots = getTimeSlotsForDate("2026-12-03", new Date("2026-12-03T00:00:00.000Z"));
    expect(slots[0]).toBe("09:00");
    expect(slots).toContain("12:30");
    expect(slots.at(-1)).toBe("19:30");
  });

  it("menyaring slot yang sudah lewat untuk hari ini", () => {
    const now = new Date("2026-12-03T07:00:00.000Z");
    const slots = getTimeSlotsForDate(todayInJakarta(now), now);
    expect(slots).not.toContain("09:00");
    expect(slots[0]).toBe("15:00");
  });
});

describe("formatDateId", () => {
  it("memformat tanggal ISO menjadi teks Indonesia", () => {
    expect(formatDateId("2026-12-03")).toContain("Desember");
    expect(formatDateId("2026-12-03")).toContain("2026");
  });
});
