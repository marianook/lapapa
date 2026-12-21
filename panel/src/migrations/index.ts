import * as migration_20261218_194405_inicial from './20261218_194405_inicial';
import * as migration_20261219_214259_agregar_usuario from './20261219_214259_agregar_usuario';
import * as migration_20261220_000023_columna_derecha from './20261220_000023_columna_derecha';
import * as migration_20261220_120000_secciones_locales_opinion from './20261220_120000_secciones_locales_opinion';
import * as migration_20261220_130000_borrar_economia_cultura from './20261220_130000_borrar_economia_cultura';
import * as migration_20261221_164005_archivos from './20261221_164005_archivos';

export const migrations = [
  {
    up: migration_20261218_194405_inicial.up,
    down: migration_20261218_194405_inicial.down,
    name: '20261218_194405_inicial',
  },
  {
    up: migration_20261219_214259_agregar_usuario.up,
    down: migration_20261219_214259_agregar_usuario.down,
    name: '20261219_214259_agregar_usuario',
  },
  {
    up: migration_20261220_000023_columna_derecha.up,
    down: migration_20261220_000023_columna_derecha.down,
    name: '20261220_000023_columna_derecha',
  },
  {
    up: migration_20261220_120000_secciones_locales_opinion.up,
    down: migration_20261220_120000_secciones_locales_opinion.down,
    name: '20261220_120000_secciones_locales_opinion',
  },
  {
    up: migration_20261220_130000_borrar_economia_cultura.up,
    down: migration_20261220_130000_borrar_economia_cultura.down,
    name: '20261220_130000_borrar_economia_cultura',
  },
  {
    up: migration_20261221_164005_archivos.up,
    down: migration_20261221_164005_archivos.down,
    name: '20261221_164005_archivos'
  },
];
