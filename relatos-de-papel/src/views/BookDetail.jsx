import { useState } from "react";
import { Link, useParams } from "react-router";
import { useCart } from "../hooks/useCart.js";
import { useCatalog } from "../hooks/useCatalog.js";

export default function BookDetail() {
  const { bookId } = useParams();
  const { getBook } = useCatalog();
  const { addToCart, stockOf } = useCart();
  const [message, setMessage] = useState("");
  const book = getBook(bookId);

  if (!book || book.active === false) {
    return (
      <section>
        <h1>Libro no disponible</h1>
        <Link to="/home">Volver al catálogo</Link>
      </section>
    );
  }

  const availableStock = stockOf(book.id);
  const handleAddToCart = () => {
    setMessage(
      addToCart(book)
        ? "El libro se agregó al carrito."
        : "No hay stock disponible para agregar este libro."
    );
  };

  return (
    <article className="book-detail">
      <img className="book-cover" src={book.coverUrl} alt={`Portada de ${book.title}`} />
      <div className="book-info">
        <h1>{book.title}</h1>
        <p>Por {book.author}</p>
        <p>{book.synopsis}</p>
        <p>${book.price.toFixed(2)}</p>
        <p>{availableStock > 0 ? `${availableStock} disponibles` : "Agotado"}</p>
        <button
          className="add-to-cart"
          type="button"
          onClick={handleAddToCart}
          disabled={availableStock === 0}
        >
          Agregar al carrito
        </button>
        <p className="cart-message" aria-live="polite">{message}</p>
        <Link to="/home">Volver al catálogo</Link>
      </div>
    </article>
  );
}
