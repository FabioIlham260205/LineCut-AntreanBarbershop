import { beforeEach, describe, expect, it } from "vitest";
import {
  applyMockAdminQueueAction,
  getMockAdminQueueDetail,
  listMockAdminQueues,
  resetMockAdminQueues,
} from "@/mocks/admin-queue-data";
import { todayInJakarta } from "@/lib/date";

beforeEach(() => {
  resetMockAdminQueues();
});

function findRow(code: string) {
  const row = listMockAdminQueues({}).find((item) => item.queue.queueCode === code);
  if (!row) throw new Error(`Antrean ${code} tidak ditemukan pada mock.`);
  return row;
}

describe("mock admin queue mengikuti kontrak API", () => {
  it("mengembalikan antrean hari ini beserta data pelanggan dan barber", () => {
    const rows = listMockAdminQueues({ date: todayInJakarta() });

    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.queue.queueDate === todayInJakarta())).toBe(true);

    const row = findRow("A-009");
    expect(row.customerName).toBe("Dimas Saputra");
    expect(row.customerPhone).toBe("6281298765432");
    expect(row.barberName).toBe("Reza Mahendra");
    expect(row.chairNumber).toBe(2);
    expect(row.serviceNameDb).toBe("Potong + Cukur Jenggot");
  });

  it("memfilter antrean berdasarkan status, barber, dan kata kunci", () => {
    const waiting = listMockAdminQueues({ status: "MENUNGGU" });
    expect(waiting.length).toBeGreaterThan(0);
    expect(waiting.every((row) => row.queue.status === "MENUNGGU")).toBe(true);

    const byBarber = listMockAdminQueues({ barberId: findRow("A-011").queue.barberId ?? "" });
    expect(byBarber.map((row) => row.queue.queueCode)).toContain("A-011");

    const bySearch = listMockAdminQueues({ search: "siti" });
    expect(bySearch.map((row) => row.queue.queueCode)).toEqual(["A-012"]);
  });

  it("detail memuat relasi dan riwayat event terbaru", () => {
    const row = findRow("A-008");
    const detail = getMockAdminQueueDetail(row.queue.id);

    expect(detail).not.toBeNull();
    expect(detail?.customer.name).toBe("Raka Pratama");
    expect(detail?.service.name).toBe("Potong Rambut Signature");
    expect(detail?.booking?.bookingCode).toBe("LC-2026-008");
    expect(detail?.events.length).toBeGreaterThan(0);
    expect(detail?.events[0].createdAt >= detail!.events[detail!.events.length - 1].createdAt).toBe(true);
  });

  it("menolak panggilan tanpa barber", () => {
    const row = findRow("A-010");
    const result = applyMockAdminQueueAction(row.queue.id, "call");

    expect(result).toEqual({ error: "BARBER_REQUIRED" });
    expect(getMockAdminQueueDetail(row.queue.id)?.status).toBe("MENUNGGU");
  });

  it("menolak barber yang masih melayani antrean lain", () => {
    const row = findRow("A-012");
    const busyBarberId = findRow("A-008").queue.barberId ?? "";
    const result = applyMockAdminQueueAction(row.queue.id, "call", {
      barberId: busyBarberId,
    });

    expect(result).toEqual({ error: "BARBER_BUSY" });
  });

  it("menjalankan alur panggil, mulai, lalu selesai", () => {
    const row = findRow("A-011");

    expect("error" in applyMockAdminQueueAction(row.queue.id, "call")).toBe(false);

    let detail = getMockAdminQueueDetail(row.queue.id);
    expect(detail?.status).toBe("DIPANGGIL");
    expect(detail?.calledAt).not.toBeNull();

    expect("error" in applyMockAdminQueueAction(row.queue.id, "start")).toBe(false);
    detail = getMockAdminQueueDetail(row.queue.id);
    expect(detail?.status).toBe("DILAYANI");
    expect(detail?.startedAt).not.toBeNull();

    expect("error" in applyMockAdminQueueAction(row.queue.id, "finish")).toBe(false);
    detail = getMockAdminQueueDetail(row.queue.id);
    expect(detail?.status).toBe("SELESAI");
    expect(detail?.finishedAt).not.toBeNull();
    expect(detail?.events[0].action).toBe("FINISH");
  });

  it("menolak transisi status yang tidak valid", () => {
    const row = findRow("A-010");
    const result = applyMockAdminQueueAction(row.queue.id, "finish");

    expect(result).toEqual({ error: "INVALID_TRANSITION" });
  });

  it("menyimpan alasan pembatalan", () => {
    const row = findRow("A-012");
    const result = applyMockAdminQueueAction(row.queue.id, "cancel", {
      reason: "Pelanggan meninggalkan lokasi.",
    });

    expect("error" in result).toBe(false);
    const detail = getMockAdminQueueDetail(row.queue.id);
    expect(detail?.status).toBe("DIBATALKAN");
    expect(detail?.notes).toBe("Pelanggan meninggalkan lokasi.");
    expect(detail?.events[0].action).toBe("CANCEL");
  });
});
