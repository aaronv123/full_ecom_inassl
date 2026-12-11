import { Metric, Panel } from "../components/DashboardParts.jsx";
import { useCrudResource } from "../hooks/useCrudResource.js";
import {
  getMonthRange,
  getMonthRevenueBuckets,
  ordersBetween,
  revenueForOrders,
} from "../utils/storeMetrics.js";
import { useCurrency } from "../contexts/useCurrency.js";
import "./Dashboard.css";

function percentageChange(current, previous) {
  if (previous === 0) return current > 0 ? "New" : "0%";
  const percent = ((current - previous) / previous) * 100;
  return `${percent > 0 ? "+" : ""}${percent.toFixed(1)}%`;
}

function Dashboard({ onNavigate }) {
  const { formatMoney } = useCurrency();
  const {
    items: orders,
    loading: ordersLoading,
    error: ordersError,
    refresh: refreshOrders,
  } = useCrudResource("/api/orders");
  const {
    items: customers,
    loading: customersLoading,
    error: customersError,
    refresh: refreshCustomers,
  } = useCrudResource("/api/customers");
  const {
    items: products,
    loading: productsLoading,
    error: productsError,
    refresh: refreshProducts,
  } = useCrudResource("/api/products");
  const now = new Date();
  const { start: monthStart, end: nextMonthStart, previousStart } = getMonthRange(now);
  const currentMonthOrders = ordersBetween(orders, monthStart, nextMonthStart);
  const previousMonthOrders = ordersBetween(orders, previousStart, monthStart);
  const currentRevenue = revenueForOrders(currentMonthOrders);
  const previousRevenue = revenueForOrders(previousMonthOrders);
  const newCustomers = customers.filter((customer) => {
    const createdAt = new Date(customer.createdAt);
    return createdAt >= monthStart && createdAt < nextMonthStart;
  }).length;
  const lowStockProducts = products
    .filter((product) => product.stock <= 5)
    .sort((first, second) => first.stock - second.stock)
    .slice(0, 3);
  const unitsInStock = products.reduce((sum, product) => sum + product.stock, 0);
  const recentOrders = [...orders]
    .sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt))
    .slice(0, 10);
  const weeks = getMonthRevenueBuckets(orders, now);
  const maxWeeklyRevenue = Math.max(...weeks.map((week) => week.amount), 1);
  const loading = ordersLoading || customersLoading || productsLoading;
  const error = ordersError || customersError || productsError;
  const monthName = new Intl.DateTimeFormat("en-US", { month: "long" }).format(now);

  return (
    <div className="page dashboard-page">
      <div className="page-title">
        <div>
          <h1>Your business at a glance.</h1>
          <p>Dashboard / {monthName} 1–{now.getDate()}, {now.getFullYear()}</p>
        </div>
        <button className="small-button" onClick={() => onNavigate("Analytics")}>View report</button>
      </div>
      {error ? (
        <div className="dashboard-load-error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="small-button"
            disabled={loading}
            onClick={() => Promise.all([refreshOrders(), refreshCustomers(), refreshProducts()])}
          >
            {loading ? "Retrying..." : "Try again"}
          </button>
        </div>
      ) : loading ? (
        <div className="dashboard-skeleton" role="status" aria-label="Loading dashboard data">
          <div className="skeleton-metrics">
            <i /><i /><i /><i />
          </div>
          <div className="skeleton-panels">
            <i /><i />
          </div>
          <i className="skeleton-orders" />
        </div>
      ) : (
        <>
      <section className="metric-grid">
        <Metric
          label="Revenue this month"
          value={formatMoney(currentRevenue)}
          change={percentageChange(currentRevenue, previousRevenue)}
          caption="vs. last month"
        />
        <Metric
          label="Orders this month"
          value={currentMonthOrders.length}
          caption={`${currentMonthOrders.filter((order) => order.status === "Processing").length} processing`}
        />
        <Metric label="New customers" value={newCustomers} caption={`${customers.length} total customers`} />
        <Metric label="Units in stock" value={unitsInStock} caption={`Across ${products.length} products`} />
      </section>
      <section className="dashboard-layout">
        <Panel title="Revenue overview" caption={`${monthName} sales by period`} className="revenue">
          <div className="week-chart">
            {weeks.map((week) => (
              <div className={`week-column${week.isCurrent ? " current" : ""}`} key={week.label}>
                <strong>{formatMoney(week.amount)}</strong>
                <div className="week-track">
                  <i style={{ height: week.amount ? `${Math.max(7, (week.amount / maxWeeklyRevenue) * 100)}%` : "0%" }} />
                </div>
                <span>{week.label}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel
          title="Keep your next sale ready."
          caption={`${lowStockProducts.length} low-stock products`}
          className="spotlight"
        >
          {lowStockProducts.length ? (
            <div className="stock-list">
              {lowStockProducts.map((product) => (
                <span key={product._id}><b>{product.name}</b><b>{product.stock} left</b></span>
              ))}
            </div>
          ) : <p>No low-stock products right now.</p>}
          <button className="panel-link" onClick={() => onNavigate("Inventory")}>Review inventory</button>
        </Panel>
      </section>
      <section className="bottom-grid">
        <Panel
          title="Recent orders"
          caption={`Latest ${recentOrders.length} of ${orders.length}`}
          className="orders-panel"
        >
          {recentOrders.length ? (
            <div className="dashboard-orders-scroll" role="region" aria-label="Recent orders" tabIndex={0}>
              <div className="table">
                <div className="table-row table-head"><b>Order</b><b>Customer</b><b>Product</b><b>Total</b><b>Status</b></div>
                {recentOrders.map((order) => (
                  <div className="table-row" key={order._id}>
                    <span>#{order._id.slice(-6).toUpperCase()}</span>
                    <span>{order.customer?.fullName || order.buyer?.fullName || "Unavailable"}</span>
                    <span>
                      {order.items?.length
                        ? order.items.map((item) =>
                            `${item.product?.name || "Unavailable"} · ${item.quantity}`
                          ).join(", ")
                        : `${order.product?.name || "Unavailable"} · ${order.quantity} unit(s)`}
                    </span>
                    <span>{formatMoney(order.total)}</span>
                    <span className={`status ${order.status.toLowerCase()}`}>{order.status}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <p className="crud-empty">Your saved orders will appear here.</p>}
        </Panel>
      </section>
        </>
      )}
    </div>
  );
}

export default Dashboard;
