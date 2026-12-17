import * as migration_20261217_193439_inicial from './20261217_193439_inicial';

export const migrations = [
  {
    up: migration_20261217_193439_inicial.up,
    down: migration_20261217_193439_inicial.down,
    name: '20261217_193439_inicial'
  },
];
