import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

// Solo datos: «Tucumán» pasa a llamarse «Locales» y se suma «Opinión» (columnas de autores invitados).
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`UPDATE \`secciones\` SET \`nombre\` = 'Locales', \`slug\` = 'locales', \`updated_at\` = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE \`slug\` = 'tucuman' AND NOT EXISTS (SELECT 1 FROM \`secciones\` WHERE \`slug\` = 'locales');`)
  await db.run(sql`INSERT INTO \`secciones\` (\`nombre\`, \`slug\`, \`descripcion\`, \`orden\`) SELECT 'Opinión', 'opinion', 'Columnas y colaboraciones de autores invitados.', 90 WHERE NOT EXISTS (SELECT 1 FROM \`secciones\` WHERE \`slug\` = 'opinion');`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`UPDATE \`secciones\` SET \`nombre\` = 'Tucumán', \`slug\` = 'tucuman' WHERE \`slug\` = 'locales';`)
}
