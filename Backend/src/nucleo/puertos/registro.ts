/** Registro de eventos de la aplicación (el logger de pino lo cumple tal cual). */
export interface Registro {
  error(datos: object, mensaje?: string): void;
  warn(datos: object, mensaje?: string): void;
  info(datos: object, mensaje?: string): void;
  debug(datos: object, mensaje?: string): void;
}
