import { Router } from 'express';
import { pool } from '../db/pool.js';
import { ah, httpError } from '../utils/http.js';
import { esFechaValida, ahoraArgentina } from '../utils/tiempo.js';
import { requireAuth } from '../middlewares/auth.js';

const router = Router();
router.use(requireAuth); // todas las rutas de abajo requieren token

const ESTADOS = ['pendiente', 'confirmado', 'cancelado'];
const HORA_RE = /^\d{2}:\d{2}$/;

/* ---------- TURNOS ---------- */

// GET /api/admin/turnos?fecha=2026-12-02&estado=pendiente
router.get('/turnos', ah(async (req, res) => {
  const fecha = req.query.fecha || ahoraArgentina().fecha;
  if (!esFechaValida(fecha)) throw httpError(400, 'Fecha inválida');

  const params = [fecha];
  let filtroEstado = '';
  if (req.query.estado) {
    if (!ESTADOS.includes(req.query.estado)) throw httpError(400, 'Estado inválido');
    params.push(req.query.estado);
    filtroEstado = 'AND t.estado = $2';
  }

  const { rows } = await pool.query(
    `SELECT t.id, t.codigo, s.nombre AS servicio, t.fecha,
            to_char(t.hora_inicio, 'HH24:MI') AS hora_inicio,
            to_char(t.hora_fin, 'HH24:MI') AS hora_fin,
            t.cliente_nombre, t.cliente_telefono, t.cliente_email, t.estado
     FROM turnos t JOIN servicios s ON s.id = t.servicio_id
     WHERE t.fecha = $1 ${filtroEstado}
     ORDER BY t.hora_inicio`,
    params
  );
  res.json(rows);
}));

// PATCH /api/admin/turnos/:id  { estado }
router.patch('/turnos/:id', ah(async (req, res) => {
  const { estado } = req.body;
  if (!ESTADOS.includes(estado)) throw httpError(400, 'Estado inválido');

  const actual = await pool.query('SELECT estado FROM turnos WHERE id = $1', [req.params.id]);
  if (actual.rowCount === 0) throw httpError(404, 'Turno no encontrado');
  // Reactivar un cancelado podría pisar otro turno que ya ocupó ese horario
  if (actual.rows[0].estado === 'cancelado') throw httpError(400, 'Un turno cancelado no se puede reactivar');

  await pool.query('UPDATE turnos SET estado = $1 WHERE id = $2', [estado, req.params.id]);
  res.json({ id: Number(req.params.id), estado });
}));

/* ---------- SERVICIOS ---------- */

function validarServicio({ nombre, duracion_min, precio }) {
  if (!nombre || nombre.trim().length < 2) throw httpError(400, 'Nombre requerido');
  if (!Number.isInteger(duracion_min) || duracion_min <= 0 || duracion_min % 30 !== 0) {
    throw httpError(400, 'La duración debe ser múltiplo de 30 minutos');
  }
  if (typeof precio !== 'number' || precio < 0) throw httpError(400, 'Precio inválido');
}

router.get('/servicios', ah(async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, nombre, duracion_min, precio::float AS precio, activo FROM servicios ORDER BY id'
  );
  res.json(rows);
}));

router.post('/servicios', ah(async (req, res) => {
  validarServicio(req.body);
  const { nombre, duracion_min, precio } = req.body;
  const { rows } = await pool.query(
    `INSERT INTO servicios (nombre, duracion_min, precio) VALUES ($1, $2, $3)
     RETURNING id, nombre, duracion_min, precio::float AS precio, activo`,
    [nombre.trim(), duracion_min, precio]
  );
  res.status(201).json(rows[0]);
}));

router.put('/servicios/:id', ah(async (req, res) => {
  validarServicio(req.body);
  const { nombre, duracion_min, precio, activo = true } = req.body;
  const { rows } = await pool.query(
    `UPDATE servicios SET nombre = $1, duracion_min = $2, precio = $3, activo = $4
     WHERE id = $5
     RETURNING id, nombre, duracion_min, precio::float AS precio, activo`,
    [nombre.trim(), duracion_min, precio, Boolean(activo), req.params.id]
  );
  if (rows.length === 0) throw httpError(404, 'Servicio no encontrado');
  res.json(rows[0]);
}));

// Borrado lógico: los turnos viejos siguen apuntando al servicio
router.delete('/servicios/:id', ah(async (req, res) => {
  const { rowCount } = await pool.query('UPDATE servicios SET activo = false WHERE id = $1', [req.params.id]);
  if (rowCount === 0) throw httpError(404, 'Servicio no encontrado');
  res.status(204).end();
}));

/* ---------- HORARIOS DE ATENCIÓN ---------- */

router.get('/horarios', ah(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, dia_semana,
            to_char(hora_inicio, 'HH24:MI') AS hora_inicio,
            to_char(hora_fin, 'HH24:MI') AS hora_fin
     FROM horarios_atencion ORDER BY dia_semana, hora_inicio`
  );
  res.json(rows);
}));

// PUT /api/admin/horarios  [{ dia_semana, hora_inicio, hora_fin }, ...]  -> reemplaza toda la semana
router.put('/horarios', ah(async (req, res) => {
  const horarios = req.body;
  if (!Array.isArray(horarios)) throw httpError(400, 'Se espera un array de horarios');

  for (const h of horarios) {
    if (!Number.isInteger(h.dia_semana) || h.dia_semana < 0 || h.dia_semana > 6) throw httpError(400, 'dia_semana inválido');
    if (!HORA_RE.test(h.hora_inicio) || !HORA_RE.test(h.hora_fin)) throw httpError(400, 'Hora inválida (HH:MM)');
    if (h.hora_fin <= h.hora_inicio) throw httpError(400, 'hora_fin debe ser mayor a hora_inicio');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM horarios_atencion');
    for (const h of horarios) {
      await client.query(
        'INSERT INTO horarios_atencion (dia_semana, hora_inicio, hora_fin) VALUES ($1, $2, $3)',
        [h.dia_semana, h.hora_inicio, h.hora_fin]
      );
    }
    await client.query('COMMIT');
    res.json({ ok: true, cantidad: horarios.length });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}));

/* ---------- BLOQUEOS ---------- */

router.get('/bloqueos', ah(async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, fecha, motivo FROM bloqueos WHERE fecha >= $1 ORDER BY fecha',
    [ahoraArgentina().fecha]
  );
  res.json(rows);
}));

router.post('/bloqueos', ah(async (req, res) => {
  const { fecha, motivo } = req.body;
  if (!esFechaValida(fecha)) throw httpError(400, 'Fecha inválida');

  try {
    const { rows } = await pool.query(
      'INSERT INTO bloqueos (fecha, motivo) VALUES ($1, $2) RETURNING id, fecha, motivo',
      [fecha, motivo || null]
    );
    // Aviso: puede haber turnos ya reservados ese día
    const afectados = await pool.query(
      `SELECT COUNT(*)::int AS n FROM turnos WHERE fecha = $1 AND estado <> 'cancelado'`,
      [fecha]
    );
    res.status(201).json({ ...rows[0], turnosAfectados: afectados.rows[0].n });
  } catch (err) {
    if (err.code === '23505') throw httpError(409, 'Esa fecha ya está bloqueada');
    throw err;
  }
}));

router.delete('/bloqueos/:id', ah(async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM bloqueos WHERE id = $1', [req.params.id]);
  if (rowCount === 0) throw httpError(404, 'Bloqueo no encontrado');
  res.status(204).end();
}));

export default router;