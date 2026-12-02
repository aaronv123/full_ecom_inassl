import { useEffect, useState } from "react";
import { apiRequest } from "../api.js";
import {
  currency,
  getMonthRange,
  ordersBetween,
  revenueForOrders,
} from "../utils/storeMetrics.js";
import "./Home.css";
import laptopPhoto from "../assets/laptop-feature.avif";

function Home({ onNavigate, user }) {
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState("");
  const userId = user?.id;
  const currentSnapshot = snapshot?.userId === userId ? snapshot : null;
  const snapshotError = error?.userId === userId ? error.message : "";
  const loading = Boolean(userId && !currentSnapshot && !snapshotError);

  useEffect(() => {
    let active = true;

    if (!userId) {
      return () => {
        active = false;
      };
    }

    Promise.all([apiRequest("/api/orders"), apiRequest("/api/products")])
      .then(([orders, products]) => {
        const { start, end } = getMonthRange();
        const monthOrders = ordersBetween(orders, start, end);

        if (active) {
          setSnapshot({
            userId,
            revenue: revenueForOrders(monthOrders),
            orders: monthOrders.length,
            unitsInStock: products.reduce((sum, product) => sum + product.stock, 0),
          });
        }
      })
      .catch((requestError) => {
        if (active) setError({ userId, message: requestError.message });
      });

    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-copy">
          <p className="home-kicker">Your seller workspace</p>
          <h1>Your store, at<br />your fingertips.</h1>
          <p className="home-description">
            Manage your products, inventory, customers, and orders from one
            place. Everything you need to keep your laptop business moving.
          </p>
          <button className="home-button" onClick={() => onNavigate("Dashboard")}>Open dashboard</button>
        </div>

        <div className="home-product">
          <div className="home-product-copy">
            <span>Store snapshot</span>
            <h2>Your business at a glance.</h2>
            <p>Performance so far this month</p>
            {!user && (
              <p className="seller-snapshot-message">Sign in to view your store metrics.</p>
            )}
            {snapshotError && <p className="seller-snapshot-error" role="alert">{snapshotError}</p>}
            {loading && <p className="seller-snapshot-message">Loading store data…</p>}
            <div className="seller-snapshot">
              <div><strong>{currentSnapshot ? currency.format(currentSnapshot.revenue) : "—"}</strong><small>Revenue this month</small></div>
              <div><strong>{currentSnapshot ? currentSnapshot.orders : "—"}</strong><small>Orders this month</small></div>
              <div><strong>{currentSnapshot ? currentSnapshot.unitsInStock : "—"}</strong><small>Units in stock</small></div>
            </div>
          </div>
          <img className="home-laptop-photo" src={laptopPhoto} alt="Laptop from the store's product catalog" />
          <button className="home-product-button" onClick={() => onNavigate("Products")}>Manage inventory</button>
        </div>
      </section>
    </div>
  );
}

export default Home;
