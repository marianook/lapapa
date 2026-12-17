import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_notas_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__notas_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_users_rol" AS ENUM('admin', 'editor', 'periodista');
  CREATE TABLE "notas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"volanta" varchar,
  	"seccion_id" integer,
  	"titulo" varchar,
  	"bajada" varchar,
  	"foto_id" integer,
  	"epigrafe" varchar,
  	"cuerpo" jsonb,
  	"fecha_publicacion" timestamp(3) with time zone,
  	"destacada" boolean,
  	"ultimo_momento" boolean,
  	"autor_id" integer,
  	"firma" varchar,
  	"slug" varchar,
  	"numero" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_notas_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "notas_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "_notas_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_volanta" varchar,
  	"version_seccion_id" integer,
  	"version_titulo" varchar,
  	"version_bajada" varchar,
  	"version_foto_id" integer,
  	"version_epigrafe" varchar,
  	"version_cuerpo" jsonb,
  	"version_fecha_publicacion" timestamp(3) with time zone,
  	"version_destacada" boolean,
  	"version_ultimo_momento" boolean,
  	"version_autor_id" integer,
  	"version_firma" varchar,
  	"version_slug" varchar,
  	"version_numero" numeric,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__notas_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_notas_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "secciones" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nombre" varchar NOT NULL,
  	"slug" varchar,
  	"descripcion" varchar,
  	"orden" numeric DEFAULT 50,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"credito" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_miniatura_url" varchar,
  	"sizes_miniatura_width" numeric,
  	"sizes_miniatura_height" numeric,
  	"sizes_miniatura_mime_type" varchar,
  	"sizes_miniatura_filesize" numeric,
  	"sizes_miniatura_filename" varchar,
  	"sizes_tarjeta_url" varchar,
  	"sizes_tarjeta_width" numeric,
  	"sizes_tarjeta_height" numeric,
  	"sizes_tarjeta_mime_type" varchar,
  	"sizes_tarjeta_filesize" numeric,
  	"sizes_tarjeta_filename" varchar,
  	"sizes_grande_url" varchar,
  	"sizes_grande_width" numeric,
  	"sizes_grande_height" numeric,
  	"sizes_grande_mime_type" varchar,
  	"sizes_grande_filesize" numeric,
  	"sizes_grande_filename" varchar
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nombre" varchar NOT NULL,
  	"rol" "enum_users_rol" DEFAULT 'periodista' NOT NULL,
  	"cargo" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"notas_id" integer,
  	"secciones_id" integer,
  	"media_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "portada" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "portada_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  ALTER TABLE "notas" ADD CONSTRAINT "notas_seccion_id_secciones_id_fk" FOREIGN KEY ("seccion_id") REFERENCES "public"."secciones"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notas" ADD CONSTRAINT "notas_foto_id_media_id_fk" FOREIGN KEY ("foto_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notas" ADD CONSTRAINT "notas_autor_id_users_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notas_texts" ADD CONSTRAINT "notas_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."notas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_notas_v" ADD CONSTRAINT "_notas_v_parent_id_notas_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."notas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_notas_v" ADD CONSTRAINT "_notas_v_version_seccion_id_secciones_id_fk" FOREIGN KEY ("version_seccion_id") REFERENCES "public"."secciones"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_notas_v" ADD CONSTRAINT "_notas_v_version_foto_id_media_id_fk" FOREIGN KEY ("version_foto_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_notas_v" ADD CONSTRAINT "_notas_v_version_autor_id_users_id_fk" FOREIGN KEY ("version_autor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_notas_v_texts" ADD CONSTRAINT "_notas_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_notas_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notas_fk" FOREIGN KEY ("notas_id") REFERENCES "public"."notas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_secciones_fk" FOREIGN KEY ("secciones_id") REFERENCES "public"."secciones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "portada_texts" ADD CONSTRAINT "portada_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."portada"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "notas_seccion_idx" ON "notas" USING btree ("seccion_id");
  CREATE INDEX "notas_foto_idx" ON "notas" USING btree ("foto_id");
  CREATE INDEX "notas_autor_idx" ON "notas" USING btree ("autor_id");
  CREATE INDEX "notas_slug_idx" ON "notas" USING btree ("slug");
  CREATE UNIQUE INDEX "notas_numero_idx" ON "notas" USING btree ("numero");
  CREATE INDEX "notas_updated_at_idx" ON "notas" USING btree ("updated_at");
  CREATE INDEX "notas_created_at_idx" ON "notas" USING btree ("created_at");
  CREATE INDEX "notas__status_idx" ON "notas" USING btree ("_status");
  CREATE INDEX "notas_texts_order_parent" ON "notas_texts" USING btree ("order","parent_id");
  CREATE INDEX "_notas_v_parent_idx" ON "_notas_v" USING btree ("parent_id");
  CREATE INDEX "_notas_v_version_version_seccion_idx" ON "_notas_v" USING btree ("version_seccion_id");
  CREATE INDEX "_notas_v_version_version_foto_idx" ON "_notas_v" USING btree ("version_foto_id");
  CREATE INDEX "_notas_v_version_version_autor_idx" ON "_notas_v" USING btree ("version_autor_id");
  CREATE INDEX "_notas_v_version_version_slug_idx" ON "_notas_v" USING btree ("version_slug");
  CREATE INDEX "_notas_v_version_version_numero_idx" ON "_notas_v" USING btree ("version_numero");
  CREATE INDEX "_notas_v_version_version_updated_at_idx" ON "_notas_v" USING btree ("version_updated_at");
  CREATE INDEX "_notas_v_version_version_created_at_idx" ON "_notas_v" USING btree ("version_created_at");
  CREATE INDEX "_notas_v_version_version__status_idx" ON "_notas_v" USING btree ("version__status");
  CREATE INDEX "_notas_v_created_at_idx" ON "_notas_v" USING btree ("created_at");
  CREATE INDEX "_notas_v_updated_at_idx" ON "_notas_v" USING btree ("updated_at");
  CREATE INDEX "_notas_v_latest_idx" ON "_notas_v" USING btree ("latest");
  CREATE INDEX "_notas_v_autosave_idx" ON "_notas_v" USING btree ("autosave");
  CREATE INDEX "_notas_v_texts_order_parent" ON "_notas_v_texts" USING btree ("order","parent_id");
  CREATE UNIQUE INDEX "secciones_slug_idx" ON "secciones" USING btree ("slug");
  CREATE INDEX "secciones_updated_at_idx" ON "secciones" USING btree ("updated_at");
  CREATE INDEX "secciones_created_at_idx" ON "secciones" USING btree ("created_at");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_miniatura_sizes_miniatura_filename_idx" ON "media" USING btree ("sizes_miniatura_filename");
  CREATE INDEX "media_sizes_tarjeta_sizes_tarjeta_filename_idx" ON "media" USING btree ("sizes_tarjeta_filename");
  CREATE INDEX "media_sizes_grande_sizes_grande_filename_idx" ON "media" USING btree ("sizes_grande_filename");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_notas_id_idx" ON "payload_locked_documents_rels" USING btree ("notas_id");
  CREATE INDEX "payload_locked_documents_rels_secciones_id_idx" ON "payload_locked_documents_rels" USING btree ("secciones_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "portada_texts_order_parent" ON "portada_texts" USING btree ("order","parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "notas" CASCADE;
  DROP TABLE "notas_texts" CASCADE;
  DROP TABLE "_notas_v" CASCADE;
  DROP TABLE "_notas_v_texts" CASCADE;
  DROP TABLE "secciones" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "portada" CASCADE;
  DROP TABLE "portada_texts" CASCADE;
  DROP TYPE "public"."enum_notas_status";
  DROP TYPE "public"."enum__notas_v_version_status";
  DROP TYPE "public"."enum_users_rol";`)
}
