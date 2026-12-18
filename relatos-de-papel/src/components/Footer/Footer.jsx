import { Link } from "react-router";
import "./Footer.css";

const YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer">
      <p>© {YEAR} Relatos de Papel</p>
      <p>Proyecto académico · Desarrollo Web Full Stack · UNIR</p>
      <p>
        <Link to="/admin" className="footer__staff">
          Acceso del personal
        </Link>
      </p>
    </footer>
  );
}
