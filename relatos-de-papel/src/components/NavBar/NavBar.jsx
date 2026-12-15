import { Link, NavLink } from "react-router";
import { IoCartOutline, IoLogInOutline, IoPersonCircleOutline } from "react-icons/io5";
import "./NavBar.css";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";

export default function NavBar() {
  const { totalItems } = useCart();
  const { user } = useAuth();
  const cartLabel = `Carrito: ${totalItems} ${totalItems === 1 ? "libro" : "libros"}`;
  const firstName = user?.name.split(" ")[0];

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
      </nav>

      <div className="navbar__actions">
        {user ? (
          <NavLink to="/profile" className="navbar__account" aria-label={`Mi perfil (${user.name})`}>
            <IoPersonCircleOutline aria-hidden="true" />
            <span className="navbar__account-text">{firstName}</span>
          </NavLink>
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
