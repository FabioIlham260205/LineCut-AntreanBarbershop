import type { BarberDto, ServiceDto } from "@linecut/shared";
import { mockBarbers } from "@/mocks/admin-data";

const CREATED_AT = "2026-11-01T04:00:00.000Z";

export const mockServices: ServiceDto[] = [
  {
    id: "1b4e28ba-2fa1-4d3b-9f6a-1a2b3c4d5e01",
    name: "Potong Rambut Signature",
    description: "Potong rambut pria dengan konsultasi gaya.",
    durationMinutes: 45,
    price: 60000,
    isActive: true,
    sortOrder: 0,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  },
  {
    id: "1b4e28ba-2fa1-4d3b-9f6a-1a2b3c4d5e02",
    name: "Potong + Cukur Jenggot",
    description: "Potong rambut dan perapian jenggot.",
    durationMinutes: 60,
    price: 85000,
    isActive: true,
    sortOrder: 1,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  },
  {
    id: "1b4e28ba-2fa1-4d3b-9f6a-1a2b3c4d5e03",
    name: "Potong Rambut Anak",
    description: "Potong rambut nyaman untuk anak-anak.",
    durationMinutes: 30,
    price: 45000,
    isActive: true,
    sortOrder: 2,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  },
];

/**
 * The admin mock carries an extra `completedThisMonth` stat. Strip it so the
 * public response matches the shared `BarberDto` contract exactly.
 */
export const mockPublicBarbers: BarberDto[] = mockBarbers
  .filter((barber) => barber.isActive)
  .map((barber) => ({
    id: barber.id,
    name: barber.name,
    specialty: barber.specialty,
    photoUrl: barber.photoUrl,
    chairNumber: barber.chairNumber,
    rating: barber.rating,
    schedule: barber.schedule,
    leaveStart: barber.leaveStart,
    leaveEnd: barber.leaveEnd,
    isActive: barber.isActive,
    createdAt: barber.createdAt,
    updatedAt: barber.updatedAt,
  }));
