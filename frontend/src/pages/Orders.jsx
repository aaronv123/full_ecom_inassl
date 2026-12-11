import { useMemo, useState } from "react";
import { apiRequest } from "../api.js";
import CrudDialog from "../components/CrudDialog.jsx";
import { Metric, Panel } from "../components/DashboardParts.jsx";
import { useCrudResource } from "../hooks/useCrudResource.js";
import { useCurrency } from "../contexts/useCurrency.js";
import { formatTimestamp } from "../utils/formatTimestamp.js";
import "../components/Crud.css";
import "./Orders.css";

const statuses = ["Processing", "Shipped", "Out for delivery", "Delivered", "Cancelled"];
const shippingFields = [
  {
    name: "shippingCarrier",
    label: "Shipping carrier",
    placeholder: "e.g. LBC or J&T Express",
    required: false,
    maxLength: 80,
  },
  {
    name: "trackingNumber",
    label: "Tracking number",
    placeholder: "Enter the tracking number",
    required: false,
    maxLength: 100,
  },
  {
    name: "trackingUrl",
    label: "Tracking link (HTTPS)",
    type: "url",
    placeholder: "https://carrier.example/track",
    required: false,
    maxLength: 2048,
  },
];

function Orders() {
  const { formatMoney } = useCurrency();
  const {
    items: orders,
    loading,
    error,
    setError,
    create,
    update,
    remove,
    refresh,
  } = useCrudResource("/api/orders");
  const { items: customers, loading: customersLoading, error: customersError } =
    useCrudResource("/api/customers");
  const { items: products, loading: productsLoading, error: productsError } =
    useCrudResource("/api/products");
  const [dialogOrder, setDialogOrder] = useState(undefined);
  const [shippingDialogOrder, setShippingDialogOrder] = useState(null);
  const [saving, setSaving] = useState(false);
  const [shippingSaving, setShippingSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [respondingCancellationId, setRespondingCancellationId] = useState("");

  const orderCustomers = useMemo(
    () => customers.filter((customer) => !customer.isAccountCustomer),
    [customers]
  );
  const orderFields = useMemo(
    () => [
      {
        name: "customer",
        label: "Customer",
        type: "select",
        options: orderCustomers.map((customer) => ({
          value: customer._id,
          label: customer.fullName,
        })),
      },
      {
        name: "product",
        label: "Product",
        type: "select",
        options: products.map((product) => ({
          value: product._id,
          label: `${product.name} (${formatMoney(product.price)})`,
        })),
      },
      { name: "quantity", label: "Quantity", type: "number", min: 1, step: "1", defaultValue: 1 },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: statuses.map((status) => ({ value: status, label: status })),
        defaultValue: "Processing",
      },
    ],
    [formatMoney, orderCustomers, products]
  );
  const visibleOrders = useMemo(
    () =>
      orders.filter((order) =>
        `${order._id} ${order.customer?.fullName || order.buyer?.fullName || ""} ${
          order.product?.name || (order.items || []).map((item) => item.product?.name || "").join(" ")
        } ${order.status}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [orders, search]
  );
  const requestError = error || customersError || productsError;
  const totalRevenue = orders.reduce(
    (sum, order) => sum + (order.status === "Cancelled" ? 0 : order.total),
    0
  );
  const countByStatus = (status) => orders.filter((order) => order.status === status).length;
  const dependenciesReady =
    orderCustomers.length > 0 && products.length > 0;
  const dependenciesLoading = customersLoading || productsLoading;

  async function saveOrder(values) {
    setSaving(true);
    setError("");
    try {
      if (dialogOrder) await update(dialogOrder._id, values);
      else await create(values);
      setDialogOrder(undefined);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveShippingDetails(values) {
    setShippingSaving(true);
    setError("");
    try {
      await update(shippingDialogOrder._id, values);
      setShippingDialogOrder(null);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setShippingSaving(false);
    }
  }

  async function deleteOrder(order) {
    if (!window.confirm("Delete this order? This action cannot be undone.")) return;
    setError("");
    try {
      await remove(order._id);
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  async function changeOrderStatus(order, status) {
    setError("");
    try {
      await update(order._id, { status });
    } catch (statusError) {
      setError(statusError.message);
    }
  }

  async function respondToCancellation(order, decision) {
    if (
      decision === "approve" &&
      !window.confirm("Approve this request? The order will be cancelled and reserved stock returned.")
    ) {
      return;
    }

    setRespondingCancellationId(order._id);
    setError("");
    try {
      await apiRequest(`/api/orders/${order._id}/cancellation-request`, {
        method: "PATCH",
        body: { decision },
      });
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setRespondingCancellationId("");
    }
  }

  return (
    <div className="page">
      <div className="page-title">
        <div>
          <h1>Every order, in order.</h1>
          <p>Track purchases and fulfillment.</p>
        </div>
        <button
          className="small-button"
          onClick={() => setDialogOrder(null)}
          disabled={!dependenciesReady || dependenciesLoading}
          title={!dependenciesReady ? "Add a customer and product before creating an order." : ""}
        >
          Create order
        </button>
      </div>
      <section className="metric-grid">
        <Metric label="All orders" value={orders.length} caption="Saved orders" />
        <Metric label="Processing" value={countByStatus("Processing")} caption="Ready to prepare" />
        <Metric
          label="Out for delivery"
          value={countByStatus("Out for delivery")}
          caption="Awaiting customer confirmation"
        />
        <Metric label="Revenue" value={formatMoney(totalRevenue)} caption="Excludes cancelled orders" />
      </section>
      {requestError && <p className="crud-message error" role="alert">{requestError}</p>}
      {!dependenciesLoading && !dependenciesReady && !customersError && !productsError && (
        <p className="crud-message">Add at least one customer and one product before creating an order.</p>
      )}
      <Panel title="Order directory" className="catalog orders-directory">
        <div className="catalog-tools crud-toolbar">
          <span>Orders ({orders.length})</span>
          <input
            aria-label="Search orders"
            placeholder="Search order, customer, or product"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="crud-table-wrap">
          <div className="table">
            <div className="table-row table-head">
              <b>Order</b><b>Customer</b><b>Product</b><b>Date</b><b>Total</b><b>Status</b><b>Actions</b>
            </div>
            {visibleOrders.map((order) => (
              <div className="table-row" key={order._id}>
                <span>#{order._id.slice(-6).toUpperCase()}</span>
                <span className="order-customer-details">
                  {order.checkout?.fullName || order.customer?.fullName || order.buyer?.fullName || "Unavailable"}
                  {order.checkout && (
                    <small>
                      {order.checkout.email} · {order.checkout.phone} · {order.checkout.address.line1}
                      {order.checkout.address.line2 ? `, ${order.checkout.address.line2}` : ""}
                      , {order.checkout.address.city}, {order.checkout.address.region}{" "}
                      {order.checkout.address.postalCode}, {order.checkout.address.country}
                      <br />
                      {order.checkout.paymentMethod}
                    </small>
                  )}
                </span>
                <span>
                  {order.items?.length
                    ? order.items.map((item) =>
                        `${item.product?.name || "Unavailable"} × ${item.quantity}`
                      ).join(", ")
                    : `${order.product?.name || "Unavailable"} × ${order.quantity}`}
                </span>
                <span>{formatTimestamp(order.createdAt)}</span>
                <span>
                  {formatMoney(order.total)}
                  {order.shippingFee > 0 && (
                    <small>Includes {formatMoney(order.shippingFee)} shipping</small>
                  )}
                </span>
                <span className={`status ${order.status.toLowerCase().replace(/\s+/g, "-")}`}>
                  {order.status}
                  {order.cancellationRequestStatus === "Pending" && (
                    <small className="cancellation-request-note">Cancellation requested</small>
                  )}
                </span>
                <span className="crud-row-actions">
                  {order.cancellationRequestStatus === "Pending" ? (
                    <div className="cancellation-request-actions">
                      <button
                        onClick={() => respondToCancellation(order, "approve")}
                        disabled={respondingCancellationId === order._id}
                      >
                        Approve
                      </button>
                      <button
                        className="delete"
                        onClick={() => respondToCancellation(order, "reject")}
                        disabled={respondingCancellationId === order._id}
                      >
                        Reject
                      </button>
                    </div>
                  ) : !["Delivered", "Cancelled"].includes(order.status) && (
                    <>
                      {order.items?.length || order.inventoryTracked || order.inventoryReserved ? (
                        <select
                          aria-label={`Update status for order ${order._id.slice(-6)}`}
                          value={order.status}
                          onChange={(event) => changeOrderStatus(order, event.target.value)}
                        >
                          {statuses.map((status) => <option key={status}>{status}</option>)}
                        </select>
                      ) : (
                        <button onClick={() => setDialogOrder(order)}>Edit</button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShippingDialogOrder(order)}
                        aria-label={`Add tracking details for order ${order._id.slice(-6)}`}
                      >
                        Tracking
                      </button>
                      <button
                        className="delete"
                        onClick={() => deleteOrder(order)}
                        disabled={order.inventoryReserved}
                        title={order.inventoryReserved ? "Cancel this order to return its stock before deleting it." : ""}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
        {loading && <p className="crud-empty">Loading orders…</p>}
        {!loading && visibleOrders.length === 0 && (
          <p className="crud-empty">
            {search ? "No orders match your search." : "No orders yet. Create one to get started."}
          </p>
        )}
      </Panel>
      {dialogOrder !== undefined && (
        <CrudDialog
          title={dialogOrder ? "Edit order" : "Create order"}
          fields={orderFields}
          initialValue={dialogOrder}
          onSave={saveOrder}
          onClose={() => setDialogOrder(undefined)}
          saving={saving}
        />
      )}
      {shippingDialogOrder && (
        <CrudDialog
          title="Shipping and tracking details"
          fields={shippingFields}
          initialValue={shippingDialogOrder}
          onSave={saveShippingDetails}
          onClose={() => setShippingDialogOrder(null)}
          saving={shippingSaving}
        />
      )}
    </div>
  );
}

export default Orders;
