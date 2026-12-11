import { useEffect, useState } from "react";
import { apiRequest } from "../api.js";
import { useCurrency } from "../contexts/useCurrency.js";
import { formatTimestamp } from "../utils/formatTimestamp.js";
import "./CustomerCommerce.css";

function CustomerOrders() {
  const { formatMoney } = useCurrency();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmingOrderId, setConfirmingOrderId] = useState("");
  const [requestingCancellationId, setRequestingCancellationId] = useState("");

  async function confirmDelivery(orderId) {
    setConfirmingOrderId(orderId);
    setError("");
    try {
      const updatedOrder = await apiRequest(
        `/api/orders/${orderId}/confirm-delivery`,
        { method: "PATCH" }
      );
      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order._id === updatedOrder._id ? updatedOrder : order
        )
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setConfirmingOrderId("");
    }
  }

  async function requestCancellation(orderId) {
    if (!window.confirm("Send a cancellation request to the seller?")) return;

    setRequestingCancellationId(orderId);
    setError("");
    try {
      const updatedOrder = await apiRequest(
        `/api/orders/${orderId}/request-cancellation`,
        { method: "PATCH" }
      );
      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order._id === updatedOrder._id ? updatedOrder : order
        )
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setRequestingCancellationId("");
    }
  }

  useEffect(() => {
    let active = true;
    apiRequest("/api/orders")
      .then((result) => {
        if (active) setOrders(result);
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

  return (
    <div className="customer-commerce-page">
      <header className="customer-commerce-heading">
        <p>Shopbyte Marketplace</p>
        <h1>Your orders</h1>
        <span>Follow the status of your purchases.</span>
      </header>

      {error && <p className="customer-commerce-message error" role="alert">{error}</p>}
      {loading && <p className="customer-commerce-empty">Loading your orders…</p>}
      {!loading && !error && orders.length === 0 && (
        <section className="customer-commerce-empty">
          <h2>No orders yet</h2>
          <p>Orders you place will appear here with their latest status.</p>
        </section>
      )}

      <div className="customer-order-list">
        {orders.map((order) => (
          <article className="customer-order-card" key={order._id}>
            <header>
              <div>
                <span>Order #{order._id.slice(-6).toUpperCase()}</span>
                <p>{formatTimestamp(order.createdAt)}</p>
              </div>
              <strong className={`customer-order-status ${order.status.toLowerCase().replace(/\s+/g, "-")}`}>
                {order.status}
              </strong>
            </header>
            <p className="customer-order-seller">
              Seller: {order.owner?.storeName || "Shopbyte seller"}
            </p>
            {order.checkout && (
              <p className="customer-order-delivery">
                Delivering to {order.checkout.fullName} · {order.checkout.address.line1}
                {order.checkout.address.line2 ? `, ${order.checkout.address.line2}` : ""}
                , {order.checkout.address.city}, {order.checkout.address.region}{" "}
                {order.checkout.address.postalCode}, {order.checkout.address.country}
                <br />
                {order.checkout.email} · {order.checkout.phone} · {order.checkout.paymentMethod}
              </p>
            )}
            <div className="customer-order-products">
              {(order.items || [{
                product: order.product,
                quantity: order.quantity,
                unitPrice: order.product?.price,
              }]).map((item, index) => (
                <div key={`${item.product?._id || index}-${index}`}>
                  <span>{item.product?.name || "Product"} × {item.quantity}</span>
                  <span>{formatMoney(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
              {order.shippingFee > 0 && (
                <div>
                  <span>Shipping</span>
                  <span>{formatMoney(order.shippingFee)}</span>
                </div>
              )}
            </div>
            {(order.shippingCarrier || order.trackingNumber || order.trackingUrl) && (
              <p className="customer-order-tracking">
                <strong>Tracking:</strong>
                {order.shippingCarrier && <span>{order.shippingCarrier}</span>}
                {order.trackingNumber && <span>{order.trackingNumber}</span>}
                {order.trackingUrl && (
                  <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer">
                    Track shipment
                  </a>
                )}
              </p>
            )}
            <footer>
              <span>Order total</span>
              <strong>{formatMoney(order.total)}</strong>
            </footer>
            {order.status === "Out for delivery" && (
              <button
                type="button"
                className="customer-confirm-delivery"
                onClick={() => confirmDelivery(order._id)}
                disabled={confirmingOrderId === order._id}
              >
                {confirmingOrderId === order._id ? "Confirming..." : "Confirm delivered"}
              </button>
            )}
            {order.status === "Processing" && (
              <div className="customer-cancel-request">
                {order.cancellationRequestStatus === "Pending" ? (
                  <p>Your cancellation request is waiting for seller approval.</p>
                ) : (
                  <>
                    {order.cancellationRequestStatus === "Rejected" && (
                      <p>The seller declined your previous cancellation request.</p>
                    )}
                    <button
                      type="button"
                      className="customer-cancel-request-button"
                      onClick={() => requestCancellation(order._id)}
                      disabled={requestingCancellationId === order._id}
                    >
                      {requestingCancellationId === order._id
                        ? "Sending request..."
                        : order.cancellationRequestStatus === "Rejected"
                          ? "Request cancellation again"
                          : "Request cancellation"}
                    </button>
                  </>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

export default CustomerOrders;
