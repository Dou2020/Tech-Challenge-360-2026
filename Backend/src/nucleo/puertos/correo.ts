export interface MensajeCorreo {
  para: string;
  asunto: string;
  texto: string;
  html: string;
}

export interface Correo {
  /** Espera la entrega al servidor SMTP; lanza si falla. */
  enviar(mensaje: MensajeCorreo): Promise<void>;
  /** No espera: un fallo solo se registra en el log. */
  enviarEnSegundoPlano(mensaje: MensajeCorreo): void;
}
