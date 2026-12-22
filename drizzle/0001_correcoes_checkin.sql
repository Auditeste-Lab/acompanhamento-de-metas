CREATE TABLE "checkin_correcoes" (
	"id" text PRIMARY KEY NOT NULL,
	"checkin_id" text NOT NULL,
	"antes" jsonb NOT NULL,
	"depois" jsonb NOT NULL,
	"por" text NOT NULL,
	"em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "checkin_correcoes" ADD CONSTRAINT "checkin_correcoes_checkin_id_checkins_id_fk" FOREIGN KEY ("checkin_id") REFERENCES "public"."checkins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkin_correcoes" ADD CONSTRAINT "checkin_correcoes_por_usuarios_id_fk" FOREIGN KEY ("por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "checkin_correcoes_checkin_idx" ON "checkin_correcoes" USING btree ("checkin_id");