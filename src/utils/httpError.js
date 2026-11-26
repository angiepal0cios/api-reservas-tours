// Error con código HTTP. Los servicios lo lanzan y el errorHandler lo convierte en respuesta JSON.
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
