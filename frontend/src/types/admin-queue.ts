import type { BookingStatus, QueueSource, QueueStatus } from "@linecut/shared";

/**
 * Contract for `GET /api/admin/queues`. The backend returns each row as
 * `{ queue, customerName, customerPhone, barberName, chairNumber, serviceNameDb }`.
 */
export interface AdminQueueSummary {
  queue: AdminQueueRecord;
  customerName: string;
  customerPhone: string;
  barberName: string | null;
  chairNumber: number | null;
  serviceNameDb: string;
}

export interface AdminQueueRecord {
  id: string;
  queueDate: string;
  queueNumber: number;
  queueCode: string;
  trackingCode: string;
  source: QueueSource;
  bookingId: string | null;
  customerId: string;
  barberId: string | null;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  price: number;
  status: QueueStatus;
  checkedInAt: string | null;
  calledAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  cancelledAt: string | null;
  noShowAt: string | null;
  callCount: number;
  estimatedStartAt: string | null;
  handledBy: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminQueueCustomer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  isRegistered: boolean;
  hairNotes: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminQueueBarber {
  id: string;
  name: string;
  specialty: string | null;
  photoUrl: string | null;
  chairNumber: number | null;
  rating: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminQueueService {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  price: number;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminQueueBooking {
  id: string;
  bookingCode: string;
  customerId: string;
  barberId: string;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  price: number;
  startAt: string;
  endAt: string;
  status: BookingStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminQueueEvent {
  id: string;
  /** SYSTEM, PROFILE, or CUSTOMER. */
  actorType: string;
  actorId: string | null;
  actorName: string | null;
  category: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  description: string | null;
  oldValues: unknown;
  newValues: unknown;
  createdAt: string;
}

/**
 * Contract for `GET /api/admin/queues/:id`. It returns the queue row with its
 * relations plus the latest audit events for the detail timeline.
 */
export interface AdminQueueDetail extends AdminQueueRecord {
  customer: AdminQueueCustomer;
  barber: AdminQueueBarber | null;
  service: AdminQueueService;
  booking: AdminQueueBooking | null;
  events: AdminQueueEvent[];
}

export type AdminQueueAction =
  | "call"
  | "start"
  | "finish"
  | "no-show"
  | "cancel"
  | "notify";

export interface AdminQueueActionInput {
  barberId?: string;
  reason?: string;
}
