import { useEffect, useState } from "react";
import Header from "./Header.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Inventory from "./pages/Inventory.jsx";
import Services from "./pages/Services.jsx";
import Customers from "./pages/Customers.jsx";
import Analytics from "./pages/Analytics.jsx";
import Orders from "./pages/Orders.jsx";
import Home from "./pages/Home.jsx";
import Signin from "./pages/Signin.jsx";
import Register from "./pages/Register.jsx";
import Profilesetting from "./pages/Profilesetting.jsx";
import Cart from "./pages/Cart.jsx";
import CustomerOrders from "./pages/CustomerOrders.jsx";
import CustomerProducts from "./pages/CustomerProducts.jsx";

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
  const [active, setActive] = useState("Sign in");
  const [sessionChecked, setSessionChecked] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [cart, setCart] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const token =
      window.localStorage.getItem("shopbyte-token") ||
      window.sessionStorage.getItem("shopbyte-token");

    async function restoreSession() {
      if (!token) {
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
        }
        return;
      }

      if (response.status === 401) {
        window.localStorage.removeItem("shopbyte-token");
        window.localStorage.removeItem("shopbyte-user");
        window.sessionStorage.removeItem("shopbyte-token");
        window.sessionStorage.removeItem("shopbyte-user");
        return;
      }
      if (!response.ok) {
        if (!cancelled) setSessionError("Could not verify the saved session.");
        return;
      }

      const user = await response.json();
      if (!cancelled) {
        setCurrentUser(user);
        setCart(getSavedCart(user.id));
        setActive(user.role === "Customer" ? "Products" : "Dashboard");
      }
    }

    restoreSession()
      .catch((error) => {
        if (!cancelled) {
          console.error("Could not restore the saved session.", error);
          setSessionError("Could not verify the saved session.");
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
    function handleExpiredSession() {
      window.localStorage.removeItem("shopbyte-token");
      window.localStorage.removeItem("shopbyte-user");
      window.sessionStorage.removeItem("shopbyte-token");
      window.sessionStorage.removeItem("shopbyte-user");
      setCurrentUser(null);
      setCart([]);
      setActive("Sign in");
    }

    window.addEventListener("shopbyte-session-expired", handleExpiredSession);
    return () => {
      window.removeEventListener("shopbyte-session-expired", handleExpiredSession);
    };
  }, []);

  function handleNavigate(page) {
    const protectedPages = [
      "Dashboard",
      "Products",
      "Inventory",
      "Services",
      "Customers",
      "Analytics",
      "Orders",
      "Cart",
      "My orders",
      "Profile",
    ];
    const token =
      window.localStorage.getItem("shopbyte-token") ||
      window.sessionStorage.getItem("shopbyte-token");
    if (protectedPages.includes(page) && !token) {
      setActive("Sign in");
      return;
    }
    const customerPages = ["Products", "Services", "Cart", "My orders", "Profile"];
    const sellerPages = ["Dashboard", "Inventory", "Customers", "Analytics", "Orders", "Profile"];
    const allowedPages = currentUser?.role === "Customer" ? customerPages : sellerPages;
    if (currentUser && page !== "Sign in" && !allowedPages.includes(page)) {
      setActive(currentUser.role === "Customer" ? "Products" : "Dashboard");
      return;
    }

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
    }
    setActive(page);
  }

  function handleLogin(user) {
    setCurrentUser(user);
    setCart(getSavedCart(user.id));
    setActive(user.role === "Customer" ? "Products" : "Dashboard");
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
    const existing = cart.find((item) => item.product._id === product._id);
    const nextCart = existing
      ? cart.map((item) =>
          item.product._id === product._id
            ? { ...item, product, quantity: item.quantity + 1 }
            : item
        )
      : [...cart, { product, quantity: 1 }];
    saveCart(nextCart);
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
  }

  if (!sessionChecked) {
    return <main className="signin-page"><p>Checking your session…</p></main>;
  }

  if (active === "Sign in") {
    return <Signin onNavigate={handleNavigate} onLogin={handleLogin} />;
  }

  if (active === "Register") {
    return <Register onNavigate={handleNavigate} />;
  }

  return (
    <div className="shop-shell">
      <Header
        active={active}
        onNavigate={handleNavigate}
        user={currentUser}
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
      />

      <main>
        {sessionError && <p className="signin-error" role="alert">{sessionError}</p>}
        {active === "Dashboard" && <Dashboard onNavigate={handleNavigate} />}
        {active === "Products" && currentUser?.role === "Customer" && (
          <CustomerProducts onAddToCart={addToCart} />
        )}
        {active === "Inventory" && currentUser?.role !== "Customer" && <Inventory />}
        {active === "Services" && currentUser?.role === "Customer" && <Services />}
        {active === "Customers" && currentUser?.role !== "Customer" && <Customers />}
        {active === "Analytics" && currentUser?.role !== "Customer" && <Analytics />}
        {active === "Orders" && currentUser?.role !== "Customer" && <Orders />}
        {active === "Cart" && (
          currentUser?.role === "Customer" && (
            <Cart
              items={cart}
              onCartChange={saveCart}
              onOrderPlaced={() => handleNavigate("My orders")}
            />
          )
        )}
        {active === "My orders" && currentUser?.role === "Customer" && <CustomerOrders />}
        {active === "Home" && !currentUser && (
          <Home onNavigate={handleNavigate} user={currentUser} />
        )}
        {active === "Profile" && (
          <Profilesetting
            onProfileUpdated={setCurrentUser}
            onAccountDeleted={handleAccountDeleted}
          />
        )}
      </main>
    </div>
  );
}
export default App;
