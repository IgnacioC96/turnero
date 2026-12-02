import { useEffect, useState } from 'react';
import AdminNav from '../../components/AdminNav.jsx';
import { useAdminApi } from '../../context/AuthContext.jsx';
import { formatFecha, hoyISO } from '../../api/client.js';

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const ORDEN = [1, 2, 3, 4, 5, 6, 0]; // mostramos de lunes a domingo

const semanaVacia = () =>
  Object.fromEntries(DIAS.map((_, i) => [i, { abierto: false, inicio: '09:00', fin: '18:00' }]));

export default function Configuracion() {
  const adminApi = useAdminApi();
  const [semana, setSemana] = useState(semanaVacia());
  const [bloqueos, setBloqueos] = useState([]);
  const [nuevoBloqueo, setNuevoBloqueo] = useState({ fecha: '', motivo: '' });
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const cargar = async () => {
    try {
      const [horarios, bloq] = await Promise.all([
        adminApi('/admin/horarios'),
        adminApi('/admin/bloqueos'),
      ]);
      const s = semanaVacia();
      for (const h of horarios) {
        s[h.dia_semana] = { abierto: true, inicio: h.hora_inicio, fin: h.hora_fin };
      }
      setSemana(s);
      setBloqueos(bloq);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => { cargar(); }, []);

  const cambiarDia = (dia, campo, valor) =>
    setSemana({ ...semana, [dia]: { ...semana[dia], [campo]: valor } });

  const guardarHorarios = async () => {
    setError('');
    setMensaje('');
    const body = ORDEN
      .filter((d) => semana[d].abierto)
      .map((d) => ({ dia_semana: d, hora_inicio: semana[d].inicio, hora_fin: semana[d].fin }));

    const invalido = body.find((h) => h.hora_fin <= h.hora_inicio);
    if (invalido) return setError(`${DIAS[invalido.dia_semana]}: la hora de cierre debe ser mayor a la de apertura`);

    try {
      await adminApi('/admin/horarios', { method: 'PUT', body });
      setMensaje('Horarios guardados');
    } catch (err) {
      setError(err.message);
    }
  };

  const agregarBloqueo = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      const r = await adminApi('/admin/bloqueos', { method: 'POST', body: nuevoBloqueo });
      setMensaje(
        r.turnosAfectados > 0
          ? `Día bloqueado. Ojo: ya hay ${r.turnosAfectados} turno(s) reservados ese día, revisalos en la agenda.`
          : 'Día bloqueado'
      );
      setNuevoBloqueo({ fecha: '', motivo: '' });
      cargar();
    } catch (err) {
      setError(err.message);
    }
  };

  const borrarBloqueo = async (id) => {
    setError('');
    try {
      await adminApi(`/admin/bloqueos/${id}`, { method: 'DELETE' });
      setBloqueos(bloqueos.filter((b) => b.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <AdminNav />
      <h2>Configuración</h2>

      {error && <p className="error">{error}</p>}
      {mensaje && <p className="exito">{mensaje}</p>}

      <section className="card seccion">
        <h3>Horario de atención</h3>
        {ORDEN.map((d) => (
          <div key={d} className="dia-fila">
            <label className="dia-check">
              <input type="checkbox" checked={semana[d].abierto}
                onChange={(e) => cambiarDia(d, 'abierto', e.target.checked)} />
              {DIAS[d]}
            </label>
            {semana[d].abierto ? (
              <div className="dia-horas">
                <input type="time" step={1800} value={semana[d].inicio}
                  onChange={(e) => cambiarDia(d, 'inicio', e.target.value)} />
                <span>a</span>
                <input type="time" step={1800} value={semana[d].fin}
                  onChange={(e) => cambiarDia(d, 'fin', e.target.value)} />
              </div>
            ) : (
              <span className="muted">Cerrado</span>
            )}
          </div>
        ))}
        <button className="btn" onClick={guardarHorarios}>Guardar horarios</button>
      </section>

      <section className="card seccion">
        <h3>Días bloqueados</h3>
        <p className="muted">Feriados, vacaciones o días sin atención.</p>

        <form className="toolbar" onSubmit={agregarBloqueo}>
          <input type="date" required min={hoyISO()} value={nuevoBloqueo.fecha}
            onChange={(e) => setNuevoBloqueo({ ...nuevoBloqueo, fecha: e.target.value })} />
          <input placeholder="Motivo (opcional)" value={nuevoBloqueo.motivo}
            onChange={(e) => setNuevoBloqueo({ ...nuevoBloqueo, motivo: e.target.value })} />
          <button className="btn btn-xs">Bloquear día</button>
        </form>

        {bloqueos.length === 0 ? (
          <p className="muted">No hay días bloqueados.</p>
        ) : (
          <ul className="lista-bloqueos">
            {bloqueos.map((b) => (
              <li key={b.id}>
                <span className="capitalizar">
                  <strong>{formatFecha(b.fecha)}</strong>{b.motivo && ` · ${b.motivo}`}
                </span>
                <button className="btn btn-secundario btn-xs" onClick={() => borrarBloqueo(b.id)}>
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}