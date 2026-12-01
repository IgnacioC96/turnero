import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatPrecio } from '../api/client.js';

export default function Home() {
  const [servicios, setServicios] = useState([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    api('/servicios')
      .then(setServicios)
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }, []);

  return (
    <>
      <section className="hero">
        <h1>Reservá tu turno online</h1>
        <p>Elegí el servicio, el día y el horario. Sin llamadas, sin esperas.</p>
        <Link to="/reservar" className="btn">Reservar ahora</Link>
      </section>

      <h2>Servicios</h2>
      {cargando && <p>Cargando...</p>}
      {error && <p className="error">{error}</p>}

      <div className="grid">
        {servicios.map((s) => (
          <div key={s.id} className="card">
            <h3>{s.nombre}</h3>
            <p className="muted">{s.duracion_min} minutos</p>
            <p className="precio">{formatPrecio(s.precio)}</p>
            <Link to={`/reservar?servicio=${s.id}`} className="btn btn-sm">Reservar</Link>
          </div>
        ))}
      </div>
    </>
  );
}