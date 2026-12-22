ALTER TABLE "metas" ADD COLUMN "depende_areas" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
UPDATE "metas" SET "depende_areas" = ARRAY["depende_area"] WHERE "depende_area" <> '';--> statement-breakpoint
UPDATE "meta_historico" SET "antes" = ("antes" - 'depende_area') || jsonb_build_object('depende_areas',
  CASE WHEN coalesce("antes"->>'depende_area', '') <> '' THEN jsonb_build_array("antes"->>'depende_area') ELSE '[]'::jsonb END)
  WHERE "antes" ? 'depende_area';--> statement-breakpoint
UPDATE "meta_historico" SET "depois" = ("depois" - 'depende_area') || jsonb_build_object('depende_areas',
  CASE WHEN coalesce("depois"->>'depende_area', '') <> '' THEN jsonb_build_array("depois"->>'depende_area') ELSE '[]'::jsonb END)
  WHERE "depois" ? 'depende_area';
