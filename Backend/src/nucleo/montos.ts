/**
 * Convierte un DECIMAL(12,2) leído de SQL Server (mssql lo entrega como number)
 * al formato de la API: string con 2 decimales ("125.50").
 */
export function aMonto(valor: number | string): string {
  return Number(valor).toFixed(2);
}

/** Igual que aMonto, pero conserva null (descuento o cupón ausente). */
export function aMontoOpcional(valor: number | string | null | undefined): string | null {
  return valor === null || valor === undefined ? null : aMonto(valor);
}
