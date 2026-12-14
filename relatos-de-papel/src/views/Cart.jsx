import { Link } from "react-router";
import { useCart } from "../hooks/useCart.js";

export default function Cart() {
  const { lines, removeFromCart, totalPrice } = useCart();

  return (
    <section className="cart-page">
      <h1>Tu carrito</h1>
      {lines.length === 0 ? (
        <>
          <p>Tu carrito está vacío.</p>
          <div className="button-container">
            <Link to="/home" className="pay-button">
              Explorar el catálogo
            </Link>
          </div>
        </>
      ) : (
        <>
          <div className="cart-lines">
            {lines.map(({ book, quantity }) => (
              <article className="cart-line" key={book.id}>
                <div className="cart-line-info">
                  <img
                    className="book-cover"
                    src={book.coverUrl}
                    alt={`Portada de ${book.title}`}
                  />
                  <div>
                    <h2>{book.title}</h2>
                    <p>{book.author}</p>
                    <p>
                      {quantity} × ${book.price.toFixed(2)}
                    </p>
                  </div>
                </div>
                <button
                  className="remove-from-cart"
                  type="button"
                  onClick={() => removeFromCart(book.id)}
                  aria-label={`Eliminar ${book.title} del carrito`}
                >
                  Eliminar
                </button>
              </article>
            ))}
          </div>
          <h2>Total: ${totalPrice.toFixed(2)}</h2>
          <div className="button-container">
            <Link to="/checkout" className="pay-button">
              Confirmar tu compra
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
