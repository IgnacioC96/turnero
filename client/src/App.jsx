import { Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Reservar from './pages/Reservar.jsx';
import MiTurno from './pages/MiTurno.jsx';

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
          <Route path="*" element={<p>Página no encontrada</p>} />
        </Routes>
      </main>
    </>
  );
}