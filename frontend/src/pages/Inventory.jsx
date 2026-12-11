import { useMemo, useState } from "react";
import CrudDialog from "../components/CrudDialog.jsx";
import { Metric, Panel } from "../components/DashboardParts.jsx";
import { useCrudResource } from "../hooks/useCrudResource.js";
import dellLaptop from "../assets/dell-xps-13.avif";
import productCategories from "../utils/productCategories.js";
import { useCurrency } from "../contexts/useCurrency.js";
import { convertCurrency, exchangeRateLabel, toUsdStorage } from "../utils/currency.js";
import "../components/Crud.css";
import "./Inventory.css";

function Inventory() {
  const { displayCurrency, formatMoney } = useCurrency();
  const { items: products, loading, error, setError, create, update, remove } =
    useCrudResource("/api/products");
  const [dialogProduct, setDialogProduct] = useState(undefined);
  const [dialogCurrency, setDialogCurrency] = useState(displayCurrency);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const productFields = useMemo(() => {
    const categories = [...productCategories];
    if (dialogProduct?.category && !categories.includes(dialogProduct.category)) {
      categories.unshift(dialogProduct.category);
    }

    return [
      { name: "name", label: "Product name", maxLength: 120 },
      {
        name: "category",
        label: "Product category",
        type: "select",
        placeholder: "Choose a use case",
        options: categories.map((category) => ({ value: category, label: category })),
      },
      { name: "description", label: "Description", required: false, maxLength: 500 },
      { name: "price", label: `Price (${dialogCurrency})`, type: "number", min: 0, step: "0.01" },
      { name: "stock", label: "Stock", type: "number", min: 0, step: "1", defaultValue: 0 },
      { name: "imageUrl", label: "Image URL", type: "url", required: false },
    ];
  }, [dialogCurrency, dialogProduct]);

  const visibleProducts = useMemo(
    () =>
      products.filter((product) =>
        `${product.name} ${product.category}`.toLowerCase().includes(search.toLowerCase())
      ),
    [products, search]
  );
  const totalStock = products.reduce((sum, product) => sum + product.stock, 0);
  const lowStock = products.filter((product) => product.stock <= 5).length;
  const featuredProduct = products[0];
  const catalogValue = products.reduce(
    (sum, product) => sum + product.price * product.stock,
    0
  );

  function openProductDialog(product) {
    setDialogCurrency(displayCurrency);
    setDialogProduct(product);
  }

  async function saveProduct(values) {
    setSaving(true);
    setError("");
    const productValues = { ...values, price: toUsdStorage(values.price, dialogCurrency) };
    try {
      if (dialogProduct) await update(dialogProduct._id, productValues);
      else await create(productValues);
      setDialogProduct(undefined);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    setError("");
    try {
      await remove(product._id);
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  return (
    <div className="page">
      <div className="page-title">
        <div>
          <h1>Your products, organized.</h1>
          <p>
            Enter prices in {displayCurrency}. Saved amounts are stored in USD using {exchangeRateLabel}.
          </p>
        </div>
        <button className="small-button" onClick={() => openProductDialog(null)}>
          Add product
        </button>
      </div>
      <section className="metric-grid">
        <Metric label="Product models" value={products.length} caption="Your complete catalog" />
        <Metric label="Units in stock" value={totalStock} caption="Across all product models" />
        <Metric label="Low-stock models" value={lowStock} caption="Five or fewer units remaining" />
        <Metric
          label="Catalog value"
          value={formatMoney(catalogValue)}
          caption="Stock at current listed prices"
        />
      </section>
      {error && <p className="crud-message error" role="alert">{error}</p>}
      <section className="products-layout">
        <Panel title="Product catalog" className="catalog">
          <div className="catalog-tools crud-toolbar">
            <span>Products ({products.length})</span>
            <input
              aria-label="Search products"
              placeholder="Search by name or category"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="crud-table-wrap">
            <div className="table product-table">
              <div className="table-row table-head">
                <b>Product</b><b>Price</b><b>Stock</b><b>Status</b><b>Actions</b>
              </div>
              {visibleProducts.map((product) => (
                <div className="table-row" key={product._id}>
                  <span>
                    <b>{product.name}</b>
                    <small>{product.category}{product.description ? ` · ${product.description}` : ""}</small>
                  </span>
                  <span>{formatMoney(product.price)}</span>
                  <span>{product.stock} units</span>
                  <span className={`stock-status ${product.stock <= 5 ? "low" : "in"}`}>
                    {product.stock <= 5 ? "Low stock" : "In stock"}
                  </span>
                  <span className="crud-row-actions">
                    <button onClick={() => openProductDialog(product)}>Edit</button>
                    <button className="delete" onClick={() => deleteProduct(product)}>Delete</button>
                  </span>
                </div>
              ))}
            </div>
          </div>
          {loading && <p className="crud-empty">Loading products…</p>}
          {!loading && visibleProducts.length === 0 && (
            <p className="crud-empty">
              {search ? "No products match your search." : "No products yet. Add one to get started."}
            </p>
          )}
        </Panel>
        <Panel title="Ready for the spotlight." caption="Featured product" className="spotlight product-spotlight">
          {featuredProduct ? (
            <>
              <img
                className="product-spotlight-photo"
                src={featuredProduct.imageUrl || dellLaptop}
                alt={featuredProduct.name}
              />
              <h3>{featuredProduct.name}</h3>
              <p>{featuredProduct.description || featuredProduct.category}</p>
              <strong>{formatMoney(featuredProduct.price)}</strong>
              <span className="quantity">{featuredProduct.stock} in stock</span>
            </>
          ) : (
            <p className="crud-empty">Add a product to feature it here.</p>
          )}
        </Panel>
      </section>
      {dialogProduct !== undefined && (
        <CrudDialog
          title={dialogProduct ? "Edit product" : "Add product"}
          fields={productFields}
          initialValue={
            dialogProduct
              ? {
                  ...dialogProduct,
                  price: convertCurrency(dialogProduct.price, "USD", dialogCurrency),
                }
              : dialogProduct
          }
          onSave={saveProduct}
          onClose={() => setDialogProduct(undefined)}
          saving={saving}
        />
      )}
    </div>
  );
}

export default Inventory;
