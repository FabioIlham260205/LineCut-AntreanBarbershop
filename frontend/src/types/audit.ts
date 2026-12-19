/** Row shape returned by the backend for `audit_logs`. */
export interface AuditLogRow {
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
