import * as migration_20261217_193439_inicial from './20261217_193439_inicial';
import * as migration_20261217_201127_fotos_vercel_blob from './20261217_201127_fotos_vercel_blob';
import * as migration_20261217_210008_publicidades_y_revision from './20261217_210008_publicidades_y_revision';

export const migrations = [
  {
    up: migration_20261217_193439_inicial.up,
    down: migration_20261217_193439_inicial.down,
    name: '20261217_193439_inicial',
  },
  {
    up: migration_20261217_201127_fotos_vercel_blob.up,
    down: migration_20261217_201127_fotos_vercel_blob.down,
    name: '20261217_201127_fotos_vercel_blob',
  },
  {
    up: migration_20261217_210008_publicidades_y_revision.up,
    down: migration_20261217_210008_publicidades_y_revision.down,
    name: '20261217_210008_publicidades_y_revision'
  },
];
