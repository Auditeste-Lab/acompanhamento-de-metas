CREATE TABLE "acao_historico" (
	"id" text PRIMARY KEY NOT NULL,
	"acao_id" text NOT NULL,
	"meta_id" text NOT NULL,
	"tipo" text NOT NULL,
	"antes" jsonb,
	"depois" jsonb,
	"por" text NOT NULL,
	"em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "metas" ADD COLUMN "como_realizar" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "metas" ADD COLUMN "depende_area" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "metas" ADD COLUMN "dependencia" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "acao_historico" ADD CONSTRAINT "acao_historico_acao_id_acoes_id_fk" FOREIGN KEY ("acao_id") REFERENCES "public"."acoes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acao_historico" ADD CONSTRAINT "acao_historico_meta_id_metas_id_fk" FOREIGN KEY ("meta_id") REFERENCES "public"."metas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acao_historico" ADD CONSTRAINT "acao_historico_por_usuarios_id_fk" FOREIGN KEY ("por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "acao_historico_acao_idx" ON "acao_historico" USING btree ("acao_id");--> statement-breakpoint
CREATE INDEX "acao_historico_meta_idx" ON "acao_historico" USING btree ("meta_id");