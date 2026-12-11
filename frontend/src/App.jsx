import { useEffect, useState } from "react";
import Header from "./Header.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Inventory from "./pages/Inventory.jsx";
import Services from "./pages/Services.jsx";
import Customers from "./pages/Customers.jsx";
import Analytics from "./pages/Analytics.jsx";
import Orders from "./pages/Orders.jsx";
import Signin from "./pages/Signin.jsx";
import Register from "./pages/Register.jsx";
import Profilesetting from "./pages/Profilesetting.jsx";
import Cart from "./pages/Cart.jsx";
import CustomerOrders from "./pages/CustomerOrders.jsx";
import CustomerProducts from "./pages/CustomerProducts.jsx";
import Appointments from "./pages/Appointments.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import LegalInfo from "./pages/LegalInfo.jsx";
import CurrencyTools from "./components/CurrencyTools.jsx";
import SiteFooter from "./components/SiteFooter.jsx";
import { getCartQuantityLimit } from "./utils/cartQuantityLimit.js";

const pageRoutes = {
  "Sign in": "/",
  Register: "/register",
  "Forgot password": "/forgot-password",
  "Reset password": "/reset-password",
  Terms: "/terms",
  Privacy: "/privacy",
  Dashboard: "/dashboard",
  Inventory: "/inventory",
  Customers: "/customers",
  Analytics: "/analytics",
  Orders: "/orders",
  Products: "/products",
  Services: "/services",
  Cart: "/cart",
  "My orders": "/my-orders",
  Appointments: "/appointments",
  "My appointments": "/my-appointments",
  Profile: "/profile",
};

const routePages = Object.fromEntries(
  Object.entries(pageRoutes).map(([page, path]) => [path, page])
);
routePages["/signin"] = "Sign in";

const protectedPages = new Set([
  "Dashboard",
  "Products",
  "Inventory",
  "Services",
  "Customers",
  "Analytics",
  "Orders",
  "Cart",
  "My orders",
  "Appointments",
  "My appointments",
  "Profile",
]);
const customerPages = new Set([
  "Products",
  "Services",
  "Cart",
  "My orders",
  "My appointments",
  "Profile",
]);
const sellerPages = new Set([
  "Dashboard",
  "Inventory",
  "Customers",
  "Analytics",
  "Orders",
  "Appointments",
  "Profile",
]);

function pageFromLocation() {
  return routePages[window.location.pathname] || "Not found";
}

function defaultPageForUser(user) {
  return user?.role === "Customer" ? "Products" : "Dashboard";
}

function resolvePage(page, user, token) {
  if (protectedPages.has(page) && !token) return "Sign in";
  if (user && page === "Sign in") return defaultPageForUser(user);
  if (user && protectedPages.has(page)) {
    const allowedPages = user.role === "Customer" ? customerPages : sellerPages;
    if (!allowedPages.has(page)) return defaultPageForUser(user);
  }
  return page;
}

function syncBrowserPath(page, replace = false) {
  const path = pageRoutes[page];
  if (!path || window.location.pathname === path) return;
  const method = replace ? "replaceState" : "pushState";
  window.history[method]({}, "", path);
}

function getSavedCart(userId) {
  try {
    const savedCart = JSON.parse(
      window.localStorage.getItem(`shopbyte-cart-${userId}`) || "[]"
    );
    return Array.isArray(savedCart)
      ? savedCart.filter(
          (item) =>
            item?.product?._id &&
            Number.isFinite(item.product.price) &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0 &&
            item.quantity <= 100
        )
      : [];
  } catch {
    return [];
  }
}

function App() {
  const [active, setActive] = useState(pageFromLocation);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    const token =
      window.localStorage.getItem("shopbyte-token") ||
      window.sessionStorage.getItem("shopbyte-token");

    async function restoreSession() {
      if (!token) {
        const requestedPage = pageFromLocation();
        const nextPage = resolvePage(requestedPage, null, null);
        setActive(nextPage);
        syncBrowserPath(nextPage, true);
        setSessionChecked(true);
        return;
      }

      let response;
      try {
        response = await fetch(
          `${import.meta.env.VITE_API_URL || ""}/api/users/me`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } catch {
        if (!cancelled) {
          setSessionError("Could not verify the saved session. Check that the API server is running.");
          setActive("Sign in");
          syncBrowserPath("Sign in", true);
        }
        return;
      }

      if (response.status === 401) {
        window.localStorage.removeItem("shopbyte-token");
        window.localStorage.removeItem("shopbyte-user");
        window.sessionStorage.removeItem("shopbyte-token");
        window.sessionStorage.removeItem("shopbyte-user");
        setActive("Sign in");
        syncBrowserPath("Sign in", true);
        return;
      }
      if (!response.ok) {
        if (!cancelled) {
          setSessionError("Could not verify the saved session.");
          setActive("Sign in");
          syncBrowserPath("Sign in", true);
        }
        return;
      }

      const user = await response.json();
      if (!cancelled) {
        setCurrentUser(user);
        setCart(getSavedCart(user.id));
        const requestedPage = pageFromLocation();
        const nextPage = resolvePage(requestedPage, user, token);
        setActive(nextPage);
        syncBrowserPath(nextPage, true);
      }
    }

    restoreSession()
      .catch((error) => {
        if (!cancelled) {
          console.error("Could not restore the saved session.", error);
          setSessionError("Could not verify the saved session.");
          setActive("Sign in");
          syncBrowserPath("Sign in", true);
        }
      })
      .finally(() => {
        if (!cancelled) setSessionChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function handlePopState() {
      if (!sessionChecked) return;
      const token =
        window.localStorage.getItem("shopbyte-token") ||
        window.sessionStorage.getItem("shopbyte-token");
      const requestedPage = pageFromLocation();
      const nextPage = resolvePage(requestedPage, currentUser, token);
      setActive(nextPage);
      syncBrowserPath(nextPage, true);
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [currentUser, sessionChecked]);

  useEffect(() => {
    function handleExpiredSession() {
      window.localStorage.removeItem("shopbyte-token");
      window.localStorage.removeItem("shopbyte-user");
      window.sessionStorage.removeItem("shopbyte-token");
      window.sessionStorage.removeItem("shopbyte-user");
      setCurrentUser(null);
      setCart([]);
      setActive("Sign in");
      syncBrowserPath("Sign in", true);
    }

    window.addEventListener("shopbyte-session-expired", handleExpiredSession);
    return () => {
      window.removeEventListener("shopbyte-session-expired", handleExpiredSession);
    };
  }, []);

  useEffect(() => {
    let timeout;
    function handleNotice(event) {
      if (typeof event.detail !== "string" || !event.detail) return;
      setNotice(event.detail);
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => setNotice(""), 3500);
    }

    window.addEventListener("shopbyte-notice", handleNotice);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("shopbyte-notice", handleNotice);
    };
  }, []);

  function handleNavigate(page) {
    let token =
      window.localStorage.getItem("shopbyte-token") ||
      window.sessionStorage.getItem("shopbyte-token");

    if (page === "Sign in") {
      if (token) {
        fetch(`${import.meta.env.VITE_API_URL || ""}/api/users/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }).then((response) => {
          if (!response.ok) console.error("Could not invalidate the server session.");
        }).catch((error) => {
          console.error("Could not reach the server to invalidate the session.", error);
        });
      }
      window.localStorage.removeItem("shopbyte-token");
      window.localStorage.removeItem("shopbyte-user");
      window.sessionStorage.removeItem("shopbyte-token");
      window.sessionStorage.removeItem("shopbyte-user");
      setCurrentUser(null);
      setCart([]);
      token = null;
    }
    const nextPage = resolvePage(page, page === "Sign in" ? null : currentUser, token);
    setActive(nextPage);
    syncBrowserPath(nextPage);
  }

  function handleLogin(user) {
    setCurrentUser(user);
    setCart(getSavedCart(user.id));
    const page = defaultPageForUser(user);
    setActive(page);
    syncBrowserPath(page);
  }

  function saveCart(nextCart) {
    setCart(nextCart);
    if (currentUser) {
      window.localStorage.setItem(
        `shopbyte-cart-${currentUser.id}`,
        JSON.stringify(nextCart)
      );
    }
  }

  function addToCart(product) {
    const quantityLimit = getCartQuantityLimit(product.stock);
    const existing = cart.find((item) => item.product._id === product._id);
    if (quantityLimit === 0 || (existing && existing.quantity >= quantityLimit)) {
      const message = quantityLimit === 0
        ? `${product.name} is out of stock.`
        : quantityLimit === 100 && product.stock > 100
          ? "Cart quantity limit reached."
          : `Only ${quantityLimit} unit${quantityLimit === 1 ? "" : "s"} of ${product.name} available.`;
      window.dispatchEvent(new CustomEvent("shopbyte-notice", { detail: message }));
      return false;
    }

    const nextCart = existing
      ? cart.map((item) =>
          item.product._id === product._id
            ? { ...item, product, quantity: item.quantity + 1 }
            : item
        )
      : [...cart, { product, quantity: 1 }];
    saveCart(nextCart);
    window.dispatchEvent(
      new CustomEvent("shopbyte-notice", { detail: `${product.name} added to cart.` })
    );
    return true;
  }

  function handleAccountDeleted() {
    window.localStorage.removeItem("shopbyte-token");
    window.localStorage.removeItem("shopbyte-user");
    window.sessionStorage.removeItem("shopbyte-token");
    window.sessionStorage.removeItem("shopbyte-user");
    if (currentUser) {
      window.localStorage.removeItem(`shopbyte-cart-${currentUser.id}`);
    }
    setCurrentUser(null);
    setCart([]);
    setActive("Sign in");
    syncBrowserPath("Sign in", true);
  }

  if (!sessionChecked) {
    return (
      <div className="app-page-with-footer">
        <main className="signin-page app-page-transition" aria-busy="true">
          <p className="session-loader"><span /> Checking your saved session…</p>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (active === "Sign in") {
    return (
      <div className="app-page-with-footer">
        <Signin onNavigate={handleNavigate} onLogin={handleLogin} notice={sessionError} />
        <SiteFooter />
      </div>
    );
  }

  if (active === "Register") {
    return (
      <div className="app-page-with-footer">
        <Register onNavigate={handleNavigate} />
        <SiteFooter />
      </div>
    );
  }

  if (active === "Forgot password") {
    return (
      <div className="app-page-with-footer">
        <ForgotPassword onNavigate={handleNavigate} />
        <SiteFooter />
      </div>
    );
  }

  if (active === "Reset password") {
    return (
      <div className="app-page-with-footer">
        <ResetPassword onNavigate={handleNavigate} />
        <SiteFooter />
      </div>
    );
  }

  if (active === "Terms" || active === "Privacy") {
    return (
      <div className="app-page-with-footer">
        <LegalInfo page={active} onNavigate={handleNavigate} />
        <SiteFooter />
      </div>
    );
  }

  if (active === "Not found") {
    return (
      <div className="app-page-with-footer">
        <main className="signin-page app-page-transition">
          <section className="signin-card auth-single-card">
            <div className="signin-form-wrap">
              <h1>Page not found</h1>
              <p className="signin-form-heading">That page doesn&apos;t exist or may have moved.</p>
              <button className="signin-submit" onClick={() => handleNavigate(currentUser ? defaultPageForUser(currentUser) : "Sign in")}>
                Return to Shopbyte
              </button>
            </div>
          </section>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="shop-shell">
      <Header
        active={active}
        onNavigate={handleNavigate}
        user={currentUser}
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
      />
      <CurrencyTools />

      <main className="shop-main">
        {notice && (
          <div className="app-toast" role="status">
            <span>{notice}</span>
            <button type="button" aria-label="Dismiss notification" onClick={() => setNotice("")}>
              ×
            </button>
          </div>
        )}
        {sessionError && <p className="signin-error" role="alert">{sessionError}</p>}
        <div className="app-page-transition" key={active}>
          {active === "Dashboard" && <Dashboard onNavigate={handleNavigate} />}
          {active === "Products" && currentUser?.role === "Customer" && (
            <CustomerProducts onAddToCart={addToCart} cart={cart} />
          )}
          {active === "Inventory" && currentUser?.role !== "Customer" && <Inventory />}
          {active === "Services" && currentUser?.role === "Customer" && (
            <Services onNavigate={handleNavigate} />
          )}
          {active === "Customers" && currentUser?.role !== "Customer" && <Customers />}
          {active === "Analytics" && currentUser?.role !== "Customer" && <Analytics />}
          {active === "Orders" && currentUser?.role !== "Customer" && <Orders />}
          {active === "Cart" && (
            currentUser?.role === "Customer" && (
              <Cart
                items={cart}
                onCartChange={saveCart}
                user={currentUser}
                onOrderPlaced={() => handleNavigate("My orders")}
              />
            )
          )}
          {active === "My orders" && currentUser?.role === "Customer" && <CustomerOrders />}
          {(active === "Appointments" || active === "My appointments") && (
            <Appointments user={currentUser} onNavigate={handleNavigate} />
          )}
          {active === "Profile" && (
            <Profilesetting
              onProfileUpdated={setCurrentUser}
              onAccountDeleted={handleAccountDeleted}
            />
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
export default App;
