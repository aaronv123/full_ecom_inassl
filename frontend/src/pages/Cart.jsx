import { useState } from "react";
import { apiRequest } from "../api.js";
import dellLaptop from "../assets/dell-xps-13.avif";
import { useCurrency } from "../contexts/useCurrency.js";
import { USD_TO_PHP_RATE } from "../utils/currency.js";
import { getCartQuantityLimit } from "../utils/cartQuantityLimit.js";
import "./CustomerCommerce.css";

const SHIPPING_FEE_PHP = 250;

function Cart({ items, onCartChange, onOrderPlaced, user }) {
  const { formatMoney } = useCurrency();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkout, setCheckout] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    region: "",
    postalCode: "",
    country: "",
    paymentMethod: "Cash on delivery",
  });

  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const sellerCount = new Set(
    items.map(({ product }) =>
      String(product.owner?._id || product.owner?.id || product.owner || "unknown")
    )
  ).size;
  const shippingFee = (SHIPPING_FEE_PHP / USD_TO_PHP_RATE) * sellerCount;
  const total = subtotal + shippingFee;
  const stockLimitExceeded = items.some(
    ({ product, quantity }) => quantity > getCartQuantityLimit(product.stock)
  );

  function updateQuantity(productId, quantity) {
    onCartChange(
      items.map((item) =>
        item.product._id === productId
          ? {
              ...item,
              quantity: Math.max(
                1,
                Math.min(
                  Number.isFinite(quantity) ? Math.floor(quantity) : 1,
                  getCartQuantityLimit(item.product.stock)
                )
              ),
            }
          : item
      )
    );
  }

  function removeProduct(productId) {
    onCartChange(items.filter((item) => item.product._id !== productId));
  }

  function updateCheckout(event) {
    const { name, value } = event.target;
    const nextValue = name === "phone" ? value.replace(/\D/g, "").slice(0, 15) : value;
    setCheckout((current) => ({ ...current, [name]: nextValue }));
  }

  async function placeOrder(event) {
    event.preventDefault();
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
          checkout: {
            fullName: checkout.fullName.trim(),
            email: checkout.email.trim(),
            phone: checkout.phone.trim(),
            address: {
              line1: checkout.addressLine1.trim(),
              line2: checkout.addressLine2.trim(),
              city: checkout.city.trim(),
              region: checkout.region.trim(),
              postalCode: checkout.postalCode.trim(),
              country: checkout.country.trim(),
            },
            paymentMethod: checkout.paymentMethod,
          },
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
        <h1>{checkingOut ? "Checkout" : "Your shopping cart"}</h1>
        <span>
          {checkingOut
            ? "Enter your delivery and contact details to complete your order."
            : "Review your items before placing your order."}
        </span>
      </header>

      {error && <p className="customer-commerce-message error" role="alert">{error}</p>}

      {items.length === 0 ? (
        <section className="customer-commerce-empty">
          <h2>Your cart is empty</h2>
          <p>Browse products and add something you like to your cart.</p>
        </section>
      ) : checkingOut ? (
        <form className="customer-cart-layout customer-checkout-layout" onSubmit={placeOrder}>
          <section className="customer-checkout-form">
            <button
              type="button"
              className="customer-checkout-back"
              onClick={() => setCheckingOut(false)}
            >
              ← Back to cart
            </button>
            <h2>Contact and delivery</h2>
            <div className="customer-checkout-fields">
              <label>
                Full name
                <input
                  name="fullName"
                  autoComplete="name"
                  minLength="2"
                  maxLength="100"
                  required
                  value={checkout.fullName}
                  onChange={updateCheckout}
                />
              </label>
              <label>
                Email address
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  minLength="3"
                  maxLength="254"
                  required
                  value={checkout.email}
                  onChange={updateCheckout}
                />
              </label>
              <label>
                Phone number
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="numeric"
                  minLength="7"
                  maxLength="15"
                  pattern="[0-9]{7,15}"
                  title="Enter 7 to 15 digits without spaces or symbols."
                  required
                  value={checkout.phone}
                  onChange={updateCheckout}
                />
              </label>
              <label className="customer-checkout-wide">
                Street address
                <input
                  name="addressLine1"
                  autoComplete="address-line1"
                  minLength="3"
                  maxLength="200"
                  required
                  value={checkout.addressLine1}
                  onChange={updateCheckout}
                />
              </label>
              <label className="customer-checkout-wide">
                Apartment, suite, etc. <span>(optional)</span>
                <input
                  name="addressLine2"
                  autoComplete="address-line2"
                  maxLength="200"
                  value={checkout.addressLine2}
                  onChange={updateCheckout}
                />
              </label>
              <label>
                City
                <input
                  name="city"
                  autoComplete="address-level2"
                  minLength="2"
                  maxLength="100"
                  required
                  value={checkout.city}
                  onChange={updateCheckout}
                />
              </label>
              <label>
                State / province / region
                <input
                  name="region"
                  autoComplete="address-level1"
                  minLength="2"
                  maxLength="100"
                  required
                  value={checkout.region}
                  onChange={updateCheckout}
                />
              </label>
              <label>
                Postal code
                <input
                  name="postalCode"
                  autoComplete="postal-code"
                  minLength="2"
                  maxLength="20"
                  pattern="[A-Za-z0-9][A-Za-z0-9 -]{0,18}[A-Za-z0-9]"
                  title="Use 2 to 20 letters, numbers, spaces, or hyphens."
                  required
                  value={checkout.postalCode}
                  onChange={updateCheckout}
                />
              </label>
              <label>
                Country
                <input
                  name="country"
                  autoComplete="country-name"
                  minLength="2"
                  maxLength="100"
                  required
                  value={checkout.country}
                  onChange={updateCheckout}
                />
              </label>
            </div>
            <fieldset className="customer-payment-methods">
              <legend>Payment method</legend>
              {["Cash on delivery", "Card on delivery"].map((method) => (
                <label key={method}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method}
                    checked={checkout.paymentMethod === method}
                    onChange={updateCheckout}
                  />
                  <span>{method}</span>
                </label>
              ))}
              <p>No payment is collected online. Never enter card details here.</p>
            </fieldset>
          </section>

          <aside className="customer-cart-summary">
            <h2>Order summary</h2>
            <div>
              <span>Items</span>
              <strong>{items.reduce((sum, item) => sum + item.quantity, 0)}</strong>
            </div>
            <div>
              <span>Subtotal</span>
              <strong>{formatMoney(subtotal)}</strong>
            </div>
            <div>
              <span>Shipping ({sellerCount} seller{sellerCount === 1 ? "" : "s"})</span>
              <strong>{formatMoney(shippingFee)}</strong>
            </div>
            <div className="customer-cart-total">
              <span>Total</span>
              <strong>{formatMoney(total)}</strong>
            </div>
            <p>Shipping is ₱250 per seller shipment. Placing this order reserves available stock; payment is arranged on delivery.</p>
            {stockLimitExceeded && (
              <p className="customer-commerce-message error" role="alert">
                Reduce quantities to match available stock, or remove unavailable items.
              </p>
            )}
            <button type="submit" disabled={submitting || stockLimitExceeded}>
              {submitting ? "Placing order..." : "Place order"}
            </button>
          </aside>
        </form>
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
                  <strong>{formatMoney(product.price)}</strong>
                </div>
                <label>
                  Quantity
                  <input
                    type="number"
                    min="1"
                    max={getCartQuantityLimit(product.stock)}
                    value={quantity}
                    disabled={getCartQuantityLimit(product.stock) === 0}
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
            <div>
              <span>Items</span>
              <strong>{items.reduce((sum, item) => sum + item.quantity, 0)}</strong>
            </div>
            <div>
              <span>Subtotal</span>
              <strong>{formatMoney(subtotal)}</strong>
            </div>
            <div>
              <span>Shipping ({sellerCount} seller{sellerCount === 1 ? "" : "s"})</span>
              <strong>{formatMoney(shippingFee)}</strong>
            </div>
            <div className="customer-cart-total">
              <span>Total</span>
              <strong>{formatMoney(total)}</strong>
            </div>
            <p>Shipping is ₱250 per seller shipment. Review your order, then add delivery details at checkout.</p>
            <button type="button" onClick={() => setCheckingOut(true)}>
              Proceed to checkout
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}

export default Cart;
