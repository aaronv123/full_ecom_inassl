import { useState } from "react";
import PasswordField from "../components/PasswordField.jsx";
import "./Signin.css";
import shopbyteLogo from "../assets/shopbytelogo.svg";

function Signin({ onNavigate, onLogin, notice }) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const remember = formData.get("remember") === "on";

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || ""}/api/users/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: formData.get("email").trim(),
            password: formData.get("password"),
          }),
        }
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message || "Unable to sign in.");
      }

      const storage = remember ? window.localStorage : window.sessionStorage;
      const otherStorage = remember ? window.sessionStorage : window.localStorage;
      otherStorage.removeItem("shopbyte-token");
      otherStorage.removeItem("shopbyte-user");
      storage.setItem("shopbyte-token", result.token);
      storage.setItem("shopbyte-user", JSON.stringify(result.user));
      onLogin(result.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="signin-page app-page-transition">
      <section className="signin-card" aria-labelledby="signin-title">
        <div className="signin-welcome">
          <a className="signin-brand" href="/" aria-label="Shopbyte home">
            <img src={shopbyteLogo} alt="Shopbyte" />
          </a>

          <div className="signin-welcome-copy">
            <span className="signin-eyebrow">Your seller workspace</span>
            <h1>Good to have you back.</h1>
            <p>
              Pick up where you left off and keep your store moving forward.
            </p>
          </div>

          <div className="signin-note">
            <span className="signin-note-dot" />
            <span>Your business, all in one place.</span>
          </div>
        </div>

        <div className="signin-form-wrap">
          <div className="signin-form-heading">
            <span className="signin-eyebrow">Welcome back</span>
            <h2 id="signin-title">Sign in to your account</h2>
            <p>Enter your details below to access your dashboard.</p>
          </div>

          <form className="signin-form" onSubmit={handleSubmit}>
            <label htmlFor="signin-email">Email address</label>
            <input
              id="signin-email"
              name="email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              required
            />

            <div className="signin-password-label">
              <label htmlFor="signin-password">Password</label>
              <button
                type="button"
                className="signin-text-button"
                onClick={() => onNavigate("Forgot password")}
              >
                Forgot password?
              </button>
            </div>
            <PasswordField
              id="signin-password"
              name="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            <label className="signin-remember">
              <input type="checkbox" name="remember" />
              <span>Remember me</span>
            </label>

            {notice && <p className="signin-info" role="status">{notice}</p>}
            {error && <p className="signin-error" role="alert">{error}</p>}
            <button className="signin-submit" type="submit" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
              {!submitting && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <p className="signin-signup">
            New to Shopbyte?{" "}
            <button
              type="button"
              className="signin-text-button"
              onClick={() => onNavigate("Register")}
            >
              Create an account
            </button>
          </p>
          <p className="signin-terms">
            By continuing, you agree to Shopbyte&apos;s{" "}
            <button type="button" className="signin-text-button" onClick={() => onNavigate("Terms")}>
              terms
            </button>{" "}
            and{" "}
            <button type="button" className="signin-text-button" onClick={() => onNavigate("Privacy")}>
              privacy policy
            </button>.
          </p>
        </div>
      </section>
    </main>
  );
}

export default Signin;
