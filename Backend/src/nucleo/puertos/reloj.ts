/** Hora actual; se inyecta para que los casos de uso sean deterministas en las pruebas. */
export interface Reloj {
  ahora(): Date;
}
