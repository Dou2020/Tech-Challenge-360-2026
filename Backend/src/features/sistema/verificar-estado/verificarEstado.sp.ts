import { executeSp } from '../../../infraestructura/sqlserver/executeSp.js';
import type { PuertosVerificarEstado } from './verificarEstado.caso.js';

interface FilaConexion {
  BaseDatos: string;
  FechaServidor: Date;
}

/** Comprueba SQL Server con SP_Sistema_VerificarConexion; lanza si no responde. */
export const sqlServerSalud: PuertosVerificarEstado['sqlServer'] = {
  async verificar(): Promise<FilaConexion | undefined> {
    const { filas } = await executeSp<FilaConexion>('SP_Sistema_VerificarConexion');
    return filas[0];
  },
};
