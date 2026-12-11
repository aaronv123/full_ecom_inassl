import { useState } from "react";
import PasswordField from "../components/PasswordField.jsx";
import "./Signin.css";
import "./Register.css";
import shopbyteLogo from "../assets/shopbytelogo.svg";

function Register({ onNavigate }) {
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [accountType, setAccountType] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const formData = new FormData(event.currentTarget);
    const password = formData.get("password");
    const confirmPassword = formData.get("confirmPassword");

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || ""}/api/users`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: formData.get("fullName").trim(),
            accountType: formData.get("accountType"),
            ...(accountType === "seller"
              ? { storeName: formData.get("storeName").trim() }
              : {}),
            email: formData.get("email").trim(),
            password,
          }),
        }
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message || "Unable to create your account.");
      }
      setCreated(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="signin-page app-page-transition">
      <section className="signin-card register-card" aria-labelledby="register-title">
        <div className="signin-welcome">
          <a className="signin-brand" href="/" aria-label="Shopbyte home">
            <img src={shopbyteLogo} alt="Shopbyte" />
          </a>
          <div className="signin-welcome-copy">
            <span className="signin-eyebrow">Your Shopbyte account</span>
            <h1>Make room for what&apos;s next.</h1>
            <p>Create a Shopbyte account as a customer or seller.</p>
          </div>
          <div className="signin-note">
            <span className="signin-note-dot" />
            <span>Your business, all in one place.</span>
          </div>
        </div>

        <div className="signin-form-wrap register-form-wrap">
          <div className="signin-form-heading">
            <span className="signin-eyebrow">Get started</span>
            <h2 id="register-title">Create your account</h2>
            <p>Add your personal details to get started.</p>
          </div>

          {created ? (
            <div className="register-success" role="status">
              <p>Your account has been created successfully.</p>
              <button
                type="button"
                className="signin-submit"
                onClick={() => onNavigate("Sign in")}
              >
                Continue to sign in <span aria-hidden="true">→</span>
              </button>
            </div>
          ) : (
            <form className="signin-form register-form" onSubmit={handleSubmit}>
              <label htmlFor="register-name">Full name</label>
              <input
                id="register-name"
                name="fullName"
                type="text"
                placeholder="Enter your name"
                autoComplete="name"
                maxLength={100}
                required
              />

              <label htmlFor="register-account-type">Account type</label>
              <select
                id="register-account-type"
                name="accountType"
                value={accountType}
                onChange={(event) => setAccountType(event.target.value)}
                required
              >
                <option value="" disabled>Choose an account type</option>
                <option value="customer">Customer</option>
                <option value="seller">Seller</option>
              </select>

              {accountType === "seller" && (
                <>
                  <label htmlFor="register-store">Store name</label>
                  <input
                    id="register-store"
                    name="storeName"
                    type="text"
                    placeholder="Enter your store name"
                    autoComplete="organization"
                    maxLength={100}
                    required
                  />
                </>
              )}

              <label htmlFor="register-email">Email address</label>
              <input
                id="register-email"
                name="email"
                type="email"
                placeholder="you@company.com"
                autoComplete="email"
                maxLength={254}
                required
              />

              <label htmlFor="register-password">Password</label>
              <PasswordField
                id="register-password"
                name="password"
                placeholder="At least 8 characters"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />

              <label htmlFor="register-confirm-password">Confirm password</label>
              <PasswordField
                id="register-confirm-password"
                name="confirmPassword"
                placeholder="Re-enter your password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />

              {error && <p className="register-error" role="alert">{error}</p>}
              <button className="signin-submit" type="submit" disabled={submitting}>
                {submitting ? "Creating account..." : "Create account"}
                {!submitting && <span aria-hidden="true">→</span>}
              </button>
            </form>
          )}

          {!created && (
            <p className="signin-signup">
              Already have an account?{" "}
              <button
                type="button"
                className="signin-text-button"
                onClick={() => onNavigate("Sign in")}
              >
                Sign in
              </button>
            </p>
          )}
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

export default Register;
