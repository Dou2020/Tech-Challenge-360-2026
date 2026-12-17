/** Grupos de caché que se invalidan juntos incrementando su versión. */
export type NamespaceCache = 'reportes' | 'catalogo';

export interface ResultadoCache<T> {
  valor: T;
  /** true si vino de la caché (X-Cache: HIT). */
  hit: boolean;
}

/**
 * Caché cache-aside, fail-open: si falla, se lee de la base y el error solo se registra.
 * Nunca guarda existencias ni datos que deban ser exactos al momento.
 */
export interface Cache {
  /** Devuelve el valor guardado o lo carga con `cargar` y lo guarda por `ttlSegundos`. */
  getOrSet<T>(
    clave: string,
    ttlSegundos: number,
    cargar: () => Promise<T>,
  ): Promise<ResultadoCache<T>>;
  /** Clave dentro de un namespace versionado (cambia al invalidar el namespace). */
  claveVersionada(namespace: NamespaceCache, resto: string): Promise<string>;
  /** Invalida un namespace completo. Llamar después de que el SP confirmó. */
  invalidar(namespace: NamespaceCache): Promise<void>;
  /** Borra claves puntuales (usuario, configuración). */
  borrar(...claves: string[]): Promise<void>;
}
