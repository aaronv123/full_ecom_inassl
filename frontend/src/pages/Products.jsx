import { useMemo, useState } from "react";
import laptopPhoto from "../assets/laptop-feature.avif";
import dellPhoto from "../assets/dell-xps-13.avif";
import { useCurrency } from "../contexts/useCurrency.js";
import "./Products.css";

const catalogSections = [
  {
    title: "Premium Laptops",
    products: [
      { id: "apple-air-m3", brand: "Apple", name: "MacBook Air M3", specs: "Apple M3 · 16 GB RAM · 512 GB SSD", originalPrice: 72700, price: 64999, image: laptopPhoto },
      { id: "dell-xps-13", brand: "Dell", name: "XPS 13", specs: "Intel Core Ultra 7 · 16 GB RAM · 512 GB SSD", originalPrice: 80500, price: 79999, image: dellPhoto },
      { id: "lenovo-thinkpad-x1", brand: "Lenovo", name: "ThinkPad X1", specs: "Intel Core Ultra 7 · 32 GB RAM · 1 TB SSD", originalPrice: 85100, price: 84999, image: laptopPhoto },
      { id: "hp-omnibook-ultra", brand: "HP", name: "OmniBook Ultra 14", specs: "AMD Ryzen 7 · 16 GB RAM · 1 TB SSD", originalPrice: 80800, price: 71999, image: laptopPhoto },
    ],
  },
  {
    title: "Mainstream Laptops",
    products: [
      { id: "hp-pavilion-15", brand: "HP", name: "Pavilion 15", specs: "Intel Core i5 · 16 GB RAM · 512 GB SSD", originalPrice: 43870, price: 38999, image: laptopPhoto },
      { id: "asus-vivobook-15", brand: "ASUS", name: "Vivobook 15", specs: "AMD Ryzen 5 · 8 GB RAM · 512 GB SSD", originalPrice: 33500, price: 29999, image: laptopPhoto },
      { id: "acer-aspire-5", brand: "Acer", name: "Aspire 5", specs: "Intel Core i5 · 16 GB RAM · 512 GB SSD", originalPrice: 39100, price: 34999, image: laptopPhoto },
      { id: "lenovo-ideapad-slim-3", brand: "Lenovo", name: "IdeaPad Slim 3", specs: "Intel Core i5 · 16 GB RAM · 512 GB SSD", originalPrice: 36050, price: 32999, image: laptopPhoto },
    ],
  },
  {
    title: "Intel Core Laptops",
    products: [
      { id: "dell-xps-13-intel", brand: "Dell", name: "XPS 13", specs: "Intel Core Ultra 7 · 16 GB RAM · 512 GB SSD", originalPrice: 80500, price: 79999, image: dellPhoto },
      { id: "thinkpad-x1-intel", brand: "Lenovo", name: "ThinkPad X1", specs: "Intel Core Ultra 7 · 32 GB RAM · 1 TB SSD", originalPrice: 85100, price: 84999, image: laptopPhoto },
      { id: "pavilion-15-intel", brand: "HP", name: "Pavilion 15", specs: "Intel Core i5 · 16 GB RAM · 512 GB SSD", originalPrice: 43870, price: 38999, image: laptopPhoto },
      { id: "aspire-5-intel", brand: "Acer", name: "Aspire 5", specs: "Intel Core i5 · 16 GB RAM · 512 GB SSD", originalPrice: 39100, price: 34999, image: laptopPhoto },
    ],
  },
];

function ProductCard({ product, onQuickView, formatAmount }) {
  return (
    <article className="store-product-card">
      <div className="store-product-image-wrap">
        <img src={product.image} alt={`${product.brand} ${product.name}`} />
        <span className="store-sale-badge">Sale!</span>
        <button
          type="button"
          className="store-quick-view"
          onClick={() => onQuickView(product)}
        >
          Quick view
        </button>
      </div>
      <div className="store-product-info">
        <span className="store-product-brand">{product.brand}</span>
        <h3>{product.name}</h3>
        <p>{product.specs}</p>
        <div className="store-product-pricing">
          <del>{formatAmount(product.originalPrice, "PHP")}</del>
          <strong>{formatAmount(product.price, "PHP")}</strong>
        </div>
      </div>
    </article>
  );
}

function Products() {
  const { formatAmount } = useCurrency();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [checkoutProduct, setCheckoutProduct] = useState(null);
  const [accountMessage, setAccountMessage] = useState("");
  const [fulfillment, setFulfillment] = useState("delivery");
  const [paymentMethod, setPaymentMethod] = useState("maya");

  const visibleSections = useMemo(() => {
    const query = search.trim().toLowerCase();
    return catalogSections
      .filter((section) => !selectedCategory || section.title === selectedCategory)
      .map((section) => ({
        ...section,
        products: section.products.filter((product) =>
          `${product.brand} ${product.name} ${product.specs}`.toLowerCase().includes(query)
        ),
      }))
      .filter((section) => section.products.length > 0);
  }, [search, selectedCategory]);

  function openCheckout(product) {
    setQuickViewProduct(null);
    setAccountMessage("");
    setFulfillment("delivery");
    setPaymentMethod("maya");
    setCheckoutProduct(product);
  }

  function changeFulfillment(value) {
    setFulfillment(value);
    if (value === "delivery" && paymentMethod === "cash") {
      setPaymentMethod("maya");
    }
  }

  return (
    <div className="storefront-page">
      <div className="storefront-content">
        <header className="storefront-heading">
          <div>
            <p className="storefront-eyebrow">Shopbyte Laptop Store</p>
            <h1>Find your next laptop.</h1>
            <p className="storefront-description">
              Browse reliable laptops picked for work, school, and everything in between.
            </p>
          </div>
          <label className="store-search">
            <span className="visually-hidden">Search laptops</span>
            <input
              type="search"
              placeholder="Search laptops"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </header>

        {selectedCategory && (
          <button
            type="button"
            className="store-clear-filter"
            onClick={() => setSelectedCategory("")}
          >
            ← All laptop categories
          </button>
        )}

        <div className="store-catalog">
          {visibleSections.map((section) => (
            <section className="store-category" key={section.title}>
              <div className="store-category-heading">
                <h2>{section.title}</h2>
                {!selectedCategory && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(section.title)}
                    aria-label={`See all ${section.title.toLowerCase()}`}
                  >
                    See all
                  </button>
                )}
              </div>
              <div className="store-product-grid">
                {section.products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onQuickView={setQuickViewProduct}
                    formatAmount={formatAmount}
                  />
                ))}
              </div>
            </section>
          ))}
          {visibleSections.length === 0 && (
            <p className="store-empty">No laptops match your search.</p>
          )}
        </div>
      </div>

      {quickViewProduct && (
        <div
          className="store-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setQuickViewProduct(null);
          }}
        >
          <section
            className="store-quick-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-product-name"
          >
            <div className="store-quick-image">
              <img src={quickViewProduct.image} alt={`${quickViewProduct.brand} ${quickViewProduct.name}`} />
              <span className="store-sale-badge">Sale!</span>
            </div>
            <div className="store-quick-details">
              <button
                type="button"
                className="store-modal-close"
                aria-label="Close product details"
                onClick={() => setQuickViewProduct(null)}
              >
                ×
              </button>
              <span className="store-product-brand">{quickViewProduct.brand}</span>
              <h2 id="quick-product-name">{quickViewProduct.name}</h2>
              <p>{quickViewProduct.specs}</p>
              <span className="store-stock-note">Available</span>
              <div className="store-product-pricing">
                <del>{formatAmount(quickViewProduct.originalPrice, "PHP")}</del>
                <strong>{formatAmount(quickViewProduct.price, "PHP")}</strong>
              </div>
              <div className="store-quick-actions">
                <button type="button" className="store-secondary-button" onClick={() => setQuickViewProduct(null)}>
                  Continue shopping
                </button>
                <button type="button" className="store-primary-button" onClick={() => openCheckout(quickViewProduct)}>
                  Check out
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {checkoutProduct && (
        <div className="store-checkout-backdrop">
          <section
            className="store-checkout"
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-title"
          >
            <header className="store-checkout-heading">
              <button
                type="button"
                className="store-modal-close"
                aria-label="Close checkout"
                onClick={() => setCheckoutProduct(null)}
              >
                ×
              </button>
              <p className="storefront-eyebrow">Shopbyte Checkout</p>
              <h2 id="checkout-title">Buyer information</h2>
              <p>Enter your details to review this order.</p>
            </header>

            <div className="store-checkout-layout">
              <form className="store-buyer-form" onSubmit={(event) => event.preventDefault()}>
                <fieldset>
                  <legend>Your details</legend>
                  <label>Full name<input name="fullName" autoComplete="name" required /></label>
                  <label>Age<input name="age" type="number" min="18" max="120" required /></label>
                  <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
                  <label>Phone number<input name="phone" type="tel" autoComplete="tel" required /></label>
                </fieldset>

                <fieldset>
                  <legend>Delivery or pickup</legend>
                  <div className="store-choice-row">
                    <label className="store-choice">
                      <input
                        type="radio"
                        name="fulfillment"
                        value="delivery"
                        checked={fulfillment === "delivery"}
                        onChange={() => changeFulfillment("delivery")}
                      />
                      Delivery
                    </label>
                    <label className="store-choice">
                      <input
                        type="radio"
                        name="fulfillment"
                        value="pickup"
                        checked={fulfillment === "pickup"}
                        onChange={() => changeFulfillment("pickup")}
                      />
                      Pick up
                    </label>
                  </div>
                  {fulfillment === "delivery" ? (
                    <>
                      <label className="store-full-field">Street address<input name="address" autoComplete="street-address" required /></label>
                      <label>City<input name="city" autoComplete="address-level2" required /></label>
                      <label>Province / region<input name="region" autoComplete="address-level1" required /></label>
                      <label>Postal code<input name="postalCode" autoComplete="postal-code" required /></label>
                    </>
                  ) : (
                    <p className="store-pickup-note">
                      Pickup arrangements will be confirmed after checkout is connected.
                    </p>
                  )}
                </fieldset>

                <fieldset>
                  <legend>Payment method</legend>
                  <div className="store-payment-options">
                    {[
                      ...(fulfillment === "pickup" ? [{ value: "cash", label: "Cash on pickup" }] : []),
                      { value: "maya", label: "Maya" },
                      { value: "maribank", label: "MariBank" },
                      { value: "gcash", label: "GCash" },
                    ].map((method) => (
                      <label className="store-choice" key={method.value}>
                        <input
                          type="radio"
                          name="payment"
                          value={method.value}
                          checked={paymentMethod === method.value}
                          onChange={() => setPaymentMethod(method.value)}
                        />
                        {method.label}
                      </label>
                    ))}
                  </div>
                  <p className="store-payment-note">
                    Wallet payments will remain pending until the payment provider is connected. Never enter a wallet PIN or card details here.
                  </p>
                </fieldset>

                <button
                  type="button"
                  className="store-account-button"
                  onClick={() => setAccountMessage("Buyer account sign-in is not connected in this demo.")}
                >
                  Sign in or create buyer account
                </button>
                {accountMessage && <p className="store-account-message" role="status">{accountMessage}</p>}
                <p className="store-sample-warning" role="note">
                  This sample product is not connected to inventory and cannot be ordered.
                </p>
                <button type="submit" className="store-place-order" disabled>
                  Place order
                </button>
              </form>

              <aside className="store-order-summary">
                <h3>Order summary</h3>
                <img src={checkoutProduct.image} alt={`${checkoutProduct.brand} ${checkoutProduct.name}`} />
                <span className="store-product-brand">{checkoutProduct.brand}</span>
                <h4>{checkoutProduct.name}</h4>
                <p>{checkoutProduct.specs}</p>
                <div className="store-summary-total">
                  <span>Total</span>
                  <strong>{formatAmount(checkoutProduct.price, "PHP")}</strong>
                </div>
                <p className="store-order-note">
                  The order will be saved to your buyer account. Wallet payments stay pending until provider checkout is connected.
                </p>
              </aside>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default Products;
