import { useEffect, useState } from "react";
import { apiRequest } from "../api.js";
import "./profilesetting.css";

const emptyProfile = { fullName: "", email: "", role: "Store administrator" };

function Profilesetting({ onProfileUpdated, onAccountDeleted }) {
  const [profile, setProfile] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirmChangesOpen, setConfirmChangesOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/api/users/me")
      .then((user) => {
        if (!active) return;
        setProfile(user);
        onProfileUpdated(user);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [onProfileUpdated]);

  function handleChange(event) {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
    setMessage("");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setConfirmChangesOpen(true);
  }

  async function saveProfileChanges() {
    setSaving(true);
    setError("");
    try {
      const updatedProfile = await apiRequest("/api/users/me", {
        method: "PATCH",
        body: {
          fullName: profile.fullName,
          email: profile.email,
          ...(profile.role !== "Customer" ? { storeName: profile.storeName } : {}),
        },
      });
      setProfile(updatedProfile);
      onProfileUpdated(updatedProfile);
      setMessage("Your profile has been updated.");
      setConfirmChangesOpen(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount(event) {
    event.preventDefault();
    setDeleting(true);
    setDeleteError("");
    try {
      await apiRequest("/api/users/me", {
        method: "DELETE",
        body: { password: deletePassword },
      });
      onAccountDeleted();
    } catch (requestError) {
      setDeleteError(requestError.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="page profile-settings-page">
      <div className="page-title">
        <div>
          <h1>Profile settings</h1>
          <p>Manage your personal information.</p>
        </div>
      </div>

      <section className="profile-settings-card">
        <div className="profile-settings-heading">
          <div className="profile-avatar" aria-hidden="true">
            {profile.fullName?.trim().charAt(0).toUpperCase() || "S"}
          </div>
          <div>
            <h2>Personal information</h2>
            <p>Update the details associated with your account.</p>
          </div>
        </div>

        <form className="profile-settings-form" onSubmit={handleSubmit}>
          {profile.role === "Customer" && (
            <label>
              Customer ID
              <input type="text" value={profile.id || ""} readOnly />
            </label>
          )}
          <label>
            {profile.role === "Customer" ? "Full name" : "Admin user"}
            <input
              name="fullName"
              type="text"
              placeholder={profile.role === "Customer" ? "Enter your name" : "Enter admin user name"}
              autoComplete="name"
              maxLength={100}
              value={profile.fullName}
              onChange={handleChange}
              disabled={loading || saving}
              required
            />
          </label>
          {profile.role !== "Customer" && (
            <label>
              Store name
              <input
                name="storeName"
                type="text"
                placeholder="Enter your store name"
                autoComplete="organization"
                maxLength={100}
                value={profile.storeName || ""}
                onChange={handleChange}
                disabled={loading || saving}
                required
              />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              maxLength={254}
              value={profile.email}
              onChange={handleChange}
              disabled={loading || saving}
              required
            />
          </label>
          <label>
            Role
            <input name="role" type="text" value={profile.role} readOnly />
          </label>
          <div className="profile-settings-actions">
            <button className="profile-save-button" type="submit" disabled={loading || saving}>
              {loading ? "Loading..." : saving ? "Saving..." : "Save changes"}
            </button>
          </div>
          {error && <p className="profile-settings-message error" role="alert">{error}</p>}
          {message && <p className="profile-settings-message" role="status">{message}</p>}
        </form>

        <section className="profile-danger-zone" aria-labelledby="delete-account-heading">
          <div>
            <h2 id="delete-account-heading">Delete account</h2>
            <p>This action cannot be undone. You will need your password and must type DELETE to confirm.</p>
          </div>
          <button
            className="profile-delete-button"
            type="button"
            onClick={() => {
              setDeleteError("");
              setDeleteOpen(true);
            }}
          >
            Delete account
          </button>
        </section>
      </section>

      {confirmChangesOpen && (
        <div className="profile-confirm-backdrop" role="presentation">
          <section
            className="profile-confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-profile-title"
          >
            <h2 id="confirm-profile-title">Confirm profile changes</h2>
            <p>Save these updated account details?</p>
            <dl className="profile-change-summary">
              <div>
                <dt>{profile.role === "Customer" ? "Full name" : "Admin user"}</dt>
                <dd>{profile.fullName}</dd>
              </div>
              {profile.role !== "Customer" && (
                <div>
                  <dt>Store name</dt>
                  <dd>{profile.storeName}</dd>
                </div>
              )}
              <div>
                <dt>Email address</dt>
                <dd>{profile.email}</dd>
              </div>
            </dl>
            {error && <p className="profile-settings-message error" role="alert">{error}</p>}
            <div className="profile-delete-actions">
              <button
                type="button"
                className="profile-cancel-delete"
                onClick={() => setConfirmChangesOpen(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="button"
                className="profile-save-button"
                onClick={saveProfileChanges}
                disabled={saving}
              >
                {saving ? "Saving..." : "Confirm changes"}
              </button>
            </div>
          </section>
        </div>
      )}

      {deleteOpen && (
        <div className="profile-delete-backdrop" role="presentation">
          <section
            className="profile-delete-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
          >
            <h2 id="confirm-delete-title">Permanently delete your account?</h2>
            <p>This also permanently deletes all products, customers, orders, and active sessions owned by this account.</p>
            <form onSubmit={handleDeleteAccount}>
              <label>
                Confirm your password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(event) => setDeletePassword(event.target.value)}
                  required
                />
              </label>
              <label>
                Type DELETE to confirm
                <input
                  type="text"
                  value={deleteConfirmation}
                  onChange={(event) => setDeleteConfirmation(event.target.value)}
                  required
                />
              </label>
              {deleteError && <p className="profile-settings-message error" role="alert">{deleteError}</p>}
              <div className="profile-delete-actions">
                <button
                  type="button"
                  className="profile-cancel-delete"
                  onClick={() => {
                    setDeleteOpen(false);
                    setDeletePassword("");
                    setDeleteConfirmation("");
                    setDeleteError("");
                  }}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="profile-delete-button"
                  disabled={deleting || deleteConfirmation !== "DELETE"}
                >
                  {deleting ? "Deleting..." : "Delete permanently"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default Profilesetting;
