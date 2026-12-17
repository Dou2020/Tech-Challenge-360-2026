export const TAMANO_PAGINA_MAXIMO = 100;

export interface Paginacion {
  page: number;
  pageSize: number;
  /** `campo:asc` o `campo:desc`, ya validado contra la lista blanca del endpoint. */
  sort: string;
}

export interface RespuestaPaginada<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
