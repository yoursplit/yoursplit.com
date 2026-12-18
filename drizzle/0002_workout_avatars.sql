ALTER TABLE "user" ADD COLUMN "headwear" text DEFAULT 'headband' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "eyes" text DEFAULT 'classic' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "glasses" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "wristbands" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "shoes" text DEFAULT 'accent' NOT NULL;--> statement-breakpoint
UPDATE "user" SET "image" = NULL WHERE "image" IS NOT NULL;--> statement-breakpoint
UPDATE "account" SET "id_token" = NULL WHERE "provider_id" = 'google' AND "id_token" IS NOT NULL;
