CREATE TABLE "acoes" (
	"id" text PRIMARY KEY NOT NULL,
	"meta_id" text NOT NULL,
	"periodo" text NOT NULL,
	"acao" text NOT NULL,
	"alvo" double precision,
	"unidade" text DEFAULT '' NOT NULL,
	"responsavel" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'Não iniciado' NOT NULL,
	"ordem" double precision DEFAULT 0 NOT NULL,
	"extra" boolean DEFAULT false NOT NULL,
	"criado_por" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"editado_em" timestamp with time zone,
	"editado_por" text,
	"removido_em" timestamp with time zone,
	"removido_por" text
);
--> statement-breakpoint
CREATE TABLE "checkins" (
	"id" text PRIMARY KEY NOT NULL,
	"ref" text NOT NULL,
	"tipo" text NOT NULL,
	"meta_id" text NOT NULL,
	"status" text NOT NULL,
	"realizado" double precision,
	"feito" text DEFAULT '' NOT NULL,
	"proximo" text DEFAULT '' NOT NULL,
	"impedimentos" text DEFAULT '' NOT NULL,
	"por" text NOT NULL,
	"nome" text NOT NULL,
	"em" timestamp with time zone DEFAULT now() NOT NULL,
	"editado_em" timestamp with time zone,
	"editado_por" text,
	"removido_em" timestamp with time zone,
	"removido_por" text
);
--> statement-breakpoint
CREATE TABLE "metas" (
	"id" text PRIMARY KEY NOT NULL,
	"ordem" double precision NOT NULL,
	"area" text NOT NULL,
	"sub" text DEFAULT '' NOT NULL,
	"responsavel" text NOT NULL,
	"indicador" text NOT NULL,
	"meta" text NOT NULL,
	"alvo" double precision,
	"unidade" text DEFAULT '' NOT NULL,
	"direcao" text DEFAULT 'max' NOT NULL,
	"ciclo" text DEFAULT 'Anual' NOT NULL,
	"prazo" text DEFAULT 'Ano' NOT NULL,
	"status_pe" text DEFAULT 'Não iniciado' NOT NULL,
	"detalhe" text DEFAULT '' NOT NULL,
	"fonte" text DEFAULT '' NOT NULL,
	"editado_em" timestamp with time zone,
	"editado_por" text,
	"removido_em" timestamp with time zone,
	"removido_por" text
);
--> statement-breakpoint
CREATE TABLE "sessoes" (
	"id" text PRIMARY KEY NOT NULL,
	"usuario_id" text NOT NULL,
	"expira_em" timestamp with time zone NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" text PRIMARY KEY NOT NULL,
	"login" text NOT NULL,
	"nome_exibicao" text NOT NULL,
	"senha_hash" text NOT NULL,
	"perfil" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usuarios_login_unique" UNIQUE("login")
);
--> statement-breakpoint
CREATE TABLE "vinculos" (
	"usuario_id" text PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "acoes" ADD CONSTRAINT "acoes_meta_id_metas_id_fk" FOREIGN KEY ("meta_id") REFERENCES "public"."metas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkins" ADD CONSTRAINT "checkins_meta_id_metas_id_fk" FOREIGN KEY ("meta_id") REFERENCES "public"."metas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkins" ADD CONSTRAINT "checkins_por_usuarios_id_fk" FOREIGN KEY ("por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessoes" ADD CONSTRAINT "sessoes_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vinculos" ADD CONSTRAINT "vinculos_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "acoes_meta_idx" ON "acoes" USING btree ("meta_id");--> statement-breakpoint
CREATE INDEX "checkins_ref_idx" ON "checkins" USING btree ("ref");