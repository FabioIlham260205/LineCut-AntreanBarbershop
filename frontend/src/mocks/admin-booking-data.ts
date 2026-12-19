import type { Booking } from "@/types/booking";
import type { AdminCustomerDetail, AdminCustomerRow } from "@/types/admin";

const now = new Date().toISOString();
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

export const mockAdminBookings: Booking[] = [
  {
    code: "LC-2026-001",
    trackingCode: "TRK-DEMO-001",
    status: "MENUNGGU",
    bookingStatus: "TERKONFIRMASI",
    queueCode: "A-001",
    queueNumber: 1,
    position: 0,
    total: 3,
    estimatedWaitMinutes: 0,
    customerName: "Rizky Pratama",
    phone: "081234567890",
    visitDate: today,
    timeSlot: "14:00",
    serviceName: "Potong Rambut",
    barberName: "Andi",
    createdAt: now,
    updatedAt: now,
  },
  {
    code: "LC-2026-002",
    trackingCode: "TRK-DEMO-002",
    status: "MENUNGGU",
    bookingStatus: "MENUNGGU_KONFIRMASI",
    queueCode: "A-002",
    queueNumber: 2,
    position: 1,
    total: 3,
    estimatedWaitMinutes: 20,
    customerName: "Dimas Saputra",
    phone: "081298765432",
    visitDate: today,
    timeSlot: "14:30",
    serviceName: "Potong Rambut",
    barberName: "Budi",
    createdAt: now,
    updatedAt: now,
  },
  {
    code: "LC-2026-003",
    trackingCode: "TRK-DEMO-003",
    status: "SELESAI",
    bookingStatus: "SELESAI",
    queueCode: "A-003",
    queueNumber: 3,
    position: 0,
    total: 3,
    estimatedWaitMinutes: 0,
    customerName: "Siti Aisyah",
    phone: "081355551111",
    visitDate: today,
    timeSlot: "13:30",
    serviceName: "Potong + Cuci",
    barberName: "Andi",
    createdAt: now,
    updatedAt: now,
  },
];

export const mockAdminCustomers: AdminCustomerDetail[] = [
  {
    id: "c0000000-0000-4000-8000-000000000001",
    name: "Rizky Pratama",
    phone: "081234567890",
    email: "rizky.pratama@email.com",
    isRegistered: true,
    totalBookings: 5,
    lastVisitAt: now,
    createdAt: "2026-10-01T04:00:00.000Z",
    hairNotes: "Suka fade tipis",
    recentBookings: [
      { code: "LC-2026-001", queueCode: "A-001", status: "MENUNGGU", bookingStatus: "TERKONFIRMASI", visitDate: today, timeSlot: "14:00", serviceName: "Potong Rambut", barberName: "Andi", createdAt: now },
    ],
  },
  {
    id: "c0000000-0000-4000-8000-000000000002",
    name: "Dimas Saputra",
    phone: "081298765432",
    email: null,
    isRegistered: false,
    totalBookings: 1,
    lastVisitAt: now,
    createdAt: now,
    hairNotes: null,
    recentBookings: [
      { code: "LC-2026-002", queueCode: "A-002", status: "MENUNGGU", bookingStatus: "MENUNGGU_KONFIRMASI", visitDate: today, timeSlot: "14:30", serviceName: "Potong Rambut", barberName: "Budi", createdAt: now },
    ],
  },
];

export function toCustomerRow(c: AdminCustomerDetail): AdminCustomerRow {
  const { recentBookings, hairNotes, ...row } = c;
  void recentBookings; void hairNotes;
  return row;
}
