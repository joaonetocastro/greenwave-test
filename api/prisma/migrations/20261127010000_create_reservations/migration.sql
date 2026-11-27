CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TYPE "ReservationStatus" AS ENUM ('ACTIVE', 'CANCELLED');
CREATE TABLE "reservations" (
  "id" UUID NOT NULL,
  "room_id" UUID NOT NULL REFERENCES "rooms"("id"),
  "user_id" UUID NOT NULL REFERENCES "users"("id"),
  "start_at" TIMESTAMP(3) NOT NULL,
  "end_at" TIMESTAMP(3) NOT NULL,
  "status" "ReservationStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "reservations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "reservations_valid_interval" CHECK ("start_at" < "end_at"),
  CONSTRAINT "reservations_no_overlap" EXCLUDE USING gist
    ("room_id" WITH =, tsrange("start_at", "end_at", '(]') WITH &&)
    WHERE ("status" = 'ACTIVE')
);
CREATE INDEX "reservations_user_id_start_at_idx" ON "reservations"("user_id", "start_at");
