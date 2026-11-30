import { Router } from 'express';
import { pool } from '../db/pool.js';
import { ah, httpError } from '../utils/http.js';
import { esFechaValida } from '../utils/tiempo.js';
import { calcularDisponibilidad } from '../utils/slots.js';

const router = Router();

// GET /api/disponibilidad?fecha=2026-12-02&servicioId=1
router.get('/', ah(async (req, res) => {
  const { fecha, servicioId } = req.query;
  if (!esFechaValida(fecha)) throw httpError(400, 'Fecha inválida (formato YYYY-MM-DD)');
  if (!Number.isInteger(Number(servicioId))) throw httpError(400, 'servicioId inválido');

  const { slots } = await calcularDisponibilidad(pool, fecha, Number(servicioId));
  res.json({ fecha, slots });
}));

export default router;