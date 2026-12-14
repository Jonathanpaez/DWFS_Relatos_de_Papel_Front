import { useState } from "react";
import { Link } from "react-router";
import { useCart } from "../hooks/useCart.js";
import { useCatalog } from "../hooks/useCatalog.js";

export default function Home() {
  const { books } = useCatalog();
  const { addToCart, lines, removeFromCart, stockOf } = useCart();
  const [message, setMessage] = useState("");

  const handleAddToCart = (book) => {
    setMessage(
      addToCart(book)
        ? `${book.title} se agregó al carrito.`
        : `No hay stock disponible de ${book.title}.`
    );
  };

  return (
    <section className="catalog">
      <h1>Catálogo de libros</h1>
      <p className="cart-message" aria-live="polite">
        {message}
      </p>
      <div className="book-list">
        {books
          .filter((book) => book.active !== false)
          .map((book) => {
            const availableStock = stockOf(book.id);
            const isInCart = lines.some((line) => line.book.id === book.id);
            return (
              <article className="book-card" key={book.id}>
                <Link to={`/books/${book.id}`} className="book-cover-link">
                  <img className="book-cover" src={book.coverUrl} alt={`Portada de ${book.title}`} />
                </Link>
                <div className="book-info">
                  <h2>
                    <Link to={`/books/${book.id}`}>{book.title}</Link>
                  </h2>
                  <p>{book.author}</p>
                  <p>${book.price.toFixed(2)}</p>
                  <button
                    className="add-to-cart"
                    type="button"
                    onClick={() => handleAddToCart(book)}
                    disabled={availableStock === 0}
                  >
                    {availableStock === 0 ? "Agotado" : "Agregar al carrito"}
                  </button>
                  {isInCart && (
                    <button
                      className="remove-from-cart"
                      type="button"
                      onClick={() => removeFromCart(book.id)}
                    >
                      Eliminar del carrito
                    </button>
                  )}
                </div>
              </article>
            );
          })}
      </div>
    </section>
  );
}