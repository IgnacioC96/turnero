import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, formatFecha, hoyISO } from '../api/client.js';

export default function MiTurno() {
  const [params] = useSearchParams();
  const [codigo, setCodigo] = useState(params.get('codigo') || '');
  const [turno, setTurno] = useState(null);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);

  const buscar = async (cod = codigo) => {
    if (!cod.trim()) return;
    setError('');
    setMensaje('');
    setTurno(null);
    setCargando(true);
    try {
      setTurno(await api(`/turnos/${cod.trim().toUpperCase()}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  // Si viene ?codigo=XXX en la URL, lo buscamos directo
  useEffect(() => {
    if (params.get('codigo')) buscar(params.get('codigo'));
  }, []);

  const cancelar = async () => {
    if (!window.confirm('¿Seguro que querés cancelar el turno?')) return;
    setError('');
    setCargando(true);
    try {
      await api(`/turnos/${turno.codigo}/cancelar`, { method: 'PATCH' });
      setTurno({ ...turno, estado: 'cancelado' });
      setMensaje('Tu turno fue cancelado.');
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  const puedeCancelar = turno && turno.estado !== 'cancelado' && turno.fecha >= hoyISO();

  return (
    <div className="wizard">
      <h2>Consultar mi turno</h2>
      <p className="muted">Ingresá el código que recibiste al reservar.</p>

      <form className="buscador" onSubmit={(e) => { e.preventDefault(); buscar(); }}>
        <input
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.toUpperCase())}
          placeholder="Ej: A6YB68"
          maxLength={8}
        />
        <button className="btn" disabled={cargando}>Buscar</button>
      </form>

      {error && <p className="error">{error}</p>}
      {mensaje && <p className="exito">{mensaje}</p>}

      {turno && (
        <div className="card">
          <div className="fila-titulo">
            <h3>{turno.servicio}</h3>
            <span className={`badge badge-${turno.estado}`}>{turno.estado}</span>
          </div>
          <p className="capitalizar">{formatFecha(turno.fecha)}</p>
          <p>{turno.hora_inicio} a {turno.hora_fin} hs</p>
          <p className="muted">A nombre de {turno.cliente_nombre}</p>

          {puedeCancelar && (
            <button className="btn btn-peligro" onClick={cancelar} disabled={cargando}>
              Cancelar turno
            </button>
          )}
        </div>
      )}
    </div>
  );
}