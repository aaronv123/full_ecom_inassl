import { useMemo, useState } from "react";
import CrudDialog from "../components/CrudDialog.jsx";
import { Metric, Panel } from "../components/DashboardParts.jsx";
import { useCrudResource } from "../hooks/useCrudResource.js";
import { useCurrency } from "../contexts/useCurrency.js";
import { formatTimestamp } from "../utils/formatTimestamp.js";
import "../components/Crud.css";
import "./Customers.css";

const customerFields = [
  { name: "fullName", label: "Full name", maxLength: 100 },
  { name: "email", label: "Email address", type: "email", maxLength: 254 },
  { name: "phone", label: "Phone", required: false, maxLength: 40 },
];
function Customers() {
  const { formatMoney } = useCurrency();
  const {
    items: customers,
    loading,
    error,
    setError,
    create,
    update,
    remove,
  } = useCrudResource("/api/customers");
  const {
    items: orders,
    loading: ordersLoading,
    error: ordersError,
  } = useCrudResource("/api/orders");
  const [dialogCustomer, setDialogCustomer] = useState(undefined);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const visibleCustomers = useMemo(
    () =>
      customers.filter((customer) =>
        `${customer.fullName} ${customer.email}`.toLowerCase().includes(search.toLowerCase())
      ),
    [customers, search]
  );
  const orderStats = useMemo(() => {
    const stats = new Map();
    for (const order of orders) {
      const customerEmail = (order.buyer?.email || order.customer?.email || "").toLowerCase();
      if (!customerEmail) continue;
      const current = stats.get(customerEmail) || { count: 0, spent: 0, latest: null };
      current.count += 1;
      if (order.status !== "Cancelled") current.spent += order.total;
      if (!current.latest || new Date(order.createdAt) > new Date(current.latest.createdAt)) {
        current.latest = order;
      }
      stats.set(customerEmail, current);
    }
    return stats;
  }, [orders]);
  const lifetimeSales = orders.reduce(
    (sum, order) => sum + (order.status === "Cancelled" ? 0 : order.total),
    0
  );
  const spotlightCustomer = customers[0];
  const spotlightStats = spotlightCustomer
    ? orderStats.get(spotlightCustomer.email.toLowerCase()) || { count: 0, spent: 0, latest: null }
    : null;
  const requestError = error || ordersError;

  async function saveCustomer(values) {
    setSaving(true);
    setError("");
    try {
      if (dialogCustomer) await update(dialogCustomer._id, values);
      else await create(values);
      setDialogCustomer(undefined);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteCustomer(customer) {
    if (!window.confirm(`Delete "${customer.fullName}"?`)) return;
    setError("");
    try {
      await remove(customer._id);
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  return (
    <div className="page">
      <div className="page-title">
        <div>
          <h1>People behind every sale.</h1>
          <p>Keep customer details and purchase history close at hand.</p>
        </div>
        <button className="small-button" onClick={() => setDialogCustomer(null)}>
          Add customer
        </button>
      </div>
      <section className="metric-grid">
        <Metric label="Total customers" value={customers.length} caption="Your customer directory" />
        <Metric label="Customers with orders" value={orderStats.size} caption="Based on saved orders" />
        <Metric label="Total orders" value={orders.length} caption="Across all customers" />
        <Metric label="Lifetime sales" value={formatMoney(lifetimeSales)} caption="Excludes cancelled orders" />
      </section>
      {requestError && <p className="crud-message error" role="alert">{requestError}</p>}
      <section className="customers-layout">
        <Panel title="Customer directory" className="catalog customers-table">
          <div className="catalog-tools crud-toolbar">
            <span>Customers ({customers.length})</span>
            <input
              aria-label="Search customers"
              placeholder="Search by name or email"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="crud-table-wrap">
            <div className="table">
              <div className="table-row table-head">
                <b>Customer</b><b>Orders</b><b>Total spent</b><b>Last order</b><b>Type</b><b>Actions</b>
              </div>
              {visibleCustomers.map((customer) => {
                const stats = orderStats.get(customer.email.toLowerCase()) || { count: 0, spent: 0, latest: null };
                const customerType = stats.count >= 5 ? "VIP" : stats.count === 0 ? "New" : "Regular";
                return (
                  <div className="table-row" key={customer._id}>
                    <span>
                      <b>{customer.fullName}</b>
                      <small>{customer.email}{customer.phone ? ` · ${customer.phone}` : ""}</small>
                    </span>
                    <span>{stats.count}</span>
                    <span>{formatMoney(stats.spent)}</span>
                    <span>{stats.latest ? formatTimestamp(stats.latest.createdAt) : "—"}</span>
                    <span className={`customer-type ${customerType.toLowerCase()}`}>{customerType}</span>
                    <span className="crud-row-actions">
                      {!customer.isAccountCustomer && (
                        <>
                          <button onClick={() => setDialogCustomer(customer)}>Edit</button>
                          <button className="delete" onClick={() => deleteCustomer(customer)}>Delete</button>
                        </>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          {(loading || ordersLoading) && <p className="crud-empty">Loading customer data…</p>}
          {!loading && visibleCustomers.length === 0 && (
            <p className="crud-empty">
              {search ? "No customers match your search." : "No customers yet. Add one to get started."}
            </p>
          )}
        </Panel>
        <Panel title="Customer spotlight" className="spotlight customer-spotlight">
          {spotlightCustomer ? (
            <>
              <h3>{spotlightCustomer.fullName}</h3>
              <p>{spotlightCustomer.email}</p>
              <small>{spotlightCustomer.phone || "Customer since"} · {formatTimestamp(spotlightCustomer.createdAt)}</small>
              <div className="customer-stats">
                <span><strong>{spotlightStats.count}</strong><small>Total orders</small></span>
                <span><strong>{formatMoney(spotlightStats.spent)}</strong><small>Lifetime spend</small></span>
              </div>
              <b>Latest purchase</b>
              {spotlightStats.latest ? (
                <>
                  <p>
                    {spotlightStats.latest.items?.length
                      ? spotlightStats.latest.items
                          .map((item) => item.product?.name || "Product")
                          .join(", ")
                      : spotlightStats.latest.product?.name || "Product"}
                  </p>
                  <small>{formatTimestamp(spotlightStats.latest.createdAt)}</small>
                  <p>{spotlightStats.latest.status} · {formatMoney(spotlightStats.latest.total)}</p>
                </>
              ) : <p>No orders yet.</p>}
            </>
          ) : <p className="crud-empty">Add a customer to see their details here.</p>}
        </Panel>
      </section>
      {dialogCustomer !== undefined && (
        <CrudDialog
          title={dialogCustomer ? "Edit customer" : "Add customer"}
          fields={customerFields}
          initialValue={dialogCustomer}
          onSave={saveCustomer}
          onClose={() => setDialogCustomer(undefined)}
          saving={saving}
        />
      )}
    </div>
  );
}

export default Customers;
