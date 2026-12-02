-- Custom PostgreSQL objects that Drizzle Kit does not model.
-- Applied after 0000_quiet_lilandra.sql.

CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint

-- A barber cannot have two overlapping active bookings.
-- Cancelled / completed / no-show bookings release the slot.
ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_no_overlap"
  EXCLUDE USING gist (
    "barber_id" WITH =,
    tstzrange("start_at", "end_at") WITH &&
  )
  WHERE ("status" IN ('MENUNGGU_KONFIRMASI', 'TERKONFIRMASI', 'CHECK_IN'));--> statement-breakpoint

-- Keep updated_at accurate even when rows are changed outside the API.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON "profiles"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint

CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON "customers"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint

CREATE TRIGGER trg_barbers_updated_at
  BEFORE UPDATE ON "barbers"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint

CREATE TRIGGER trg_services_updated_at
  BEFORE UPDATE ON "services"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint

CREATE TRIGGER trg_bookings_updated_at
  BEFORE UPDATE ON "bookings"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint

CREATE TRIGGER trg_queues_updated_at
  BEFORE UPDATE ON "queues"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint

CREATE TRIGGER trg_system_settings_updated_at
  BEFORE UPDATE ON "system_settings"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint

CREATE TRIGGER trg_counters_updated_at
  BEFORE UPDATE ON "counters"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint

-- Helps the public "nomor berikutnya" and queue list queries.
CREATE INDEX IF NOT EXISTS "queues_date_number_idx"
  ON "queues" ("queue_date", "queue_number");
