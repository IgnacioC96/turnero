import { Router } from 'express';
import { randomInt } from 'crypto';
import { pool } from '../db/pool.js';
import { ah, httpError } from '../utils/http.js';
import { aMinutos, aHora, esFechaValida, ahoraArgentina } from '../utils/tiempo.js';
import { calcularDisponibilidad } from '../utils/slots.js';

const router = Router();

const CARACTERES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I para no confundir
const generarCodigo = () =>
  Array.from({ length: 6 }, () => CARACTERES[randomInt(CARACTERES.length)]).join('');

const CAMPOS_TURNO = `
  t.codigo, s.nombre AS servicio, t.fecha,
  to_char(t.hora_inicio, 'HH24:MI') AS hora_inicio,
  to_char(t.hora_fin, 'HH24:MI') AS hora_fin,
  t.cliente_nombre, t.cliente_telefono, t.cliente_email, t.estado`;

// POST /api/turnos -> crear reserva
router.post('/', ah(async (req, res) => {
  const { servicioId, fecha, hora, nombre, telefono, email } = req.body;

  if (!Number.isInteger(Number(servicioId))) throw httpError(400, 'servicioId inválido');
  if (!esFechaValida(fecha)) throw httpError(400, 'Fecha inválida');
  if (!/^\d{2}:\d{2}$/.test(hora || '')) throw httpError(400, 'Hora inválida (HH:MM)');
  if (!nombre || nombre.trim().length < 2) throw httpError(400, 'Nombre requerido');
  if (!telefono || telefono.trim().length < 6) throw httpError(400, 'Teléfono requerido');
  if (email && !/^\S+@\S+\.\S+$/.test(email)) throw httpError(400, 'Email inválido');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Bloqueo por fecha: si dos personas reservan el mismo día al mismo tiempo,
    // la segunda espera a que termine la primera, y recién ahí recalcula.
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [fecha]);

    const { duracion, slots } = await calcularDisponibilidad(client, fecha, Number(servicioId));
    if (!slots.includes(hora)) throw httpError(409, 'Ese horario ya no está disponible');

    const horaFin = aHora(aMinutos(hora) + duracion);
    const codigo = generarCodigo();

    await client.query(
      `INSERT INTO turnos (codigo, servicio_id, fecha, hora_inicio, hora_fin,
                           cliente_nombre, cliente_telefono, cliente_email)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [codigo, servicioId, fecha, hora, horaFin, nombre.trim(), telefono.trim(), email || null]
    );

    const { rows } = await client.query(
      `SELECT ${CAMPOS_TURNO} FROM turnos t JOIN servicios s ON s.id = t.servicio_id
       WHERE t.codigo = $1`,
      [codigo]
    );

    await client.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}));

// GET /api/turnos/:codigo -> consultar
router.get('/:codigo', ah(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${CAMPOS_TURNO} FROM turnos t JOIN servicios s ON s.id = t.servicio_id
     WHERE t.codigo = $1`,
    [req.params.codigo.toUpperCase()]
  );
  if (rows.length === 0) throw httpError(404, 'Turno no encontrado');
  res.json(rows[0]);
}));

// PATCH /api/turnos/:codigo/cancelar
router.patch('/:codigo/cancelar', ah(async (req, res) => {
  const codigo = req.params.codigo.toUpperCase();
  const { rows } = await pool.query('SELECT estado, fecha FROM turnos WHERE codigo = $1', [codigo]);

  if (rows.length === 0) throw httpError(404, 'Turno no encontrado');
  if (rows[0].estado === 'cancelado') throw httpError(400, 'El turno ya estaba cancelado');
  if (rows[0].fecha < ahoraArgentina().fecha) throw httpError(400, 'No se puede cancelar un turno pasado');

  await pool.query(`UPDATE turnos SET estado = 'cancelado' WHERE codigo = $1`, [codigo]);
  res.json({ codigo, estado: 'cancelado' });
}));

export default router;