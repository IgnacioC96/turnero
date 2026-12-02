import { useEffect, useState } from 'react';
import AdminNav from '../../components/AdminNav.jsx';
import { useAdminApi } from '../../context/AuthContext.jsx';
import { formatPrecio } from '../../api/client.js';

const VACIO = { id: null, nombre: '', duracion_min: 30, precio: '' };

export default function Servicios() {
  const adminApi = useAdminApi();
  const [servicios, setServicios] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const cargar = () =>
    adminApi('/admin/servicios').then(setServicios).catch((e) => setError(e.message));

  useEffect(() => { cargar(); }, []);

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    const body = {
      nombre: form.nombre,
      duracion_min: Number(form.duracion_min),
      precio: Number(form.precio),
    };
    try {
      if (form.id) {
        const actual = servicios.find((s) => s.id === form.id);
        await adminApi(`/admin/servicios/${form.id}`, { method: 'PUT', body: { ...body, activo: actual.activo } });
        setMensaje('Servicio actualizado');
      } else {
        await adminApi('/admin/servicios', { method: 'POST', body });
        setMensaje('Servicio creado');
      }
      setForm(VACIO);
      cargar();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleActivo = async (s) => {
    setError('');
    try {
      await adminApi(`/admin/servicios/${s.id}`, {
        method: 'PUT',
        body: { nombre: s.nombre, duracion_min: s.duracion_min, precio: s.precio, activo: !s.activo },
      });
      cargar();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <AdminNav />
      <h2>Servicios</h2>

      <form className="card form-servicio" onSubmit={guardar}>
        <h3>{form.id ? 'Editar servicio' : 'Nuevo servicio'}</h3>
        <div className="form-grid">
          <label className="campo">
            Nombre
            <input required minLength={2} value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          </label>
          <label className="campo">
            Duración
            <select value={form.duracion_min}
              onChange={(e) => setForm({ ...form, duracion_min: e.target.value })}>
              {[30, 60, 90, 120, 150, 180].map((m) => (
                <option key={m} value={m}>{m} min</option>
              ))}
            </select>
          </label>
          <label className="campo">
            Precio
            <input required type="number" min={0} step={100} value={form.precio}
              onChange={(e) => setForm({ ...form, precio: e.target.value })} />
          </label>
        </div>
        <div className="acciones-fila">
          <button className="btn">{form.id ? 'Guardar cambios' : 'Crear servicio'}</button>
          {form.id && (
            <button type="button" className="btn btn-secundario" onClick={() => setForm(VACIO)}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      {error && <p className="error">{error}</p>}
      {mensaje && <p className="exito">{mensaje}</p>}

      <div className="tabla-wrap">
        <table className="tabla">
          <thead>
            <tr><th>Nombre</th><th>Duración</th><th>Precio</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {servicios.map((s) => (
              <tr key={s.id} className={s.activo ? '' : 'fila-cancelada'}>
                <td>{s.nombre}</td>
                <td>{s.duracion_min} min</td>
                <td>{formatPrecio(s.precio)}</td>
                <td>
                  <span className={`badge ${s.activo ? 'badge-confirmado' : 'badge-cancelado'}`}>
                    {s.activo ? 'activo' : 'inactivo'}
                  </span>
                </td>
                <td className="acciones-fila">
                  <button className="btn btn-secundario btn-xs"
                    onClick={() => { setForm({ ...s }); setMensaje(''); window.scrollTo(0, 0); }}>
                    Editar
                  </button>
                  <button className={`btn btn-xs ${s.activo ? 'btn-peligro' : ''}`}
                    onClick={() => toggleActivo(s)}>
                    {s.activo ? 'Desactivar' : 'Activar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}