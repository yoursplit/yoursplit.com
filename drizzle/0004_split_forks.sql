ALTER TABLE "split" ADD COLUMN "forked_from" uuid;--> statement-breakpoint
ALTER TABLE "split" ADD CONSTRAINT "split_forked_from_split_id_fk" FOREIGN KEY ("forked_from") REFERENCES "public"."split"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "split_forked_from_index" ON "split" USING btree ("forked_from");