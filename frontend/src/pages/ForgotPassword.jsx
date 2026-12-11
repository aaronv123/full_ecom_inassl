import { useState } from "react";
import "./Signin.css";
import shopbyteLogo from "../assets/shopbytelogo.svg";

function ForgotPassword({ onNavigate }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || ""}/api/users/forgot-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim() }),
        }
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message || "Unable to request a reset email.");
      }
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="signin-page app-page-transition">
      <section className="signin-card auth-single-card" aria-labelledby="forgot-title">
        <div className="signin-form-wrap">
          <a className="signin-brand auth-single-brand" href="/signin" aria-label="Shopbyte sign in">
            <img src={shopbyteLogo} alt="Shopbyte" />
          </a>
          <div className="signin-form-heading">
            <span className="signin-eyebrow">Account recovery</span>
            <h2 id="forgot-title">Reset your password</h2>
            <p>Enter your account email and we&apos;ll send a secure reset link if it matches an account.</p>
          </div>

          <form className="signin-form" onSubmit={handleSubmit}>
            <label htmlFor="forgot-email">Email address</label>
            <input
              id="forgot-email"
              name="email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            {error && <p className="signin-error" role="alert">{error}</p>}
            {message && <p className="signin-success" role="status">{message}</p>}
            <button className="signin-submit" type="submit" disabled={submitting}>
              {submitting ? "Sending..." : "Send reset link"}
            </button>
          </form>

          <p className="signin-signup">
            Remembered your password?{" "}
            <button type="button" className="signin-text-button" onClick={() => onNavigate("Sign in")}>
              Sign in
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}

export default ForgotPassword;
