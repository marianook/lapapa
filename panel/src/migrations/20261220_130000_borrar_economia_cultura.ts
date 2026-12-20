import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

// Solo datos: se borran «Economía» y «Cultura», que no están en el menú del sitio.
// Por seguridad, una sección que ya tenga alguna nota (o borrador) no se borra.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`DELETE FROM \`secciones\` WHERE \`slug\` IN ('economia', 'cultura')
    AND \`id\` NOT IN (SELECT \`seccion_id\` FROM \`notas\` WHERE \`seccion_id\` IS NOT NULL)
    AND \`id\` NOT IN (SELECT \`version_seccion_id\` FROM \`_notas_v\` WHERE \`version_seccion_id\` IS NOT NULL);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`INSERT INTO \`secciones\` (\`nombre\`, \`slug\`, \`descripcion\`, \`orden\`)
    SELECT 'Economía', 'economia', 'Producción, empleo, precios y el bolsillo de los tucumanos.', 70
    WHERE NOT EXISTS (SELECT 1 FROM \`secciones\` WHERE \`slug\` = 'economia');`)
  await db.run(sql`INSERT INTO \`secciones\` (\`nombre\`, \`slug\`, \`descripcion\`, \`orden\`)
    SELECT 'Cultura', 'cultura', 'Agenda, música, arte y espectáculos.', 90
    WHERE NOT EXISTS (SELECT 1 FROM \`secciones\` WHERE \`slug\` = 'cultura');`)
}
