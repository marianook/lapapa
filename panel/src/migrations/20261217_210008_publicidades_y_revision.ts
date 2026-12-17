import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_publicidades_ubicaciones" AS ENUM('banner', 'caja', 'nota');
  CREATE TYPE "public"."enum_publicidades_tipo" AS ENUM('imagen', 'codigo');
  CREATE TABLE "publicidades_ubicaciones" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_publicidades_ubicaciones",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "publicidades" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nombre" varchar NOT NULL,
  	"anunciante" varchar,
  	"tipo" "enum_publicidades_tipo" DEFAULT 'imagen',
  	"imagen_id" integer,
  	"imagen_celular_id" integer,
  	"enlace" varchar,
  	"codigo" varchar,
  	"activa" boolean DEFAULT true,
  	"desde" timestamp(3) with time zone,
  	"hasta" timestamp(3) with time zone,
  	"peso" numeric DEFAULT 1,
  	"clics" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "users" ALTER COLUMN "rol" DROP DEFAULT;
  ALTER TABLE "notas" ADD COLUMN "en_revision" boolean;
  ALTER TABLE "_notas_v" ADD COLUMN "version_en_revision" boolean;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "publicidades_id" integer;
  ALTER TABLE "publicidades_ubicaciones" ADD CONSTRAINT "publicidades_ubicaciones_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."publicidades"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "publicidades" ADD CONSTRAINT "publicidades_imagen_id_media_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "publicidades" ADD CONSTRAINT "publicidades_imagen_celular_id_media_id_fk" FOREIGN KEY ("imagen_celular_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "publicidades_ubicaciones_order_idx" ON "publicidades_ubicaciones" USING btree ("order");
  CREATE INDEX "publicidades_ubicaciones_parent_idx" ON "publicidades_ubicaciones" USING btree ("parent_id");
  CREATE INDEX "publicidades_imagen_idx" ON "publicidades" USING btree ("imagen_id");
  CREATE INDEX "publicidades_imagen_celular_idx" ON "publicidades" USING btree ("imagen_celular_id");
  CREATE INDEX "publicidades_updated_at_idx" ON "publicidades" USING btree ("updated_at");
  CREATE INDEX "publicidades_created_at_idx" ON "publicidades" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_publicidades_fk" FOREIGN KEY ("publicidades_id") REFERENCES "public"."publicidades"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_publicidades_id_idx" ON "payload_locked_documents_rels" USING btree ("publicidades_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "publicidades_ubicaciones" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "publicidades" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "publicidades_ubicaciones" CASCADE;
  DROP TABLE "publicidades" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_publicidades_fk";
  
  DROP INDEX "payload_locked_documents_rels_publicidades_id_idx";
  ALTER TABLE "users" ALTER COLUMN "rol" SET DEFAULT 'periodista';
  ALTER TABLE "notas" DROP COLUMN "en_revision";
  ALTER TABLE "_notas_v" DROP COLUMN "version_en_revision";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "publicidades_id";
  DROP TYPE "public"."enum_publicidades_ubicaciones";
  DROP TYPE "public"."enum_publicidades_tipo";`)
}
