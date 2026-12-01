import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api, formatPrecio, formatFecha, hoyISO } from '../api/client.js';

export default function Reservar() {
  const [params] = useSearchParams();
  const [paso, setPaso] = useState(params.get('servicio') ? 2 : 1);
  const [servicios, setServicios] = useState([]);
  const [servicioId, setServicioId] = useState(params.get('servicio') || '');
  const [fecha, setFecha] = useState(hoyISO());
  const [slots, setSlots] = useState([]);
  const [hora, setHora] = useState('');
  const [datos, setDatos] = useState({ nombre: '', telefono: '', email: '' });
  const [turno, setTurno] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const servicio = servicios.find((s) => String(s.id) === String(servicioId));

  useEffect(() => {
    api('/servicios').then(setServicios).catch((e) => setError(e.message));
  }, []);

  const cargarSlots = () => {
    if (!servicioId || !fecha) return;
    setCargando(true);
    setHora('');
    api(`/disponibilidad?fecha=${fecha}&servicioId=${servicioId}`)
      .then((r) => setSlots(r.slots))
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  };

  useEffect(() => {
    if (paso === 2) cargarSlots();
  }, [paso, servicioId, fecha]);

  const reservar = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      const t = await api('/turnos', {
        method: 'POST',
        body: { servicioId: Number(servicioId), fecha, hora, ...datos },
      });
      setTurno(t);
      setPaso(4);
    } catch (err) {
      setError(err.message);
      // Si alguien ganó el horario, volvemos a elegir con los slots actualizados
      if (err.message.includes('disponible')) setPaso(2);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="wizard">
      {paso < 4 && (
        <ol className="pasos">
          <li className={paso === 1 ? 'activo' : ''}>Servicio</li>
          <li className={paso === 2 ? 'activo' : ''}>Día y hora</li>
          <li className={paso === 3 ? 'activo' : ''}>Tus datos</li>
        </ol>
      )}

      {error && <p className="error">{error}</p>}

      {paso === 1 && (
        <>
          <h2>¿Qué servicio querés?</h2>
          <div className="grid">
            {servicios.map((s) => (
              <button
                key={s.id}
                className={`card card-btn ${String(s.id) === String(servicioId) ? 'seleccionado' : ''}`}
                onClick={() => { setServicioId(s.id); setPaso(2); setError(''); }}
              >
                <h3>{s.nombre}</h3>
                <p className="muted">{s.duracion_min} min · {formatPrecio(s.precio)}</p>
              </button>
            ))}
          </div>
        </>
      )}

      {paso === 2 && (
        <>
          <h2>Elegí día y horario</h2>
          {servicio && <p className="muted">{servicio.nombre} · {servicio.duracion_min} min</p>}

          <label className="campo">
            Fecha
            <input type="date" value={fecha} min={hoyISO()} onChange={(e) => setFecha(e.target.value)} />
          </label>
          {fecha && <p className="capitalizar">{formatFecha(fecha)}</p>}

          {cargando ? (
            <p>Buscando horarios...</p>
          ) : slots.length === 0 ? (
            <p className="muted">No hay horarios disponibles para ese día. Probá con otra fecha.</p>
          ) : (
            <div className="slots">
              {slots.map((h) => (
                <button
                  key={h}
                  className={`slot ${h === hora ? 'seleccionado' : ''}`}
                  onClick={() => setHora(h)}
                >
                  {h}
                </button>
              ))}
            </div>
          )}

          <div className="acciones">
            <button className="btn btn-secundario" onClick={() => setPaso(1)}>Atrás</button>
            <button className="btn" disabled={!hora} onClick={() => { setError(''); setPaso(3); }}>
              Continuar
            </button>
          </div>
        </>
      )}

      {paso === 3 && (
        <form onSubmit={reservar}>
          <h2>Tus datos</h2>
          <p className="muted capitalizar">
            {servicio?.nombre} · {formatFecha(fecha)} · {hora} hs
          </p>

          <label className="campo">
            Nombre y apellido *
            <input required minLength={2} value={datos.nombre}
              onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} />
          </label>
          <label className="campo">
            Teléfono *
            <input required minLength={6} type="tel" value={datos.telefono}
              onChange={(e) => setDatos({ ...datos, telefono: e.target.value })} />
          </label>
          <label className="campo">
            Email (opcional)
            <input type="email" value={datos.email}
              onChange={(e) => setDatos({ ...datos, email: e.target.value })} />
          </label>

          <div className="acciones">
            <button type="button" className="btn btn-secundario" onClick={() => setPaso(2)}>Atrás</button>
            <button className="btn" disabled={cargando}>
              {cargando ? 'Reservando...' : 'Confirmar reserva'}
            </button>
          </div>
        </form>
      )}

      {paso === 4 && turno && (
        <div className="card confirmacion">
          <h2>¡Turno reservado! ✅</h2>
          <p>Guardá este código para consultar o cancelar tu turno:</p>
          <p className="codigo">{turno.codigo}</p>
          <p className="capitalizar">
            <strong>{turno.servicio}</strong><br />
            {formatFecha(turno.fecha)} de {turno.hora_inicio} a {turno.hora_fin} hs
          </p>
          <p className="muted">Estado: {turno.estado}</p>
          <div className="acciones-centro">
            <Link to={`/mi-turno?codigo=${turno.codigo}`} className="btn btn-secundario">Ver mi turno</Link>
            <Link to="/" className="btn">Volver al inicio</Link>
          </div>
        </div>
      )}
    </div>
  );
}