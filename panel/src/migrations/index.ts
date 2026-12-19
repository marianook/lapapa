import * as migration_20261218_194405_inicial from './20261218_194405_inicial';
import * as migration_20261219_214259_agregar_usuario from './20261219_214259_agregar_usuario';

export const migrations = [
  {
    up: migration_20261218_194405_inicial.up,
    down: migration_20261218_194405_inicial.down,
    name: '20261218_194405_inicial',
  },
  {
    up: migration_20261219_214259_agregar_usuario.up,
    down: migration_20261219_214259_agregar_usuario.down,
    name: '20261219_214259_agregar_usuario'
  },
];
