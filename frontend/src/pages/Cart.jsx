import { useState } from "react";
import { apiRequest } from "../api.js";
import dellLaptop from "../assets/dell-xps-13.avif";
import "./CustomerCommerce.css";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function Cart({ items, onCartChange, onOrderPlaced }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  function updateQuantity(productId, quantity) {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) return;
    onCartChange(
      items.map((item) =>
        item.product._id === productId ? { ...item, quantity } : item
      )
    );
  }

  function removeProduct(productId) {
    onCartChange(items.filter((item) => item.product._id !== productId));
  }

  async function placeOrder() {
    setSubmitting(true);
    setError("");
    try {
      await apiRequest("/api/orders", {
        method: "POST",
        body: {
          items: items.map(({ product, quantity }) => ({
            product: product._id,
            quantity,
          })),
        },
      });
      onCartChange([]);
      onOrderPlaced();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="customer-commerce-page">
      <header className="customer-commerce-heading">
        <p>Shopbyte Marketplace</p>
        <h1>Your shopping cart</h1>
        <span>Review your items before placing your order.</span>
      </header>

      {error && <p className="customer-commerce-message error" role="alert">{error}</p>}

      {items.length === 0 ? (
        <section className="customer-commerce-empty">
          <h2>Your cart is empty</h2>
          <p>Browse products and add something you like to your cart.</p>
        </section>
      ) : (
        <div className="customer-cart-layout">
          <section className="customer-cart-items" aria-label="Cart items">
            {items.map(({ product, quantity }) => (
              <article className="customer-cart-item" key={product._id}>
                <img
                  src={product.imageUrl || dellLaptop}
                  alt=""
                  onError={(event) => {
                    event.currentTarget.src = dellLaptop;
                  }}
                />
                <div className="customer-cart-item-details">
                  <span>{product.owner?.storeName || "Shopbyte seller"}</span>
                  <h2>{product.name}</h2>
                  <strong>{currency.format(product.price)}</strong>
                </div>
                <label>
                  Quantity
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={quantity}
                    onChange={(event) =>
                      updateQuantity(product._id, Number(event.target.value))
                    }
                  />
                </label>
                <button
                  type="button"
                  className="customer-cart-remove"
                  onClick={() => removeProduct(product._id)}
                >
                  Remove
                </button>
              </article>
            ))}
          </section>

          <aside className="customer-cart-summary">
            <h2>Order summary</h2>
            <div><span>Items</span><strong>{items.reduce((sum, item) => sum + item.quantity, 0)}</strong></div>
            <div className="customer-cart-total"><span>Total</span><strong>{currency.format(total)}</strong></div>
            <p>Placing this order reserves available stock. No payment is collected.</p>
            <button type="button" onClick={placeOrder} disabled={submitting}>
              {submitting ? "Placing order..." : "Place order"}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}

export default Cart;
