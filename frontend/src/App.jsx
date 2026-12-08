import { Routes, Route, Navigate, Link, useNavigate } from "react-router-dom";
import { useAuth } from "./context/useAuth";
import Login from "./pages/Login";
import Registro from "./pages/Registro";
import Locales from "./pages/Locales";
import LocalDetalle from "./pages/LocalDetalle";
import MisLocales from "./pages/MisLocales";
import Gastos from "./pages/Gastos";
import Dashboard from "./pages/Dashboard";

function Navegacion() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  // Solo el locatario y el admin gestionan locales; la API lo exige con Pundit (403).
  const gestionaLocales = user?.role === "locatario" || user?.role === "admin";

  function salir() {
    logout();
    navigate("/login");
  }

  return (
    <nav>
      <div className="contenedor">
        <Link to="/" className="marca">BalanceFood</Link>
        <Link to="/">Locales</Link>
        {gestionaLocales && <Link to="/mis-locales">Mis locales</Link>}
        {user && <Link to="/gastos">Mis gastos</Link>}
        {user && <Link to="/dashboard">Dashboard</Link>}

        <div className="derecha">
          {user ? (
            <>
              <span className="suave">{user.role}</span>
              <span className="saldo">${user.current_balance ?? 0}</span>
              <button className="secundario" onClick={salir}>Salir</button>
            </>
          ) : (
            <>
              <Link to="/login">Ingresar</Link>
              <Link to="/registro">Registrarse</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

function RutaPrivada({ children }) {
  const { user, cargando } = useAuth();

  if (cargando) return <p className="cargando">Cargando…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { cargando } = useAuth();

  if (cargando) return <p className="cargando">Cargando…</p>;

  return (
    <>
      <Navegacion />
      <div className="contenedor">
        <Routes>
          <Route path="/" element={<Locales />} />
          <Route path="/locales/:id" element={<LocalDetalle />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/mis-locales" element={<RutaPrivada><MisLocales /></RutaPrivada>} />
          <Route path="/gastos" element={<RutaPrivada><Gastos /></RutaPrivada>} />
          <Route path="/dashboard" element={<RutaPrivada><Dashboard /></RutaPrivada>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </>
  );
}