import { useCrudResource } from "../hooks/useCrudResource.js";
import {
  getBestSellingProducts,
  getMonthRange,
  getMonthRevenueBuckets,
  getReturningCustomerRate,
  ordersBetween,
  revenueForOrders,
} from "../utils/storeMetrics.js";
import { useCurrency } from "../contexts/useCurrency.js";
import { convertCurrency, exchangeRateLabel } from "../utils/currency.js";
import { Metric, Panel } from "../components/DashboardParts.jsx";
import "./Analytics.css";

const orderStatuses = ["Processing", "Shipped", "Out for delivery", "Delivered", "Cancelled"];

function percentageChange(current, previous) {
  if (previous === 0) return current > 0 ? "New" : "0%";
  const percent = ((current - previous) / previous) * 100;
  return `${percent > 0 ? "+" : ""}${percent.toFixed(1)}%`;
}

function Analytics() {
  const { displayCurrency, formatMoney } = useCurrency();
  const { items: orders, loading, error: ordersError } = useCrudResource("/api/orders");
  const now = new Date();
  const { start: monthStart, end: nextMonthStart, previousStart } = getMonthRange(now);
  const monthOrders = ordersBetween(orders, monthStart, nextMonthStart);
  const previousMonthOrders = ordersBetween(orders, previousStart, monthStart);
  const revenue = revenueForOrders(monthOrders);
  const previousRevenue = revenueForOrders(previousMonthOrders);
  const billableOrders = monthOrders.filter((order) => order.status !== "Cancelled");
  const averageOrderValue = billableOrders.length ? revenue / billableOrders.length : 0;
  const returningCustomers = getReturningCustomerRate(monthOrders);
  const bestSellers = getBestSellingProducts(monthOrders).slice(0, 10);
  const revenueBuckets = getMonthRevenueBuckets(orders, now);
  const maxRevenue = Math.max(...revenueBuckets.map((bucket) => bucket.amount), 1);
  const requestError = ordersError;

  function exportReport() {
    const rows = [
      ["Metric", "Value"],
      ["Currency", displayCurrency],
      ["Exchange rate", exchangeRateLabel],
      [`Revenue this month (${displayCurrency})`, convertCurrency(revenue, "USD", displayCurrency).toFixed(2)],
      ["Orders this month", monthOrders.length],
      [`Average order value (${displayCurrency})`, convertCurrency(averageOrderValue, "USD", displayCurrency).toFixed(2)],
      ["Returning customer rate", `${returningCustomers.rate}%`],
      [],
      ["Best-selling product", "Units sold", `Revenue (${displayCurrency})`],
      ...bestSellers.map((product) => [
        product.name,
        product.units,
        convertCurrency(product.revenue, "USD", displayCurrency).toFixed(2),
      ]),
    ];
    const csv = rows.map((row) =>
      row.map((value) => {
        const cell = String(value ?? "");
        const safeCell = /^[=+\-@]/.test(cell) ? `'${cell}` : cell;
        return `"${safeCell.replace(/"/g, '""')}"`;
      }).join(",")
    ).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `shopbyte-report-${now.toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page analytics-page" aria-busy={loading}>
      <div className="page-title">
        <div>
          <h1>Turn insights into next sales.</h1>
          <p>Analytics / {new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" }).format(monthStart)} – {now.toLocaleDateString()}</p>
        </div>
        <button className="small-button" onClick={exportReport}>Export report</button>
      </div>
      {requestError && <p className="crud-message error" role="alert">{requestError}</p>}
      <section className="metric-grid">
        <Metric
          label="Revenue this month"
          value={formatMoney(revenue)}
          change={percentageChange(revenue, previousRevenue)}
          caption="vs. last month"
        />
        <Metric label="Orders this month" value={monthOrders.length} caption={`${billableOrders.length} non-cancelled`} />
        <Metric label="Average order value" value={formatMoney(averageOrderValue)} caption="Non-cancelled orders" />
        <Metric
          label="Returning customer rate"
          value={`${returningCustomers.rate}%`}
          caption={`${returningCustomers.returningCount} of ${returningCustomers.customerCount} customers`}
        />
      </section>
      <section className="analytics-layout">
        <Panel
          title="Revenue performance"
          caption={`${new Intl.DateTimeFormat("en-US", { month: "long" }).format(now)} · ${formatMoney(revenue)}`}
          className="revenue analytics-chart"
        >
          <div className="analytics-bars">
            {revenueBuckets.map((bucket) => (
              <div className={bucket.isCurrent ? "current" : ""} key={bucket.label}>
                <strong>{formatMoney(bucket.amount)}</strong>
                <i style={{ height: bucket.amount ? `${Math.max(7, (bucket.amount / maxRevenue) * 100)}%` : "0%" }} />
                <span>{bucket.label}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Order status" caption={`${monthOrders.length} orders this month`} className="analytics-status-panel">
          <div className="order-status-list">
            {orderStatuses.map((status) => {
              const count = monthOrders.filter((order) => order.status === status).length;
              const percent = monthOrders.length ? (count / monthOrders.length) * 100 : 0;
              return (
                <div className="order-status-item" key={status}>
                  <span><b>{status}</b><b>{count}</b></span>
                  <i><b className={`status-fill ${status.toLowerCase()}`} style={{ width: `${percent}%` }} /></i>
                </div>
              );
            })}
          </div>
          <div className="insight">
            <h3>{returningCustomers.rate}% returning customers</h3>
            <p>Calculated from this month&apos;s non-cancelled orders. Encourage repeat purchases with thoughtful follow-up.</p>
          </div>
        </Panel>
      </section>
      <Panel title="Best-selling products" caption="Top 10 by units sold this month" className="analytics-best">
        {bestSellers.length ? (
          <div className="analytics-best-scroll" role="region" aria-label="Best-selling products" tabIndex={0}>
            <div className="table">
              <div className="table-row table-head"><b>Product</b><b>Units sold</b><b>Revenue</b></div>
              {bestSellers.map((product) => (
                <div className="table-row" key={product.id}>
                  <span>{product.name}</span>
                  <span>{product.units}</span>
                  <span>{formatMoney(product.revenue)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : <p className="crud-empty">Product sales will appear after you create orders.</p>}
      </Panel>
    </div>
  );
}

export default Analytics;
