// Valida body, query y params con esquemas de Zod (equivale a los Form Requests de Laravel).
// Los datos ya validados y convertidos quedan en req.validated.
import { HttpError } from '../utils/httpError.js';

export const validate = (schemas) => (req, res, next) => {
  req.validated = {};
  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        campo: issue.path.join('.') || part,
        mensaje: issue.message,
      }));
      throw new HttpError(400, 'Datos inválidos', details);
    }
    req.validated[part] = result.data;
  }
  next();
};
