import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { QueueStatus, QueueSummary } from "@/types/queue";

export async function getQueueStatus(code: string): Promise<QueueStatus> {
  const { data } = await api.get<QueueStatus>(endpoints.queueTrack(code));
  return data;
}

export async function getQueueSummary(): Promise<QueueSummary> {
  const { data } = await api.get<QueueSummary>(endpoints.queueLive);
  return data;
}
