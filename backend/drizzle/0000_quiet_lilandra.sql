CREATE TYPE "public"."booking_status" AS ENUM('MENUNGGU_KONFIRMASI', 'TERKONFIRMASI', 'CHECK_IN', 'SELESAI', 'DIBATALKAN', 'NO_SHOW');--> statement-breakpoint
CREATE TYPE "public"."notif_channel" AS ENUM('IN_APP', 'WEB_PUSH', 'WHATSAPP');--> statement-breakpoint
CREATE TYPE "public"."notif_status" AS ENUM('TERJADWAL', 'TERKIRIM', 'GAGAL');--> statement-breakpoint
CREATE TYPE "public"."notif_type" AS ENUM('TEN_MINUTES', 'CALLED', 'BOOKING_CONFIRMED', 'BOOKING_REMINDER', 'CANCELLED', 'NO_SHOW', 'INFO');--> statement-breakpoint
CREATE TYPE "public"."queue_source" AS ENUM('BOOKING', 'WALK_IN');--> statement-breakpoint
CREATE TYPE "public"."queue_status" AS ENUM('MENUNGGU', 'DIPANGGIL', 'DILAYANI', 'SELESAI', 'DIBATALKAN', 'NO_SHOW');--> statement-breakpoint
CREATE TYPE "public"."role_type" AS ENUM('SUPER_ADMIN', 'ADMIN', 'STAFF');--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" varchar(100) NOT NULL,
	"email" varchar(150) NOT NULL,
	"password_hash" text,
	"role" "role_type" DEFAULT 'STAFF' NOT NULL,
	"shift" varchar(50),
	"is_active" boolean DEFAULT true NOT NULL,
	"last_login_at" timestamp with time zone,
	"leave_start" date,
	"leave_end" date,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"phone" varchar(20) NOT NULL,
	"email" varchar(150),
	"password_hash" text,
	"is_registered" boolean DEFAULT false NOT NULL,
	"hair_notes" text,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customers_phone_unique" UNIQUE("phone"),
	CONSTRAINT "customers_email_unique" UNIQUE("email"),
	CONSTRAINT "customers_phone_check" CHECK ("customers"."phone" ~ '^(\+62|62|0)8[0-9]{8,12}$'),
	CONSTRAINT "customers_registered_check" CHECK (("customers"."is_registered" = false) OR ("customers"."password_hash" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "barbers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"specialty" varchar(150),
	"photo_url" text,
	"chair_number" integer,
	"rating" double precision DEFAULT 0 NOT NULL,
	"schedule" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"leave_start" date,
	"leave_end" date,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "barbers_rating_check" CHECK ("barbers"."rating" >= 0 AND "barbers"."rating" <= 5),
	CONSTRAINT "barbers_chair_number_check" CHECK ("barbers"."chair_number" IS NULL OR "barbers"."chair_number" > 0)
);
--> statement-breakpoint
CREATE TABLE "services" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"duration_minutes" integer NOT NULL,
	"price" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "services_duration_check" CHECK ("services"."duration_minutes" > 0),
	CONSTRAINT "services_price_check" CHECK ("services"."price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_code" varchar(20) NOT NULL,
	"customer_id" uuid NOT NULL,
	"barber_id" uuid NOT NULL,
	"service_id" uuid NOT NULL,
	"service_name" varchar(100) NOT NULL,
	"duration_minutes" integer NOT NULL,
	"price" integer NOT NULL,
	"start_at" timestamp with time zone NOT NULL,
	"end_at" timestamp with time zone NOT NULL,
	"status" "booking_status" DEFAULT 'MENUNGGU_KONFIRMASI' NOT NULL,
	"notes" text,
	"confirmed_at" timestamp with time zone,
	"confirmed_by" uuid,
	"cancelled_at" timestamp with time zone,
	"cancelled_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_booking_code_unique" UNIQUE("booking_code"),
	CONSTRAINT "bookings_duration_check" CHECK ("bookings"."duration_minutes" > 0),
	CONSTRAINT "bookings_price_check" CHECK ("bookings"."price" >= 0),
	CONSTRAINT "bookings_time_check" CHECK ("bookings"."end_at" > "bookings"."start_at"),
	CONSTRAINT "bookings_code_check" CHECK ("bookings"."booking_code" ~ '^LC-[0-9]{4}-[0-9]{3,}$')
);
--> statement-breakpoint
CREATE TABLE "queues" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"queue_date" date NOT NULL,
	"queue_number" integer NOT NULL,
	"queue_code" varchar(20) NOT NULL,
	"tracking_code" varchar(30) NOT NULL,
	"source" "queue_source" NOT NULL,
	"booking_id" uuid,
	"customer_id" uuid NOT NULL,
	"barber_id" uuid,
	"service_id" uuid NOT NULL,
	"service_name" varchar(100) NOT NULL,
	"duration_minutes" integer NOT NULL,
	"price" integer NOT NULL,
	"status" "queue_status" DEFAULT 'MENUNGGU' NOT NULL,
	"checked_in_at" timestamp with time zone,
	"called_at" timestamp with time zone,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"no_show_at" timestamp with time zone,
	"call_count" integer DEFAULT 0 NOT NULL,
	"estimated_start_at" timestamp with time zone,
	"handled_by" uuid,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "queues_tracking_code_unique" UNIQUE("tracking_code"),
	CONSTRAINT "queues_booking_id_unique" UNIQUE("booking_id"),
	CONSTRAINT "queues_number_check" CHECK ("queues"."queue_number" > 0),
	CONSTRAINT "queues_duration_check" CHECK ("queues"."duration_minutes" > 0),
	CONSTRAINT "queues_price_check" CHECK ("queues"."price" >= 0),
	CONSTRAINT "queues_source_booking_check" CHECK (("queues"."source" = 'BOOKING') = ("queues"."booking_id" IS NOT NULL)),
	CONSTRAINT "queues_call_count_check" CHECK ("queues"."call_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"queue_id" uuid,
	"booking_id" uuid,
	"type" "notif_type" NOT NULL,
	"title" varchar(150) NOT NULL,
	"message" text NOT NULL,
	"channel" "notif_channel" DEFAULT 'IN_APP' NOT NULL,
	"status" "notif_status" DEFAULT 'TERJADWAL' NOT NULL,
	"scheduled_at" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"read_at" timestamp with time zone,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "system_settings" (
	"key" varchar(80) PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_type" varchar(20) NOT NULL,
	"actor_id" uuid,
	"actor_name" varchar(100),
	"category" varchar(50) NOT NULL,
	"action" varchar(80) NOT NULL,
	"entity_type" varchar(50),
	"entity_id" uuid,
	"description" text,
	"old_values" jsonb,
	"new_values" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "counters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scope" varchar(30) NOT NULL,
	"period" varchar(20) NOT NULL,
	"last_number" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "counters_last_number_check" CHECK ("counters"."last_number" >= 0)
);
--> statement-breakpoint
CREATE TABLE "password_reset_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "password_reset_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_barber_id_barbers_id_fk" FOREIGN KEY ("barber_id") REFERENCES "public"."barbers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_confirmed_by_profiles_id_fk" FOREIGN KEY ("confirmed_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_cancelled_by_profiles_id_fk" FOREIGN KEY ("cancelled_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "queues" ADD CONSTRAINT "queues_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "queues" ADD CONSTRAINT "queues_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "queues" ADD CONSTRAINT "queues_barber_id_barbers_id_fk" FOREIGN KEY ("barber_id") REFERENCES "public"."barbers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "queues" ADD CONSTRAINT "queues_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "queues" ADD CONSTRAINT "queues_handled_by_profiles_id_fk" FOREIGN KEY ("handled_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_queue_id_queues_id_fk" FOREIGN KEY ("queue_id") REFERENCES "public"."queues"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "system_settings" ADD CONSTRAINT "system_settings_updated_by_profiles_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profiles_role_idx" ON "profiles" USING btree ("role");--> statement-breakpoint
CREATE INDEX "profiles_active_idx" ON "profiles" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "customers_name_idx" ON "customers" USING btree ("name");--> statement-breakpoint
CREATE INDEX "barbers_active_idx" ON "barbers" USING btree ("is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "barbers_chair_number_unique" ON "barbers" USING btree ("chair_number") WHERE "barbers"."chair_number" IS NOT NULL AND "barbers"."is_active" = true;--> statement-breakpoint
CREATE INDEX "services_active_sort_idx" ON "services" USING btree ("is_active","sort_order");--> statement-breakpoint
CREATE INDEX "bookings_barber_start_idx" ON "bookings" USING btree ("barber_id","start_at");--> statement-breakpoint
CREATE INDEX "bookings_customer_idx" ON "bookings" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "bookings_status_start_idx" ON "bookings" USING btree ("status","start_at");--> statement-breakpoint
CREATE UNIQUE INDEX "queues_date_number_unique" ON "queues" USING btree ("queue_date","queue_number");--> statement-breakpoint
CREATE UNIQUE INDEX "queues_date_code_unique" ON "queues" USING btree ("queue_date","queue_code");--> statement-breakpoint
CREATE INDEX "queues_queue_code_idx" ON "queues" USING btree ("queue_code");--> statement-breakpoint
CREATE UNIQUE INDEX "queues_one_serving_per_barber" ON "queues" USING btree ("barber_id") WHERE "queues"."status" = 'DILAYANI';--> statement-breakpoint
CREATE INDEX "queues_date_status_idx" ON "queues" USING btree ("queue_date","status");--> statement-breakpoint
CREATE INDEX "queues_barber_date_status_idx" ON "queues" USING btree ("barber_id","queue_date","status");--> statement-breakpoint
CREATE INDEX "queues_customer_idx" ON "queues" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "queues_tracking_code_idx" ON "queues" USING btree ("tracking_code");--> statement-breakpoint
CREATE INDEX "notifications_customer_read_idx" ON "notifications" USING btree ("customer_id","read_at");--> statement-breakpoint
CREATE INDEX "notifications_queue_type_idx" ON "notifications" USING btree ("queue_id","type");--> statement-breakpoint
CREATE INDEX "notifications_status_scheduled_idx" ON "notifications" USING btree ("status","scheduled_at");--> statement-breakpoint
CREATE INDEX "notifications_created_idx" ON "notifications" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_created_idx" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_category_idx" ON "audit_logs" USING btree ("category");--> statement-breakpoint
CREATE INDEX "audit_logs_actor_idx" ON "audit_logs" USING btree ("actor_id");--> statement-breakpoint
CREATE INDEX "audit_logs_entity_idx" ON "audit_logs" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "counters_scope_period_unique" ON "counters" USING btree ("scope","period");--> statement-breakpoint
CREATE INDEX "password_reset_customer_idx" ON "password_reset_tokens" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "password_reset_expires_idx" ON "password_reset_tokens" USING btree ("expires_at");