// Errores de datos que ambos repositorios (SQLite y DynamoDB) lanzan igual.
// El servicio los traduce a errores HTTP; el repositorio no sabe nada de HTTP.
export class CapacityError extends Error {
  constructor(available) {
    super('No hay cupos suficientes');
    this.available = Math.max(0, available);
  }
}
