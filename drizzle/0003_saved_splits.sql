CREATE TABLE "saved_split" (
	"user_id" text NOT NULL,
	"split_id" uuid NOT NULL,
	"saved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "saved_split_user_id_split_id_pk" PRIMARY KEY("user_id","split_id")
);
--> statement-breakpoint
ALTER TABLE "saved_split" ADD CONSTRAINT "saved_split_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_split" ADD CONSTRAINT "saved_split_split_id_split_id_fk" FOREIGN KEY ("split_id") REFERENCES "public"."split"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "saved_split_split_id_index" ON "saved_split" USING btree ("split_id");