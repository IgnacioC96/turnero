import { httpError } from './http.js';
import { aMinutos, aHora, ahoraArgentina, diaSemana } from './tiempo.js';

const PASO_MIN = 30;

// db puede ser el pool o un client dentro de una transacción
export async function calcularDisponibilidad(db, fecha, servicioId) {
  const serv = await db.query(
    'SELECT duracion_min FROM servicios WHERE id = $1 AND activo',
    [servicioId]
  );
  if (serv.rowCount === 0) throw httpError(404, 'Servicio no encontrado');
  const duracion = serv.rows[0].duracion_min;

  const ahora = ahoraArgentina();
  if (fecha < ahora.fecha) return { duracion, slots: [] };

  const bloqueo = await db.query('SELECT 1 FROM bloqueos WHERE fecha = $1', [fecha]);
  if (bloqueo.rowCount > 0) return { duracion, slots: [] };

  const horarios = await db.query(
    'SELECT hora_inicio, hora_fin FROM horarios_atencion WHERE dia_semana = $1 ORDER BY hora_inicio',
    [diaSemana(fecha)]
  );

  const ocupados = (await db.query(
    `SELECT hora_inicio, hora_fin FROM turnos
     WHERE fecha = $1 AND estado <> 'cancelado'`,
    [fecha]
  )).rows.map((t) => ({ ini: aMinutos(t.hora_inicio), fin: aMinutos(t.hora_fin) }));

  const slots = [];
  for (const rango of horarios.rows) {
    const apertura = aMinutos(rango.hora_inicio);
    const cierre = aMinutos(rango.hora_fin);

    for (let ini = apertura; ini + duracion <= cierre; ini += PASO_MIN) {
      const fin = ini + duracion;

      if (fecha === ahora.fecha && ini <= ahora.minutos) continue;

      // Dos intervalos se pisan si uno empieza antes de que termine el otro y viceversa
      const seSuperpone = ocupados.some((t) => ini < t.fin && fin > t.ini);
      if (!seSuperpone) slots.push(aHora(ini));
    }
  }

  return { duracion, slots };
}