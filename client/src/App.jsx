import { Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Reservar from './pages/Reservar.jsx';
import MiTurno from './pages/MiTurno.jsx';
import RutaProtegida from './components/RutaProtegida.jsx';
import Login from './pages/admin/Login.jsx';
import Agenda from './pages/admin/Agenda.jsx';
import Servicios from './pages/admin/Servicios.jsx';
import Configuracion from './pages/admin/Configuracion.jsx';

export default function App() {
  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <Link to="/" className="logo">✂️ Turnero</Link>
          <nav>
            <Link to="/reservar">Reservar</Link>
            <Link to="/mi-turno">Mi turno</Link>
          </nav>
        </div>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/reservar" element={<Reservar />} />
          <Route path="/mi-turno" element={<MiTurno />} />
          <Route path="/admin/login" element={<Login />} />
          <Route path="/admin" element={<RutaProtegida><Agenda /></RutaProtegida>} />
          <Route path="/admin/servicios" element={<RutaProtegida><Servicios /></RutaProtegida>} />
          <Route path="/admin/configuracion" element={<RutaProtegida><Configuracion /></RutaProtegida>} />
          <Route path="*" element={<p>Página no encontrada</p>} />
        </Routes>
      </main>
    </>
  );
}