import * as migration_20261218_194405_inicial from './20261218_194405_inicial';

export const migrations = [
  {
    up: migration_20261218_194405_inicial.up,
    down: migration_20261218_194405_inicial.down,
    name: '20261218_194405_inicial'
  },
];
