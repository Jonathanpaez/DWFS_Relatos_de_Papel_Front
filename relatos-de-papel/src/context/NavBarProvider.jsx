import { useContext } from "react";
import { Link } from "react-router";
import { CartContext } from "../context/CartContext";
import "../styles/NavBar.css";

export default function Navbar({ children }) {
  const { totalItems } = useContext(CartContext);

  return (
    <>
      <header className="navbar">
        <div className="navbar-logo">
          <Link to="/">
            <h1>Relatos de Papel</h1>
          </Link>
        </div>

        <nav className="navbar-menu">
          <Link to="/">Inicio</Link>
          <Link to="/home">Catálogo</Link>
        </nav>

        <div className="navbar-actions">
          <Link className="cart-btn" to="/cart" aria-label={`Carrito: ${totalItems} artículos`}>
            🛒
            {totalItems > 0 && <span className="cart-badge">{totalItems}</span>}
          </Link>
        </div>
      </header>
      {children}
    </>
  );
}
