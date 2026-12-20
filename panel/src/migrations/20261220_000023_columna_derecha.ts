import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`columna_bloques\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`tipo\` text NOT NULL,
  	\`titulo\` text,
  	\`codigo\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`columna\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`columna_bloques_order_idx\` ON \`columna_bloques\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`columna_bloques_parent_id_idx\` ON \`columna_bloques\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`columna\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`updated_at\` text,
  	\`created_at\` text
  );
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`columna_bloques\`;`)
  await db.run(sql`DROP TABLE \`columna\`;`)
}
