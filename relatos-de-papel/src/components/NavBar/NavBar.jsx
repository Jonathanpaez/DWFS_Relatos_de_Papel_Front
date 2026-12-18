// Menú común a toda la tienda. Lo que muestra depende del contexto de sesión:
//   invitado -> Catálogo e "Iniciar sesión"
//   lector   -> "Hola, {nombre}", "Mi perfil" y "Cerrar sesión"
//   admin    -> además, "Administración" (abre el panel del personal en /admin)
// Todo con <Link>/<NavLink>: nunca <a href>, que recargaría la página y
// perdería el estado en memoria.

import { Link, NavLink, useNavigate } from "react-router";
import {
  IoCartOutline,
  IoLogInOutline,
  IoLogOutOutline,
  IoPersonCircleOutline,
  IoShieldCheckmarkOutline,
} from "react-icons/io5";
import "./NavBar.css";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";

export default function NavBar() {
  const { totalItems } = useCart();
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const cartLabel = `Carrito: ${totalItems} ${totalItems === 1 ? "libro" : "libros"}`;
  const firstName = user?.name.split(" ")[0];

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <header className="navbar">
      <Link to="/" className="navbar__logo">
        Relatos de Papel
      </Link>

      <nav className="navbar__menu" aria-label="Menú principal">
        <NavLink to="/" end className="navbar__link">
          Inicio
        </NavLink>
        <NavLink to="/home" className="navbar__link">
          Catálogo
        </NavLink>
        {isAdmin && (
          <NavLink to="/admin" className="navbar__link navbar__link--admin">
            <IoShieldCheckmarkOutline aria-hidden="true" /> Administración
          </NavLink>
        )}
      </nav>

      <div className="navbar__actions">
        {user ? (
          <>
            <span className="navbar__greeting">Hola, {firstName}</span>
            <NavLink to="/profile" className="navbar__account" aria-label={`Mi perfil (${user.name})`}>
              <IoPersonCircleOutline aria-hidden="true" />
              <span className="navbar__account-text">Mi perfil</span>
            </NavLink>
            <button
              type="button"
              className="navbar__logout"
              onClick={handleLogout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <IoLogOutOutline aria-hidden="true" />
              <span className="navbar__account-text">Cerrar sesión</span>
            </button>
          </>
        ) : (
          <NavLink to="/login" className="navbar__account">
            <IoLogInOutline aria-hidden="true" />
            <span className="navbar__account-text">Iniciar sesión</span>
          </NavLink>
        )}

        <Link to="/cart" className="navbar__cart" aria-label={cartLabel} title={cartLabel}>
          <IoCartOutline aria-hidden="true" />
          {totalItems > 0 && (
            <span className="navbar__badge" aria-hidden="true">
              {totalItems}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
