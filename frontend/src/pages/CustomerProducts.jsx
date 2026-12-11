import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api.js";
import dellLaptop from "../assets/dell-xps-13.avif";
import productCategories from "../utils/productCategories.js";
import { getCartQuantityLimit } from "../utils/cartQuantityLimit.js";
import { useCurrency } from "../contexts/useCurrency.js";
import "./Products.css";
import "./CustomerProducts.css";

function CustomerProducts({ onAddToCart, cart }) {
  const { formatMoney } = useCurrency();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priceSort, setPriceSort] = useState("featured");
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

  const categories = useMemo(
    () => [
      ...new Set([
        ...productCategories,
        ...products.map((product) => product.category?.trim()).filter(Boolean),
      ]),
    ],
    [products]
  );

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = products.filter((product) => {
      const matchesSearch =
        `${product.name} ${product.category} ${product.description} ${product.owner?.storeName || ""}`
          .toLowerCase()
          .includes(query);
      const matchesCategory =
        categoryFilter === "all" ||
        product.category?.toLowerCase() === categoryFilter.toLowerCase();
      return matchesSearch && matchesCategory;
    });

    if (priceSort === "low-to-high") {
      return filtered.sort((first, second) => first.price - second.price);
    }
    if (priceSort === "high-to-low") {
      return filtered.sort((first, second) => second.price - first.price);
    }
    return filtered;
  }, [products, search, categoryFilter, priceSort]);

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
          <div className="customer-catalog-controls">
            <label className="store-search">
              <span className="visually-hidden">Search products</span>
              <input
                type="search"
                placeholder="Search products"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <label className="customer-catalog-select">
              <span>Category</span>
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
              >
                <option value="all">All categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </label>
            <label className="customer-catalog-select">
              <span>Sort by price</span>
              <select
                value={priceSort}
                onChange={(event) => setPriceSort(event.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="low-to-high">Low to high</option>
                <option value="high-to-low">High to low</option>
              </select>
            </label>
          </div>
        </header>

        {error && <p className="customer-store-message error" role="alert">{error}</p>}
        {notice && <p className="customer-store-message" role="status">{notice}</p>}
        {loading && <p className="store-empty">Loading products…</p>}
        {!loading && !error && visibleProducts.length === 0 && (
          <p className="store-empty">
            {search || categoryFilter !== "all"
              ? "No products match your filters."
              : "No products are available right now."}
          </p>
        )}

        <div className="customer-product-grid">
          {visibleProducts.map((product) => {
            const quantityInCart = cart.find(
              (item) => item.product._id === product._id
            )?.quantity || 0;
            const quantityLimit = getCartQuantityLimit(product.stock);
            const stockLimitReached = quantityLimit === 0 || quantityInCart >= quantityLimit;
            return (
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
                    <strong>{formatMoney(product.price)}</strong>
                    <button
                      type="button"
                      disabled={stockLimitReached}
                      onClick={() => {
                        const added = onAddToCart(product);
                        setNotice(
                          added
                            ? `${product.name} added to your cart.`
                            : quantityLimit === 100 && product.stock > 100
                              ? "Cart quantity limit reached."
                              : `Only ${quantityLimit} unit${quantityLimit === 1 ? "" : "s"} of ${product.name} available.`
                        );
                      }}
                    >
                      {stockLimitReached
                        ? quantityLimit === 0 ? "Out of stock" : "Stock limit reached"
                        : "Add to cart"}
                    </button>
                  </div>
                  <span className="customer-product-stock">{product.stock} in stock</span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default CustomerProducts;
