import { useEffect, useState } from 'react';
import AdminNav from '../../components/AdminNav.jsx';
import { useAdminApi } from '../../context/AuthContext.jsx';
import { formatFecha, hoyISO } from '../../api/client.js';

export default function Agenda() {
  const adminApi = useAdminApi();
  const [fecha, setFecha] = useState(hoyISO());
  const [estado, setEstado] = useState('');
  const [turnos, setTurnos] = useState([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const cargar = async () => {
    setError('');
    setCargando(true);
    try {
      const q = `fecha=${fecha}${estado ? `&estado=${estado}` : ''}`;
      setTurnos(await adminApi(`/admin/turnos?${q}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, [fecha, estado]);

  const moverDia = (dias) => {
    const d = new Date(`${fecha}T00:00:00`);
    d.setDate(d.getDate() + dias);
    setFecha(d.toLocaleDateString('en-CA'));
  };

  const cambiarEstado = async (id, nuevo) => {
    if (nuevo === 'cancelado' && !window.confirm('¿Cancelar este turno?')) return;
    try {
      await adminApi(`/admin/turnos/${id}`, { method: 'PATCH', body: { estado: nuevo } });
      setTurnos(turnos.map((t) => (t.id === id ? { ...t, estado: nuevo } : t)));
    } catch (err) {
      setError(err.message);
    }
  };

  const activos = turnos.filter((t) => t.estado !== 'cancelado').length;

  return (
    <>
      <AdminNav />
      <h2>Agenda</h2>

      <div className="toolbar">
        <button className="btn btn-secundario btn-xs" onClick={() => moverDia(-1)}>◀</button>
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        <button className="btn btn-secundario btn-xs" onClick={() => moverDia(1)}>▶</button>
        <button className="btn btn-secundario btn-xs" onClick={() => setFecha(hoyISO())}>Hoy</button>
        <select value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          <option value="pendiente">Pendientes</option>
          <option value="confirmado">Confirmados</option>
          <option value="cancelado">Cancelados</option>
        </select>
      </div>

      <p className="capitalizar muted">{formatFecha(fecha)} · {activos} turno(s) activo(s)</p>
      {error && <p className="error">{error}</p>}

      {cargando ? (
        <p>Cargando...</p>
      ) : turnos.length === 0 ? (
        <p className="muted">No hay turnos para este día.</p>
      ) : (
        <div className="tabla-wrap">
          <table className="tabla">
            <thead>
              <tr>
                <th>Horario</th><th>Cliente</th><th>Teléfono</th><th>Servicio</th>
                <th>Código</th><th>Estado</th><th></th>
              </tr>
            </thead>
            <tbody>
              {turnos.map((t) => (
                <tr key={t.id} className={t.estado === 'cancelado' ? 'fila-cancelada' : ''}>
                  <td><strong>{t.hora_inicio}</strong> – {t.hora_fin}</td>
                  <td>{t.cliente_nombre}</td>
                  <td>{t.cliente_telefono}</td>
                  <td>{t.servicio}</td>
                  <td><code>{t.codigo}</code></td>
                  <td><span className={`badge badge-${t.estado}`}>{t.estado}</span></td>
                  <td className="acciones-fila">
                    {t.estado === 'pendiente' && (
                      <button className="btn btn-xs" onClick={() => cambiarEstado(t.id, 'confirmado')}>Confirmar</button>
                    )}
                    {t.estado !== 'cancelado' && (
                      <button className="btn btn-peligro btn-xs" onClick={() => cambiarEstado(t.id, 'cancelado')}>Cancelar</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}