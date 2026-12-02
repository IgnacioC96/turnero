import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminNav() {
  const { admin, logout } = useAuth();
  return (
    <div className="admin-nav">
      <nav>
        <NavLink to="/admin" end>Agenda</NavLink>
        <NavLink to="/admin/servicios">Servicios</NavLink>
        <NavLink to="/admin/configuracion">Configuración</NavLink>
      </nav>
      <div className="admin-usuario">
        <span className="muted">{admin?.nombre}</span>
        <button className="btn btn-secundario btn-xs" onClick={logout}>Salir</button>
      </div>
    </div>
  );
}