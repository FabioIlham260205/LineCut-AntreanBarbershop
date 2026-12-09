import "./load-env";

import { and, eq, sql } from "drizzle-orm";

import { db } from "./index";
import {
  auditLogs,
  barbers,
  bookings,
  counters,
  customers,
  notifications,
  profiles,
  queues,
  services,
  systemSettings,
} from "./schema";
import { hashPassword } from "../lib/auth";
import { randomTrackingCode } from "../lib/counters";
import {
  addDays,
  addMinutes,
  jakartaDateTime,
  todayJakarta,
} from "../lib/time";

const superAdminEmail = process.env.SEED_SUPERADMIN_EMAIL ?? "owner@linecut.id";
const superAdminPassword =
  process.env.SEED_SUPERADMIN_PASSWORD ?? "SuperAdmin123!";
const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "andi.admin@linecut.id";
const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "Admin123!";
const customerPassword =
  process.env.SEED_CUSTOMER_PASSWORD ?? "Customer123!";

async function ensureProfile(input: {
  fullName: string;
  email: string;
  password: string | null;
  role: "SUPER_ADMIN" | "ADMIN" | "STAFF";
  shift?: string | null;
  isActive?: boolean;
  createdBy?: string | null;
}) {
  const [existing] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.email, input.email))
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(profiles)
    .values({
      fullName: input.fullName,
      email: input.email,
      passwordHash: input.password ? await hashPassword(input.password) : null,
      role: input.role,
      shift: input.shift ?? null,
      isActive: input.isActive ?? true,
      createdBy: input.createdBy ?? null,
    })
    .returning();

  return created;
}

async function ensureCustomer(input: {
  name: string;
  phone: string;
  email?: string | null;
  password?: string | null;
  registered?: boolean;
  hairNotes?: string | null;
}) {
  const [existing] = await db
    .select()
    .from(customers)
    .where(eq(customers.phone, input.phone))
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(customers)
    .values({
      name: input.name,
      phone: input.phone,
      email: input.email ?? null,
      passwordHash: input.password ? await hashPassword(input.password) : null,
      isRegistered: input.registered ?? Boolean(input.password),
      hairNotes: input.hairNotes ?? null,
    })
    .returning();

  return created;
}

async function ensureBarber(input: {
  name: string;
  specialty: string;
  chairNumber: number | null;
  rating: number;
  schedule: Array<{ day: number; start: string; end: string }>;
  isActive?: boolean;
  leaveStart?: string | null;
  leaveEnd?: string | null;
}) {
  const [existing] = await db
    .select()
    .from(barbers)
    .where(eq(barbers.name, input.name))
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(barbers)
    .values({
      name: input.name,
      specialty: input.specialty,
      chairNumber: input.chairNumber,
      rating: input.rating,
      schedule: input.schedule,
      isActive: input.isActive ?? true,
      leaveStart: input.leaveStart ?? null,
      leaveEnd: input.leaveEnd ?? null,
    })
    .returning();

  return created;
}

async function ensureService(input: {
  name: string;
  description: string;
  durationMinutes: number;
  price: number;
  sortOrder: number;
}) {
  const [existing] = await db
    .select()
    .from(services)
    .where(eq(services.name, input.name))
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(services)
    .values(input)
    .returning();

  return created;
}

async function ensureBooking(input: {
  bookingCode: string;
  customerId: string;
  barberId: string;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  price: number;
  startAt: Date;
  status:
    | "MENUNGGU_KONFIRMASI"
    | "TERKONFIRMASI"
    | "CHECK_IN"
    | "SELESAI"
    | "DIBATALKAN"
    | "NO_SHOW";
  notes?: string | null;
}) {
  const [existing] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.bookingCode, input.bookingCode))
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(bookings)
    .values({
      ...input,
      endAt: addMinutes(input.startAt, input.durationMinutes),
      notes: input.notes ?? null,
      confirmedAt:
        input.status === "TERKONFIRMASI" || input.status === "CHECK_IN"
          ? new Date()
          : null,
    })
    .returning();

  return created;
}

async function ensureQueue(input: {
  queueNumber: number;
  customerId: string;
  barberId: string | null;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  price: number;
  source: "BOOKING" | "WALK_IN";
  bookingId?: string | null;
  status: "MENUNGGU" | "DIPANGGIL" | "DILAYANI" | "SELESAI" | "DIBATALKAN" | "NO_SHOW";
  checkedInAt?: Date | null;
  calledAt?: Date | null;
  startedAt?: Date | null;
  finishedAt?: Date | null;
  callCount?: number;
  notes?: string | null;
  handledBy?: string | null;
}) {
  const queueDate = todayJakarta();
  const queueCode = `A-${String(input.queueNumber).padStart(3, "0")}`;

  const [existing] = await db
    .select()
    .from(queues)
    .where(and(eq(queues.queueDate, queueDate), eq(queues.queueCode, queueCode)))
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(queues)
    .values({
      queueDate,
      queueNumber: input.queueNumber,
      queueCode,
      trackingCode: randomTrackingCode(),
      source: input.source,
      bookingId: input.bookingId ?? null,
      customerId: input.customerId,
      barberId: input.barberId,
      serviceId: input.serviceId,
      serviceName: input.serviceName,
      durationMinutes: input.durationMinutes,
      price: input.price,
      status: input.status,
      checkedInAt: input.checkedInAt ?? new Date(),
      calledAt: input.calledAt ?? null,
      startedAt: input.startedAt ?? null,
      finishedAt: input.finishedAt ?? null,
      callCount: input.callCount ?? 0,
      notes: input.notes ?? null,
      handledBy: input.handledBy ?? null,
    })
    .returning();

  return created;
}

async function ensureCounter(scope: "QUEUE_DAILY" | "BOOKING_YEARLY", period: string, value: number) {
  await db
    .insert(counters)
    .values({ scope, period, lastNumber: value })
    .onConflictDoUpdate({
      target: [counters.scope, counters.period],
      set: { lastNumber: sql`greatest(${counters.lastNumber}, ${value})` },
    });
}

async function seed() {
  const today = todayJakarta();
  const tomorrow = addDays(today, 1);
  const year = Number(today.slice(0, 4));

  const superAdmin = await ensureProfile({
    fullName: "Hendrawan Wijaya",
    email: superAdminEmail,
    password: superAdminPassword,
    role: "SUPER_ADMIN",
    shift: "Owner",
  });

  const admin = await ensureProfile({
    fullName: "Andi Pratama",
    email: adminEmail,
    password: adminPassword,
    role: "ADMIN",
    shift: "Pagi (10:00–17:00)",
    createdBy: superAdmin.id,
  });

  await ensureProfile({
    fullName: "Nadia Kusuma",
    email: "nadia.admin@linecut.id",
    password: adminPassword,
    role: "ADMIN",
    shift: "Sore (14:00–21:00)",
    createdBy: superAdmin.id,
  });

  await ensureProfile({
    fullName: "Rina Marlina",
    email: "rina.staff@linecut.id",
    password: null,
    role: "STAFF",
    shift: "Front Desk",
    createdBy: admin.id,
  });

  const dimas = await ensureBarber({
    name: "Dimas Pratama",
    specialty: "Senior Barber",
    chairNumber: 1,
    rating: 4.9,
    schedule: [3, 4, 5, 6, 0].map((day) => ({ day, start: "10:00", end: "19:00" })),
  });

  const reza = await ensureBarber({
    name: "Reza Mahendra",
    specialty: "Fade Specialist",
    chairNumber: 2,
    rating: 4.8,
    schedule: [2, 3, 4, 5, 6, 0].map((day) => ({ day, start: "11:00", end: "20:00" })),
  });

  const bagas = await ensureBarber({
    name: "Bagas Saputra",
    specialty: "Beard & Classic",
    chairNumber: 3,
    rating: 4.9,
    schedule: [1, 2, 3, 4, 5, 6].map((day) => ({ day, start: "12:00", end: "21:00" })),
  });

  await ensureBarber({
    name: "Ilham Ramadhan",
    specialty: "Junior Barber",
    chairNumber: null,
    rating: 4.7,
    schedule: [1, 2, 3, 4, 5].map((day) => ({ day, start: "12:00", end: "20:00" })),
    isActive: false,
    leaveStart: today,
    leaveEnd: addDays(today, 3),
  });

  const signature = await ensureService({
    name: "Signature Haircut + Wash",
    description:
      "Konsultasi gaya, potong rambut presisi, keramas, dan hair tonic + styling.",
    durationMinutes: 45,
    price: 75000,
    sortOrder: 1,
  });

  const beard = await ensureService({
    name: "Haircut + Beard Trim",
    description:
      "Potong rambut lengkap, rapikan jenggot & kumis, serta hot towel.",
    durationMinutes: 60,
    price: 110000,
    sortOrder: 2,
  });

  const fade = await ensureService({
    name: "Skin Fade & Styling",
    description:
      "Gradasi fade halus dengan foil shaver dan finishing matte clay.",
    durationMinutes: 45,
    price: 85000,
    sortOrder: 3,
  });

  const kids = await ensureService({
    name: "Kids Haircut (3–12 Tahun)",
    description:
      "Potong rambut nyaman untuk anak-anak bersama barber ramah.",
    durationMinutes: 30,
    price: 55000,
    sortOrder: 4,
  });

  const rizky = await ensureCustomer({
    name: "Rizky Pratama Putra",
    phone: "081234567890",
    email: "rizky.pratama@email.com",
    password: customerPassword,
    hairNotes: "Mid taper fade, bagian atas sisakan 3 cm, belah samping kiri.",
  });

  const budi = await ensureCustomer({
    name: "Budi Santoso",
    phone: "081398214410",
    email: "budi.santoso@mail.id",
    password: customerPassword,
  });

  const dika = await ensureCustomer({
    name: "Dika Mahendra",
    phone: "085711223344",
    email: "dika.m@gmail.com",
    password: customerPassword,
  });

  const fajar = await ensureCustomer({
    name: "Fajar Nugroho",
    phone: "081234567895",
    email: null,
    registered: false,
  });

  const booking084 = await ensureBooking({
    bookingCode: `LC-${year}-084`,
    customerId: rizky.id,
    barberId: dimas.id,
    serviceId: signature.id,
    serviceName: signature.name,
    durationMinutes: signature.durationMinutes,
    price: signature.price,
    startAt: jakartaDateTime(today, "14:30"),
    status: "CHECK_IN",
    notes: rizky.hairNotes,
  });

  const booking085 = await ensureBooking({
    bookingCode: `LC-${year}-085`,
    customerId: budi.id,
    barberId: reza.id,
    serviceId: beard.id,
    serviceName: beard.name,
    durationMinutes: beard.durationMinutes,
    price: beard.price,
    startAt: jakartaDateTime(today, "16:00"),
    status: "CHECK_IN",
  });

  const booking086 = await ensureBooking({
    bookingCode: `LC-${year}-086`,
    customerId: rizky.id,
    barberId: bagas.id,
    serviceId: fade.id,
    serviceName: fade.name,
    durationMinutes: fade.durationMinutes,
    price: fade.price,
    startAt: jakartaDateTime(tomorrow, "15:30"),
    status: "TERKONFIRMASI",
  });

  await ensureBooking({
    bookingCode: `LC-${year}-087`,
    customerId: fajar.id,
    barberId: bagas.id,
    serviceId: kids.id,
    serviceName: kids.name,
    durationMinutes: kids.durationMinutes,
    price: kids.price,
    startAt: jakartaDateTime(tomorrow, "11:00"),
    status: "MENUNGGU_KONFIRMASI",
  });

  const queue014 = await ensureQueue({
    queueNumber: 14,
    customerId: rizky.id,
    barberId: dimas.id,
    serviceId: signature.id,
    serviceName: signature.name,
    durationMinutes: signature.durationMinutes,
    price: signature.price,
    source: "BOOKING",
    bookingId: booking084.id,
    status: "DILAYANI",
    checkedInAt: addMinutes(new Date(), -50),
    calledAt: addMinutes(new Date(), -35),
    startedAt: addMinutes(new Date(), -25),
    callCount: 1,
    notes: rizky.hairNotes,
    handledBy: admin.id,
  });

  await ensureQueue({
    queueNumber: 15,
    customerId: budi.id,
    barberId: reza.id,
    serviceId: beard.id,
    serviceName: beard.name,
    durationMinutes: beard.durationMinutes,
    price: beard.price,
    source: "BOOKING",
    bookingId: booking085.id,
    status: "DIPANGGIL",
    checkedInAt: addMinutes(new Date(), -20),
    calledAt: addMinutes(new Date(), -2),
    callCount: 1,
    handledBy: admin.id,
  });

  await ensureQueue({
    queueNumber: 16,
    customerId: fajar.id,
    barberId: bagas.id,
    serviceId: kids.id,
    serviceName: kids.name,
    durationMinutes: kids.durationMinutes,
    price: kids.price,
    source: "WALK_IN",
    status: "MENUNGGU",
    checkedInAt: addMinutes(new Date(), -12),
  });

  await ensureQueue({
    queueNumber: 17,
    customerId: dika.id,
    barberId: dimas.id,
    serviceId: fade.id,
    serviceName: fade.name,
    durationMinutes: fade.durationMinutes,
    price: fade.price,
    source: "WALK_IN",
    status: "MENUNGGU",
    checkedInAt: addMinutes(new Date(), -5),
  });

  await ensureCounter("QUEUE_DAILY", today, 17);
  await ensureCounter("BOOKING_YEARLY", String(year), 87);

  const settingsRows: Array<[string, unknown]> = [
    [
      "barbershop",
      {
        name: "LineCut Barbershop — Kemang Raya",
        address: "Jl. Kemang Raya No. 48, Bangka, Jakarta Selatan 12730",
        phone: "(021) 719-4820",
        capacityChairs: 3,
      },
    ],
    [
      "operating_hours",
      {
        monFri: { open: "10:00", close: "21:00" },
        satSun: { open: "09:00", close: "22:00" },
      },
    ],
    [
      "queue_rules",
      {
        noShowGraceMinutes: 10,
        cancellationDeadlineMinutes: 120,
        slotGapMinutes: 10,
        maxActiveBookingPerPhone: 2,
        slotIntervalMinutes: 30,
      },
    ],
    [
      "notification_settings",
      {
        tenMinutes: true,
        called: true,
        bookingConfirmed: true,
        bookingReminderH2: true,
        channels: ["IN_APP", "WEB_PUSH", "WHATSAPP"],
      },
    ],
  ];

  for (const [key, value] of settingsRows) {
    await db
      .insert(systemSettings)
      .values({ key, value: value as object })
      .onConflictDoNothing();
  }

  const notificationSeeds = [
    {
      customerId: rizky.id,
      queueId: queue014.id,
      bookingId: booking084.id,
      type: "CALLED" as const,
      title: "Giliran Anda Dipanggil!",
      message: "Silakan menuju Kursi 1 (Barber Dimas Pratama).",
      channel: "IN_APP" as const,
      status: "TERKIRIM" as const,
      sentAt: addMinutes(new Date(), -25),
      readAt: null,
    },
    {
      customerId: rizky.id,
      queueId: queue014.id,
      bookingId: booking084.id,
      type: "TEN_MINUTES" as const,
      title: "10 Menit Lagi Menuju Giliran Anda",
      message: "Antrean di depan Anda tinggal 1 orang. Mohon bersiap.",
      channel: "IN_APP" as const,
      status: "TERKIRIM" as const,
      sentAt: addMinutes(new Date(), -35),
      readAt: null,
    },
    {
      customerId: rizky.id,
      queueId: null,
      bookingId: booking086.id,
      type: "BOOKING_CONFIRMED" as const,
      title: "Booking Terkonfirmasi",
      message: "Booking Anda bersama Bagas Saputra telah dikonfirmasi.",
      channel: "IN_APP" as const,
      status: "TERKIRIM" as const,
      sentAt: addMinutes(new Date(), -60),
      readAt: null,
    },
  ];

  for (const row of notificationSeeds) {
    const [existing] = await db
      .select({ id: notifications.id })
      .from(notifications)
      .where(
        and(
          eq(notifications.customerId, row.customerId),
          eq(notifications.type, row.type),
        ),
      )
      .limit(1);

    if (!existing) {
      await db.insert(notifications).values(row);
    }
  }

  const [auditCount] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(auditLogs);

  if (Number(auditCount.total) === 0) {
    await db.insert(auditLogs).values([
      {
        actorType: "PROFILE",
        actorId: admin.id,
        actorName: admin.fullName,
        category: "QUEUE",
        action: "CALL",
        entityType: "queue",
        entityId: queue014.id,
        description: "Andi memanggil A-014 ke Kursi 1 (Dimas Pratama).",
      },
      {
        actorType: "SYSTEM",
        actorName: "Sistem",
        category: "NOTIFICATION",
        action: "SEND_TEN_MINUTES",
        entityType: "queue",
        entityId: queue014.id,
        description: "Sistem mengirim pengingat 10 menit ke A-014.",
      },
      {
        actorType: "PROFILE",
        actorId: admin.id,
        actorName: admin.fullName,
        category: "SETTINGS",
        action: "UPDATE",
        entityType: "system_setting",
        description: "Super Admin memperbarui batas check-in menjadi 10 menit.",
      },
    ]);
  }

  console.log("Seed selesai.");
  console.log(`Super Admin : ${superAdminEmail} / ${superAdminPassword}`);
  console.log(`Admin       : ${adminEmail} / ${adminPassword}`);
  console.log(`Customer    : rizky.pratama@email.com / ${customerPassword}`);
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
