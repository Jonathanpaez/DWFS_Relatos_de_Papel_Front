import { useState } from "react";
import { Link } from "react-router";
import { useCart } from "../hooks/useCart.js";

const TAX_RATE = 0.15;

const formatCurrency = (value) => `$${value.toFixed(2)}`;

export default function Checkout() {
  const { lines, clearCart } = useCart();
  const [paidOrder, setPaidOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const subtotal = Number(
    lines
      .reduce((sum, line) => sum + line.book.price * line.quantity, 0)
      .toFixed(2),
  );
  const taxes = Number((subtotal * TAX_RATE).toFixed(2));
  const total = Number((subtotal + taxes).toFixed(2));

  const handlePay = () => {
    if (lines.length === 0) return;

    const handleCompra = () => {
      alert("¡Gracias por tu compra!");
    };

    setPaidOrder({
      lines: [...lines],
      subtotal,
      taxes,
      total,
    });
    setShowModal(true);
    clearCart();
  };

  if (paidOrder) {
    return (
      <section className="checkout-page" aria-live="polite">
        <div className="payment-finished">
          <h2>✅ Pago realizado</h2>
          <h2>¡Gracias por tu compra!</h2>
          <ul className="payment-items">
            {paidOrder.lines.map(({ book, quantity }) => (
              <li key={book.id} className="payment-item">
                {book.title} × {quantity} —{" "}
                {formatCurrency(book.price * quantity)}
              </li>
            ))}
          </ul>
          <h2>Total pagado: {formatCurrency(paidOrder.total)}</h2>
        </div>
        <div className="button-container">
          <Link to="/home" className="pay-button">
            Volver al catálogo
          </Link>
        </div>
      </section>
    );
  }

  if (lines.length === 0) {
    return (
      <section className="checkout-page">
        <h1>Comprar</h1>
        <p>No tienes libros para comprar.</p>
        <div className="button-container">
          <Link to="/cart" className="pay-button">
            Volver al carrito
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="checkout-page">
      <h1>Comprar</h1>
      <p>Detalle de tu compra</p>
      <div className="payment-table-wrapper">
        <table className="payment-table">
          <thead>
            <tr>
              <th scope="col">Libro</th>
              <th scope="col">Cantidad</th>
              <th scope="col">Valor</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {lines.map(({ book, quantity }) => (
              <tr key={book.id}>
                <td>{book.title}</td>
                <td>{quantity}</td>
                <td>{formatCurrency(book.price)}</td>
                <td>{formatCurrency(book.price * quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="payment-totals">
        <p>Subtotal: {formatCurrency(subtotal)}</p>
        <p>Impuestos (IVA 15%): {formatCurrency(taxes)}</p>
        <h2>Total: {formatCurrency(total)}</h2>
      </div>
      <div className="button-container">
        <button className="pay-button" type="button" onClick={handlePay}>
          Pagar
        </button>
      </div>
    </section>
  );
}
