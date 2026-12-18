// esta versión no sirve en producción en Vercel (serverless, no persiste entre invocaciones)
//  y el siguiente paso sería Upstash Redis. Para local no hace falta, pero para producción sí.
//  Se deja aquí como ejemplo de cómo se podría hacer un rate limit simple sin Redis.

const intentos = new Map<string, { count: number; desde: number }>();

const LIMITE = 5; // máximo de análisis
const VENTANA_MS = 60 * 60 * 1000; // por hora

export function puedeAnalizar(ip: string): boolean {
  const ahora = Date.now();
  const registro = intentos.get(ip);

  if (!registro || ahora - registro.desde > VENTANA_MS) {
    intentos.set(ip, { count: 1, desde: ahora });
    return true;
  }

  if (registro.count >= LIMITE) {
    return false;
  }

  registro.count++;
  return true;
}
