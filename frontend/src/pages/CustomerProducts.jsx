import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api.js";
import dellLaptop from "../assets/dell-xps-13.avif";
import "./Products.css";
import "./CustomerProducts.css";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function CustomerProducts({ onAddToCart }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/api/products/catalog")
      .then((result) => {
        if (active) setProducts(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) =>
      `${product.name} ${product.category} ${product.description} ${product.owner?.storeName || ""}`
        .toLowerCase()
        .includes(query)
    );
  }, [products, search]);

  return (
    <div className="storefront-page">
      <div className="storefront-content">
        <header className="storefront-heading">
          <div>
            <p className="storefront-eyebrow">Shopbyte Marketplace</p>
            <h1>Products for you.</h1>
            <p className="storefront-description">
              Browse available products from Shopbyte sellers.
            </p>
          </div>
          <label className="store-search">
            <span className="visually-hidden">Search products</span>
            <input
              type="search"
              placeholder="Search products"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </header>

        {error && <p className="customer-store-message error" role="alert">{error}</p>}
        {notice && <p className="customer-store-message" role="status">{notice}</p>}
        {loading && <p className="store-empty">Loading products…</p>}
        {!loading && !error && visibleProducts.length === 0 && (
          <p className="store-empty">
            {search ? "No products match your search." : "No products are available right now."}
          </p>
        )}

        <div className="customer-product-grid">
          {visibleProducts.map((product) => (
            <article className="customer-product-card" key={product._id}>
              <img
                src={product.imageUrl || dellLaptop}
                alt={product.name}
                onError={(event) => {
                  event.currentTarget.src = dellLaptop;
                }}
              />
              <div className="customer-product-details">
                <span className="customer-product-category">{product.category}</span>
                <h2>{product.name}</h2>
                <p>{product.description || "Available from a Shopbyte seller."}</p>
                <span className="customer-product-seller">
                  Sold by {product.owner?.storeName || "Shopbyte seller"}
                </span>
                <div className="customer-product-buy">
                  <strong>{currency.format(product.price)}</strong>
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(product);
                      setNotice(`${product.name} added to your cart.`);
                    }}
                  >
                    Add to cart
                  </button>
                </div>
                <span className="customer-product-stock">{product.stock} in stock</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CustomerProducts;
