import { useEffect, useState } from "react";
import { apiRequest } from "../api.js";
import { useCurrency } from "../contexts/useCurrency.js";
import {
  getMonthRange,
  ordersBetween,
  revenueForOrders,
} from "../utils/storeMetrics.js";
import "./Home.css";
import laptopPhoto from "../assets/laptop-feature.avif";

function Home({ onNavigate, user }) {
  const { formatMoney } = useCurrency();
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState("");
  const [rewardsMessage, setRewardsMessage] = useState("");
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
          <p className="home-kicker">The laptop business workspace</p>
          <h1>Your laptop business,<br />all in one place.</h1>
          <p className="home-description">
            Manage products, track inventory, and keep orders and customers
            moving—all from one simple workspace.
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
              <div><strong>{currentSnapshot ? formatMoney(currentSnapshot.revenue) : "—"}</strong><small>Revenue this month</small></div>
              <div><strong>{currentSnapshot ? currentSnapshot.orders : "—"}</strong><small>Orders this month</small></div>
              <div><strong>{currentSnapshot ? currentSnapshot.unitsInStock : "—"}</strong><small>Units in stock</small></div>
            </div>
          </div>
          <img className="home-laptop-photo" src={laptopPhoto} alt="Laptop from the store's product catalog" />
          <button className="home-product-button" onClick={() => onNavigate("Products")}>Browse laptops</button>
        </div>
      </section>

      <section className="home-about" aria-labelledby="home-about-title">
        <div className="home-about-intro">
          <h2 id="home-about-title">About Shopbyte</h2>
          <p>
            Your one-stop shop for everything laptop — custom laptops,
            professional hardware services, and exclusive loyalty rewards.
            Built for creators, professionals, and gamers.
          </p>
        </div>

        <div className="home-promotions">
          <h3>Upcoming Sales &amp; Holiday Discounts</h3>
          <div className="home-promotion-grid">
            <article className="home-holiday-sale">
              <div className="home-sale-rosettes" aria-hidden="true">
                <span>LIMITED<br />OFFER</span>
                <span>HOLIDAY<br />SALE</span>
              </div>
              <span className="home-sale-label">Holiday Cyber Sale</span>
              <h4>Holiday Cyber Sale</h4>
              <ul>
                <li>Up to 30% off laptops and free service upgrades on select purchases.</li>
                <li>Get a free tech accessory bundle and cleaning kit with every laptop checkout.</li>
              </ul>
            </article>

            <article className="home-loyalty-promo">
              <h4>Loyalty Program &amp; Cards</h4>
              <p>Earn points on every buy and service.</p>
              <div className="home-loyalty-card" aria-label="Digital Shopbyte loyalty card preview">
                <span>SHOPBYTE</span>
                <strong>Digital<br />Loyalty Card</strong>
                <i aria-hidden="true" />
              </div>
              <button
                type="button"
                onClick={() => setRewardsMessage("The loyalty rewards program is coming soon.")}
              >
                Join &amp; Earn Rewards
              </button>
              {rewardsMessage && <p className="home-rewards-message" role="status">{rewardsMessage}</p>}
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
