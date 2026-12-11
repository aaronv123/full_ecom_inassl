
import { useState } from "react";
import ProfileAvatar from "./components/ProfileAvatar.jsx";
import "./Header.css";
import shopbyteLogo from "./assets/shopbytelogo.svg";

const sellerNavItems = ["Appointments", "Dashboard", "Inventory", "Customers", "Analytics", "Orders"];

function Header({ active, onNavigate, user, cartCount = 0 }) {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const customerNavItems = ["Products", "Services", "Cart", "My orders", "My appointments"];
  const visibleNavItems = user?.role === "Customer" ? customerNavItems : sellerNavItems;

  function navigateFromAccountMenu(page) {
    setAccountMenuOpen(false);
    onNavigate(page);
  }

  return (
    <header className="top-nav">
      <button
        type="button"
        className="logo"
        aria-label="Shopbyte home"
        onClick={() => onNavigate(user ? (user.role === "Customer" ? "Products" : "Dashboard") : "Sign in")}
      >
        <img src={shopbyteLogo} alt="Shopbyte" />
      </button>
      <nav aria-label="Main navigation">
        {visibleNavItems.map((item) => (
          <button
            key={item}
            className={active === item ? "active" : ""}
            aria-current={active === item ? "page" : undefined}
            onClick={() => onNavigate(item)}
          >
            {item === "Cart" ? (
              <>Cart{cartCount > 0 && <span className="cart-count">{cartCount}</span>}</>
            ) : item}
          </button>
        ))}
      </nav>
      <div className="account-menu">
        <div className="account-summary">
          {user?.storeName && (
            <span className="account-store-name" title={user.storeName}>
              {user.storeName}
            </span>
          )}
          {user?.fullName && (
            <span className="account-user-name" title={user.fullName}>
              {user.role === "Customer" ? user.fullName : `Admin: ${user.fullName}`}
            </span>
          )}
        </div>
        <button
          className="account"
          aria-label={user?.fullName ? `Account menu for ${user.fullName}` : "Account menu"}
          aria-expanded={accountMenuOpen}
          aria-controls="account-dropdown"
          onClick={() => setAccountMenuOpen((isOpen) => !isOpen)}
        >
          <ProfileAvatar avatarId={user?.avatarId} className="profile-avatar-art--account" />
        </button>
        {accountMenuOpen && (
          <div className="account-dropdown" id="account-dropdown">
            {user?.role !== "Customer" && (
              <>
                <button onClick={() => navigateFromAccountMenu("Inventory")}>
                  Manage inventory
                </button>
                <span className="account-divider" />
              </>
            )}
            <button onClick={() => navigateFromAccountMenu("Profile")}>
              Profile settings
            </button>
            <span className="account-divider" />
            <button
              className="account-logout"
              onClick={() => navigateFromAccountMenu("Sign in")}
            >
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

export default Header;