import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`notas\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`volanta\` text,
  	\`seccion_id\` integer,
  	\`titulo\` text,
  	\`bajada\` text,
  	\`foto_id\` integer,
  	\`epigrafe\` text,
  	\`cuerpo\` text,
  	\`en_revision\` integer,
  	\`fecha_publicacion\` text,
  	\`destacada\` integer,
  	\`ultimo_momento\` integer,
  	\`autor_id\` integer,
  	\`firma\` text,
  	\`slug\` text,
  	\`numero\` numeric,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft',
  	FOREIGN KEY (\`seccion_id\`) REFERENCES \`secciones\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`foto_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`autor_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`notas_seccion_idx\` ON \`notas\` (\`seccion_id\`);`)
  await db.run(sql`CREATE INDEX \`notas_foto_idx\` ON \`notas\` (\`foto_id\`);`)
  await db.run(sql`CREATE INDEX \`notas_autor_idx\` ON \`notas\` (\`autor_id\`);`)
  await db.run(sql`CREATE INDEX \`notas_slug_idx\` ON \`notas\` (\`slug\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`notas_numero_idx\` ON \`notas\` (\`numero\`);`)
  await db.run(sql`CREATE INDEX \`notas_updated_at_idx\` ON \`notas\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`notas_created_at_idx\` ON \`notas\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`notas__status_idx\` ON \`notas\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`notas_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`notas\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`notas_texts_order_parent\` ON \`notas_texts\` (\`order\`,\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_notas_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_volanta\` text,
  	\`version_seccion_id\` integer,
  	\`version_titulo\` text,
  	\`version_bajada\` text,
  	\`version_foto_id\` integer,
  	\`version_epigrafe\` text,
  	\`version_cuerpo\` text,
  	\`version_en_revision\` integer,
  	\`version_fecha_publicacion\` text,
  	\`version_destacada\` integer,
  	\`version_ultimo_momento\` integer,
  	\`version_autor_id\` integer,
  	\`version_firma\` text,
  	\`version_slug\` text,
  	\`version_numero\` numeric,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	\`autosave\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`notas\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_seccion_id\`) REFERENCES \`secciones\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_foto_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_autor_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_notas_v_parent_idx\` ON \`_notas_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_notas_v_version_version_seccion_idx\` ON \`_notas_v\` (\`version_seccion_id\`);`)
  await db.run(sql`CREATE INDEX \`_notas_v_version_version_foto_idx\` ON \`_notas_v\` (\`version_foto_id\`);`)
  await db.run(sql`CREATE INDEX \`_notas_v_version_version_autor_idx\` ON \`_notas_v\` (\`version_autor_id\`);`)
  await db.run(sql`CREATE INDEX \`_notas_v_version_version_slug_idx\` ON \`_notas_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_notas_v_version_version_numero_idx\` ON \`_notas_v\` (\`version_numero\`);`)
  await db.run(sql`CREATE INDEX \`_notas_v_version_version_updated_at_idx\` ON \`_notas_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_notas_v_version_version_created_at_idx\` ON \`_notas_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_notas_v_version_version__status_idx\` ON \`_notas_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_notas_v_created_at_idx\` ON \`_notas_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_notas_v_updated_at_idx\` ON \`_notas_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_notas_v_latest_idx\` ON \`_notas_v\` (\`latest\`);`)
  await db.run(sql`CREATE INDEX \`_notas_v_autosave_idx\` ON \`_notas_v\` (\`autosave\`);`)
  await db.run(sql`CREATE TABLE \`_notas_v_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_notas_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_notas_v_texts_order_parent\` ON \`_notas_v_texts\` (\`order\`,\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`secciones\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`nombre\` text NOT NULL,
  	\`slug\` text,
  	\`descripcion\` text,
  	\`orden\` numeric DEFAULT 50,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`secciones_slug_idx\` ON \`secciones\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`secciones_updated_at_idx\` ON \`secciones\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`secciones_created_at_idx\` ON \`secciones\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`media\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alt\` text NOT NULL,
  	\`credito\` text,
  	\`_objectkey\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`url\` text,
  	\`thumbnail_u_r_l\` text,
  	\`filename\` text,
  	\`mime_type\` text,
  	\`filesize\` numeric,
  	\`width\` numeric,
  	\`height\` numeric,
  	\`focal_x\` numeric,
  	\`focal_y\` numeric
  );
  `)
  await db.run(sql`CREATE INDEX \`media_updated_at_idx\` ON \`media\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`media_created_at_idx\` ON \`media\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`media_filename_idx\` ON \`media\` (\`filename\`);`)
  await db.run(sql`CREATE TABLE \`publicidades_ubicaciones\` (
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`value\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`publicidades\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`publicidades_ubicaciones_order_idx\` ON \`publicidades_ubicaciones\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`publicidades_ubicaciones_parent_idx\` ON \`publicidades_ubicaciones\` (\`parent_id\`);`)
  await db.run(sql`CREATE TABLE \`publicidades\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`nombre\` text NOT NULL,
  	\`anunciante\` text,
  	\`tipo\` text DEFAULT 'imagen',
  	\`imagen_id\` integer,
  	\`imagen_celular_id\` integer,
  	\`enlace\` text,
  	\`codigo\` text,
  	\`activa\` integer DEFAULT true,
  	\`desde\` text,
  	\`hasta\` text,
  	\`peso\` numeric DEFAULT 1,
  	\`clics\` numeric DEFAULT 0,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`imagen_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`imagen_celular_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`publicidades_imagen_idx\` ON \`publicidades\` (\`imagen_id\`);`)
  await db.run(sql`CREATE INDEX \`publicidades_imagen_celular_idx\` ON \`publicidades\` (\`imagen_celular_id\`);`)
  await db.run(sql`CREATE INDEX \`publicidades_updated_at_idx\` ON \`publicidades\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`publicidades_created_at_idx\` ON \`publicidades\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`users_sessions\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`created_at\` text,
  	\`expires_at\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`users_sessions_order_idx\` ON \`users_sessions\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`users_sessions_parent_id_idx\` ON \`users_sessions\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`users\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`nombre\` text NOT NULL,
  	\`rol\` text NOT NULL,
  	\`cargo\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`email\` text NOT NULL,
  	\`reset_password_token\` text,
  	\`reset_password_expiration\` text,
  	\`salt\` text,
  	\`hash\` text,
  	\`reset_password_requested_at\` text,
  	\`login_attempts\` numeric DEFAULT 0,
  	\`lock_until\` text
  );
  `)
  await db.run(sql`CREATE INDEX \`users_updated_at_idx\` ON \`users\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`users_created_at_idx\` ON \`users\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`users_email_idx\` ON \`users\` (\`email\`);`)
  await db.run(sql`CREATE TABLE \`payload_kv\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`key\` text NOT NULL,
  	\`data\` text NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`payload_kv_key_idx\` ON \`payload_kv\` (\`key\`);`)
  await db.run(sql`CREATE TABLE \`payload_locked_documents\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`global_slug\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_global_slug_idx\` ON \`payload_locked_documents\` (\`global_slug\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_updated_at_idx\` ON \`payload_locked_documents\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_created_at_idx\` ON \`payload_locked_documents\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`notas_id\` integer,
  	\`secciones_id\` integer,
  	\`media_id\` integer,
  	\`publicidades_id\` integer,
  	\`users_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notas_id\`) REFERENCES \`notas\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`secciones_id\`) REFERENCES \`secciones\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`media_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`publicidades_id\`) REFERENCES \`publicidades\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_notas_id_idx\` ON \`payload_locked_documents_rels\` (\`notas_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_secciones_id_idx\` ON \`payload_locked_documents_rels\` (\`secciones_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_media_id_idx\` ON \`payload_locked_documents_rels\` (\`media_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_publicidades_id_idx\` ON \`payload_locked_documents_rels\` (\`publicidades_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE TABLE \`payload_preferences\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`key\` text,
  	\`value\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_preferences_key_idx\` ON \`payload_preferences\` (\`key\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_updated_at_idx\` ON \`payload_preferences\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_created_at_idx\` ON \`payload_preferences\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`payload_preferences_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_preferences\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_order_idx\` ON \`payload_preferences_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_parent_idx\` ON \`payload_preferences_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_path_idx\` ON \`payload_preferences_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_users_id_idx\` ON \`payload_preferences_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE TABLE \`payload_migrations\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`name\` text,
  	\`batch\` numeric,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_migrations_updated_at_idx\` ON \`payload_migrations\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`payload_migrations_created_at_idx\` ON \`payload_migrations\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`portada\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`updated_at\` text,
  	\`created_at\` text
  );
  `)
  await db.run(sql`CREATE TABLE \`portada_texts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer NOT NULL,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`text\` text,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`portada\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`portada_texts_order_parent\` ON \`portada_texts\` (\`order\`,\`parent_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`notas\`;`)
  await db.run(sql`DROP TABLE \`notas_texts\`;`)
  await db.run(sql`DROP TABLE \`_notas_v\`;`)
  await db.run(sql`DROP TABLE \`_notas_v_texts\`;`)
  await db.run(sql`DROP TABLE \`secciones\`;`)
  await db.run(sql`DROP TABLE \`media\`;`)
  await db.run(sql`DROP TABLE \`publicidades_ubicaciones\`;`)
  await db.run(sql`DROP TABLE \`publicidades\`;`)
  await db.run(sql`DROP TABLE \`users_sessions\`;`)
  await db.run(sql`DROP TABLE \`users\`;`)
  await db.run(sql`DROP TABLE \`payload_kv\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_preferences\`;`)
  await db.run(sql`DROP TABLE \`payload_preferences_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_migrations\`;`)
  await db.run(sql`DROP TABLE \`portada\`;`)
  await db.run(sql`DROP TABLE \`portada_texts\`;`)
}
