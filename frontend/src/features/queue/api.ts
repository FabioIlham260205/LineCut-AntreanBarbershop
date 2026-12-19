import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { QueueStatus, QueueSummary } from "@/types/queue";

export interface CreateWalkInInput {
  name?: string;
  phone?: string;
  serviceId: string;
  barberId?: string | null;
  notes?: string;
}

export async function getQueueStatus(code: string): Promise<QueueStatus> {
  const { data } = await api.get<QueueStatus>(endpoints.queueTrack(code));
  return data;
}

export async function getQueueSummary(): Promise<QueueSummary> {
  const { data } = await api.get<QueueSummary>(endpoints.queueLive);
  return data;
}

/**
 * Walk-in is created from the shop floor, so the guest does not need an
 * account. Logged-in customers are identified by the session and may omit
 * `name`/`phone`; the backend ignores them in that case.
 */
export async function createWalkIn(input: CreateWalkInInput): Promise<QueueStatus> {
  const payload = {
    ...(input.name ? { name: input.name.trim() } : {}),
    ...(input.phone ? { phone: input.phone } : {}),
    serviceId: input.serviceId,
    ...(input.barberId ? { barberId: input.barberId } : {}),
    ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
  };

  const { data } = await api.post<QueueStatus>(endpoints.walkIn, payload);
  return data;
}
