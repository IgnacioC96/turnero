import { Router } from 'express';
import { pool } from '../db/pool.js';
import { ah } from '../utils/http.js';

const router = Router();

router.get('/', ah(async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, nombre, duracion_min, precio::float AS precio FROM servicios WHERE activo ORDER BY id'
  );
  res.json(rows);
}));

export default router;