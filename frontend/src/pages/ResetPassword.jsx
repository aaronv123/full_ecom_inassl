import { useState } from "react";
import PasswordField from "../components/PasswordField.jsx";
import "./Signin.css";
import shopbyteLogo from "../assets/shopbytelogo.svg";

function ResetPassword({ onNavigate }) {
  const [token] = useState(
    () => new URLSearchParams(window.location.search).get("token") || ""
  );
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const password = formData.get("password");
    if (password !== formData.get("confirmPassword")) {
      setError("The passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || ""}/api/users/reset-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, password }),
        }
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message || "Unable to reset your password.");
      }
      window.history.replaceState({}, "", window.location.pathname);
      setSuccess(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="signin-page app-page-transition">
      <section className="signin-card auth-single-card" aria-labelledby="reset-title">
        <div className="signin-form-wrap">
          <a className="signin-brand auth-single-brand" href="/signin" aria-label="Shopbyte sign in">
            <img src={shopbyteLogo} alt="Shopbyte" />
          </a>
          <div className="signin-form-heading">
            <span className="signin-eyebrow">Account recovery</span>
            <h2 id="reset-title">Choose a new password</h2>
            <p>Your new password must be between 8 and 128 characters.</p>
          </div>

          {!token ? (
            <div className="signin-error" role="alert">
              This reset link is missing or invalid. Request a new one from the sign-in page.
            </div>
          ) : success ? (
            <div className="signin-success" role="status">
              <p>Your password has been updated. Sign in with your new password.</p>
              <button className="signin-submit" type="button" onClick={() => onNavigate("Sign in")}>
                Continue to sign in
              </button>
            </div>
          ) : (
            <form className="signin-form" onSubmit={handleSubmit}>
              <label htmlFor="reset-password">New password</label>
              <PasswordField
                id="reset-password"
                name="password"
                placeholder="At least 8 characters"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />
              <label htmlFor="reset-confirm-password" className="reset-confirm-label">
                Confirm new password
              </label>
              <PasswordField
                id="reset-confirm-password"
                name="confirmPassword"
                placeholder="Re-enter your password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />
              {error && <p className="signin-error" role="alert">{error}</p>}
              <button className="signin-submit" type="submit" disabled={submitting}>
                {submitting ? "Updating..." : "Update password"}
              </button>
            </form>
          )}
          {!success && (
            <p className="signin-signup">
              <button type="button" className="signin-text-button" onClick={() => onNavigate("Sign in")}>
                Back to sign in
              </button>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

export default ResetPassword;
