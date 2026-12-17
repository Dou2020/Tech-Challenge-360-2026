import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/*
 * Prueba de arquitectura (regla de dependencias de Clean Architecture + Vertical Slice).
 * No tiene espejo en src/: revisa los imports de todo src/ y falla con `origen → destino: regla`.
 * Las reglas están en Backend/README.md → "Responsabilidad de cada capa".
 */

const RAIZ_SRC = fileURLToPath(new URL('../../src/', import.meta.url));

/** Paquetes de entrada/salida o de un framework: el núcleo y los casos de uso no los conocen. */
const PAQUETES_DE_INFRAESTRUCTURA = new Set([
  'argon2',
  'cookie-parser',
  'cors',
  'express',
  'express-rate-limit',
  'helmet',
  'jsonwebtoken',
  'mssql',
  'multer',
  'nodemailer',
  'pino',
  'pino-http',
  'rate-limit-redis',
  'redis',
  'swagger-ui-express',
  'yaml',
  'zod',
]);

type Capa =
  | 'raiz' // app.ts, server.ts, contenedor.ts
  | 'config'
  | 'nucleo'
  | 'infraestructura'
  | 'http'
  | 'modules' // módulos aún sin migrar: no se revisan
  | 'caso' // features/**/*.caso.ts
  | 'dominio' // features/**/compartido/* sin sufijo de capa: tipos y políticas puras
  | 'presentacion' // *.endpoint.ts, *.schema.ts, *.job.ts
  | 'adaptador' // *.sp.ts, *.redis.ts
  | 'composicion' // *.modulo.ts
  | 'otro';

interface Clasificacion {
  capa: Capa;
  /** Nombre de la feature para los archivos de features/. */
  feature?: string;
}

function clasificar(ruta: string): Clasificacion {
  if (['app.ts', 'server.ts', 'contenedor.ts'].includes(ruta)) return { capa: 'raiz' };
  const [primera, segunda] = ruta.split('/');
  if (primera === 'features' && segunda !== undefined) {
    const nombre = path.posix.basename(ruta);
    const feature = segunda;
    if (nombre.endsWith('.caso.ts')) return { capa: 'caso', feature };
    if (/\.(endpoint|schema|job)\.ts$/.test(nombre)) return { capa: 'presentacion', feature };
    if (/\.(sp|redis)\.ts$/.test(nombre)) return { capa: 'adaptador', feature };
    if (nombre.endsWith('.modulo.ts')) return { capa: 'composicion', feature };
    return { capa: 'dominio', feature };
  }
  const capas: Record<string, Capa> = {
    config: 'config',
    nucleo: 'nucleo',
    infraestructura: 'infraestructura',
    http: 'http',
    modules: 'modules',
  };
  return { capa: capas[primera ?? ''] ?? 'otro' };
}

/** Un import ya resuelto: a un archivo de src/ (`ruta`) o a un paquete (`paquete`). */
interface Importacion {
  ruta?: string;
  paquete?: string;
  soloTipos: boolean;
}

interface ArchivoAnalizado {
  ruta: string;
  importaciones: Importacion[];
}

/** Capas de src/ que cada capa no puede importar. */
const PROHIBIDAS: Record<Capa, Capa[]> = {
  raiz: [],
  modules: [],
  otro: [],
  config: [
    'raiz',
    'nucleo',
    'infraestructura',
    'http',
    'modules',
    'caso',
    'dominio',
    'presentacion',
    'adaptador',
    'composicion',
  ],
  nucleo: [
    'raiz',
    'config',
    'infraestructura',
    'http',
    'modules',
    'caso',
    'dominio',
    'presentacion',
    'adaptador',
    'composicion',
  ],
  dominio: [
    'raiz',
    'config',
    'infraestructura',
    'http',
    'modules',
    'caso',
    'presentacion',
    'adaptador',
    'composicion',
  ],
  caso: [
    'raiz',
    'config',
    'infraestructura',
    'http',
    'modules',
    'presentacion',
    'adaptador',
    'composicion',
  ],
  presentacion: ['raiz', 'infraestructura', 'modules', 'adaptador', 'composicion'],
  adaptador: ['raiz', 'http', 'modules', 'presentacion', 'composicion'],
  composicion: ['raiz', 'modules'],
  infraestructura: [
    'raiz',
    'http',
    'modules',
    'caso',
    'dominio',
    'presentacion',
    'adaptador',
    'composicion',
  ],
  http: ['raiz', 'modules', 'caso', 'dominio', 'presentacion', 'adaptador', 'composicion'],
};

/** Paquetes prohibidos por capa (además de los de PROHIBIDAS). */
function paqueteProhibido(capa: Capa, paquete: string): boolean {
  if (capa === 'nucleo' || capa === 'dominio' || capa === 'caso') {
    return PAQUETES_DE_INFRAESTRUCTURA.has(paquete);
  }
  if (capa === 'presentacion') return paquete === 'mssql' || paquete === 'redis';
  if (capa === 'adaptador' || capa === 'infraestructura') return paquete === 'express';
  return false;
}

/** Devuelve una línea por cada import que rompe la regla de dependencias. */
function violaciones(archivos: ArchivoAnalizado[]): string[] {
  const salida: string[] = [];
  for (const { ruta, importaciones } of archivos) {
    const origen = clasificar(ruta);
    if (origen.capa === 'modules' || origen.capa === 'raiz') continue;
    for (const imp of importaciones) {
      if (imp.paquete !== undefined) {
        if (paqueteProhibido(origen.capa, imp.paquete)) {
          salida.push(`${ruta} → ${imp.paquete}: ${origen.capa} no usa ese paquete`);
        }
        continue;
      }
      const destino = clasificar(imp.ruta!);
      if (PROHIBIDAS[origen.capa].includes(destino.capa)) {
        salida.push(`${ruta} → ${imp.ruta}: ${origen.capa} no importa ${destino.capa}`);
        continue;
      }
      if (origen.feature !== undefined && destino.feature !== undefined) {
        if (origen.feature !== destino.feature) {
          salida.push(
            `${ruta} → ${imp.ruta}: una feature no importa otra (usa un puerto y el contenedor)`,
          );
          continue;
        }
      }
      if (origen.capa === 'presentacion' && destino.capa === 'caso' && !imp.soloTipos) {
        salida.push(
          `${ruta} → ${imp.ruta}: el endpoint recibe el caso de uso, solo importa su tipo`,
        );
      }
    }
  }
  return salida;
}

// --- Lectura de src/ ---

function listar(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) return listar(ruta);
    return e.name.endsWith('.ts') ? [ruta] : [];
  });
}

const relativa = (absoluta: string) => path.relative(RAIZ_SRC, absoluta).split(path.sep).join('/');

function resolver(desde: string, especificador: string, existentes: Set<string>): string {
  const base = path.resolve(path.dirname(desde), especificador).replace(/\.js$/, '');
  const candidato = [`${base}.ts`, `${base}.d.ts`].find((c) => existentes.has(c));
  return relativa(candidato ?? `${base}.ts`);
}

function nombrePaquete(especificador: string): string {
  const partes = especificador.split('/');
  return especificador.startsWith('@') ? partes.slice(0, 2).join('/') : partes[0]!;
}

function analizar(absoluta: string, existentes: Set<string>): ArchivoAnalizado {
  const fuente = ts.createSourceFile(
    absoluta,
    readFileSync(absoluta, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  const importaciones: Importacion[] = [];

  function registrar(especificador: string, soloTipos: boolean): void {
    if (especificador.startsWith('node:')) return;
    if (especificador.startsWith('.')) {
      importaciones.push({ ruta: resolver(absoluta, especificador, existentes), soloTipos });
    } else {
      importaciones.push({ paquete: nombrePaquete(especificador), soloTipos });
    }
  }

  function visitar(nodo: ts.Node): void {
    if (ts.isImportDeclaration(nodo) && ts.isStringLiteral(nodo.moduleSpecifier)) {
      const clausula = nodo.importClause;
      const nombrados = clausula?.namedBindings;
      const todosTipos =
        clausula !== undefined &&
        (clausula.isTypeOnly ||
          (clausula.name === undefined &&
            nombrados !== undefined &&
            ts.isNamedImports(nombrados) &&
            nombrados.elements.length > 0 &&
            nombrados.elements.every((el) => el.isTypeOnly)));
      registrar(nodo.moduleSpecifier.text, todosTipos);
    } else if (
      ts.isExportDeclaration(nodo) &&
      nodo.moduleSpecifier !== undefined &&
      ts.isStringLiteral(nodo.moduleSpecifier)
    ) {
      registrar(nodo.moduleSpecifier.text, nodo.isTypeOnly);
    } else if (
      ts.isCallExpression(nodo) &&
      nodo.expression.kind === ts.SyntaxKind.ImportKeyword &&
      nodo.arguments[0] !== undefined &&
      ts.isStringLiteral(nodo.arguments[0])
    ) {
      registrar(nodo.arguments[0].text, false);
    }
    ts.forEachChild(nodo, visitar);
  }
  visitar(fuente);
  return { ruta: relativa(absoluta), importaciones };
}

function analizarSrc(): ArchivoAnalizado[] {
  const archivos = listar(RAIZ_SRC);
  const existentes = new Set(archivos);
  return archivos.map((a) => analizar(a, existentes));
}

// --- Casos ---

describe('violaciones (reglas de la prueba de arquitectura)', () => {
  it('detecta un caso de uso que importa un adaptador o un paquete de infraestructura', () => {
    // Arrange
    const archivos: ArchivoAnalizado[] = [
      {
        ruta: 'features/pedidos/cancelar-pedido/cancelarPedido.caso.ts',
        importaciones: [
          { ruta: 'features/pedidos/cancelar-pedido/cancelarPedido.sp.ts', soloTipos: false },
          { paquete: 'mssql', soloTipos: false },
          { ruta: 'nucleo/errores/AppError.ts', soloTipos: false },
        ],
      },
    ];

    // Act
    const resultado = violaciones(archivos);

    // Assert
    expect(resultado).toEqual([
      'features/pedidos/cancelar-pedido/cancelarPedido.caso.ts → features/pedidos/cancelar-pedido/cancelarPedido.sp.ts: caso no importa adaptador',
      'features/pedidos/cancelar-pedido/cancelarPedido.caso.ts → mssql: caso no usa ese paquete',
    ]);
  });

  it('detecta una feature que importa otra y un endpoint que importa el caso como valor', () => {
    // Arrange
    const archivos: ArchivoAnalizado[] = [
      {
        ruta: 'features/usuarios/crear-usuario/crearUsuario.caso.ts',
        importaciones: [{ ruta: 'features/auth/compartido/usuario.tipos.ts', soloTipos: true }],
      },
      {
        ruta: 'features/pedidos/cancelar-pedido/cancelarPedido.endpoint.ts',
        importaciones: [
          { ruta: 'features/pedidos/cancelar-pedido/cancelarPedido.caso.ts', soloTipos: false },
        ],
      },
    ];

    // Act
    const resultado = violaciones(archivos);

    // Assert
    expect(resultado).toEqual([
      'features/usuarios/crear-usuario/crearUsuario.caso.ts → features/auth/compartido/usuario.tipos.ts: una feature no importa otra (usa un puerto y el contenedor)',
      'features/pedidos/cancelar-pedido/cancelarPedido.endpoint.ts → features/pedidos/cancelar-pedido/cancelarPedido.caso.ts: el endpoint recibe el caso de uso, solo importa su tipo',
    ]);
  });

  it('detecta el núcleo importando infraestructura o un framework', () => {
    // Arrange
    const archivos: ArchivoAnalizado[] = [
      {
        ruta: 'nucleo/fechas.ts',
        importaciones: [
          { paquete: 'zod', soloTipos: false },
          { ruta: 'infraestructura/sqlserver/executeSp.ts', soloTipos: true },
        ],
      },
    ];

    // Act
    const resultado = violaciones(archivos);

    // Assert
    expect(resultado).toEqual([
      'nucleo/fechas.ts → zod: nucleo no usa ese paquete',
      'nucleo/fechas.ts → infraestructura/sqlserver/executeSp.ts: nucleo no importa infraestructura',
    ]);
  });

  it('acepta las dependencias permitidas de cada capa', () => {
    // Arrange
    const archivos: ArchivoAnalizado[] = [
      {
        ruta: 'features/pedidos/cancelar-pedido/cancelarPedido.endpoint.ts',
        importaciones: [
          { paquete: 'express', soloTipos: true },
          { ruta: 'http/middlewares/validate.ts', soloTipos: false },
          { ruta: 'features/pedidos/cancelar-pedido/cancelarPedido.caso.ts', soloTipos: true },
          { ruta: 'features/pedidos/compartido/pedido.schema.ts', soloTipos: false },
        ],
      },
      {
        ruta: 'features/pedidos/cancelar-pedido/cancelarPedido.sp.ts',
        importaciones: [
          { paquete: 'mssql', soloTipos: false },
          { ruta: 'infraestructura/sqlserver/executeSp.ts', soloTipos: false },
          { ruta: 'features/pedidos/compartido/pedido.sp.ts', soloTipos: false },
        ],
      },
      {
        ruta: 'features/pedidos/pedidos.modulo.ts',
        importaciones: [
          { ruta: 'features/pedidos/cancelar-pedido/cancelarPedido.sp.ts', soloTipos: false },
          { ruta: 'http/comun.ts', soloTipos: true },
        ],
      },
    ];

    // Act
    const resultado = violaciones(archivos);

    // Assert
    expect(resultado).toEqual([]);
  });
});

describe('src/ cumple la regla de dependencias', () => {
  it('ningún import de src/ rompe las reglas de capa', () => {
    // Arrange
    const archivos = analizarSrc();

    // Act
    const resultado = violaciones(archivos);

    // Assert
    expect(resultado).toEqual([]);
  });
});
