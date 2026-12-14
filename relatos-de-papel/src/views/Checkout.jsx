import { Link, useNavigate } from "react-router";
import "./Checkout.css";
import { useAuth } from "../hooks/useAuth.js";
import { useCart } from "../hooks/useCart.js";
import { formatPrice } from "../utils/format.js";
import { calculateTotals, createOrderId } from "../utils/order.js";

export default function Checkout() {
  const { items, clearCart } = useCart();
  const { user, addOrder } = useAuth();
  const navigate = useNavigate();

  const lines = items.map(({ bookId, quantity, book }) => ({
    bookId,
    title: book.title,
    author: book.author,
    unitPrice: book.price,
    quantity,
  }));
  const { subtotal, taxes, total } = calculateTotals(lines);

  const handlePay = () => {
    if (lines.length === 0) return;

    const order = {
      id: createOrderId(),
      date: new Date().toISOString(),
      status: "Pagado",
      lines,
      subtotal,
      taxes,
      total,
    };
    addOrder(order);

    window.alert(`¡Pedido realizado!\n\nNº de pedido: ${order.id}\nTotal pagado: ${formatPrice(total)}`);
    clearCart();
    navigate("/home");
  };

  if (items.length === 0) {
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
      <p>
        Detalle de tu compra · comprando como <strong>{user.name}</strong>
      </p>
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
            {items.map(({ bookId, quantity, book }) => (
              <tr key={bookId}>
                <td>{book.title}</td>
                <td>{quantity}</td>
                <td>{formatPrice(book.price)}</td>
                <td>{formatPrice(book.price * quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="payment-totals">
        <p>Subtotal: {formatPrice(subtotal)}</p>
        <p>Impuestos (IVA 15%): {formatPrice(taxes)}</p>
        <h2>Total: {formatPrice(total)}</h2>
      </div>
      <div className="button-container">
        <button className="pay-button" type="button" onClick={handlePay}>
          Pagar
        </button>
      </div>
    </section>
  );
}
