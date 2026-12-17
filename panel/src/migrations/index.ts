import * as migration_20261217_193439_inicial from './20261217_193439_inicial';
import * as migration_20261217_201127_fotos_vercel_blob from './20261217_201127_fotos_vercel_blob';

export const migrations = [
  {
    up: migration_20261217_193439_inicial.up,
    down: migration_20261217_193439_inicial.down,
    name: '20261217_193439_inicial',
  },
  {
    up: migration_20261217_201127_fotos_vercel_blob.up,
    down: migration_20261217_201127_fotos_vercel_blob.down,
    name: '20261217_201127_fotos_vercel_blob'
  },
];
