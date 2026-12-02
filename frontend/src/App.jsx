import { useEffect, useState } from "react";
import Header from "./Header.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Products from "./pages/Products.jsx";
import Inventory from "./pages/Inventory.jsx";
import Services from "./pages/Services.jsx";
import Customers from "./pages/Customers.jsx";
import Analytics from "./pages/Analytics.jsx";
import Orders from "./pages/Orders.jsx";
import Home from "./pages/Home.jsx";
import Signin from "./pages/Signin.jsx";
import Register from "./pages/Register.jsx";
import Profilesetting from "./pages/Profilesetting.jsx";

function App() {
  const [active, setActive] = useState("Sign in");
  const [sessionChecked, setSessionChecked] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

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
        setActive("Dashboard");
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
      "Profile",
    ];
    const token =
      window.localStorage.getItem("shopbyte-token") ||
      window.sessionStorage.getItem("shopbyte-token");
    if (protectedPages.includes(page) && !token) {
      setActive("Sign in");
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
    }
    setActive(page);
  }

  function handleLogin(user) {
    setCurrentUser(user);
    setActive("Dashboard");
  }

  function handleAccountDeleted() {
    window.localStorage.removeItem("shopbyte-token");
    window.localStorage.removeItem("shopbyte-user");
    window.sessionStorage.removeItem("shopbyte-token");
    window.sessionStorage.removeItem("shopbyte-user");
    setCurrentUser(null);
    setActive("Home");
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
      <Header active={active} onNavigate={handleNavigate} user={currentUser} />

      <main>
        {sessionError && <p className="signin-error" role="alert">{sessionError}</p>}
        {active === "Dashboard" && <Dashboard onNavigate={handleNavigate} />}
        {active === "Products" && <Products />}
        {active === "Inventory" && <Inventory />}
        {active === "Services" && <Services />}
        {active === "Customers" && <Customers />}
        {active === "Analytics" && <Analytics />}
        {active === "Orders" && <Orders />}
        {active === "Home" && <Home onNavigate={handleNavigate} user={currentUser} />}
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
