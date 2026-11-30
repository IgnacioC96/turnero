export function httpError(status, mensaje) {
  const err = new Error(mensaje);
  err.status = status;
  return err;
}

export const ah = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);