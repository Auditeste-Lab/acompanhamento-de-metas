CREATE TABLE "meta_historico" (
	"id" text PRIMARY KEY NOT NULL,
	"meta_id" text NOT NULL,
	"tipo" text NOT NULL,
	"antes" jsonb,
	"depois" jsonb,
	"por" text NOT NULL,
	"em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "meta_historico" ADD CONSTRAINT "meta_historico_meta_id_metas_id_fk" FOREIGN KEY ("meta_id") REFERENCES "public"."metas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meta_historico" ADD CONSTRAINT "meta_historico_por_usuarios_id_fk" FOREIGN KEY ("por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "meta_historico_meta_idx" ON "meta_historico" USING btree ("meta_id");