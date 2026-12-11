import { useEffect, useState } from "react";
import { apiRequest } from "../api.js";
import { useCurrency } from "../contexts/useCurrency.js";
import "./Appointments.css";

function formatAppointmentTime(time) {
  const [hour, minute] = time.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

function formatAppointmentDate(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function statusClass(status) {
  return status.toLowerCase().replaceAll(" ", "-");
}

function Appointments({ user, onNavigate }) {
  const { formatAmount } = useCurrency();
  const isSeller = user?.role !== "Customer";
  const [appointments, setAppointments] = useState([]);
  const [quotes, setQuotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionErrors, setActionErrors] = useState({});
  const [workingId, setWorkingId] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/api/appointments")
      .then((result) => {
        if (active) setAppointments(result);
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
  }, []);

  function updateQuote(id, value) {
    setQuotes((current) => ({ ...current, [id]: value }));
    setActionErrors((current) => ({ ...current, [id]: "" }));
  }

  async function updateStatus(appointment, status) {
    setWorkingId(appointment._id);
    setActionErrors((current) => ({ ...current, [appointment._id]: "" }));
    try {
      const body = { status };
      if (status === "Confirmed") {
        const quote = quotes[appointment._id] ?? "";
        const price = Number(quote);
        if (quote === "" || !Number.isInteger(price)) {
          setActionErrors((current) => ({
            ...current,
            [appointment._id]: "Enter a whole-number price in PHP.",
          }));
          return;
        }
        body.confirmedPrice = price;
      }
      const updated = await apiRequest(`/api/appointments/${appointment._id}/status`, {
        method: "PATCH",
        body,
      });
      setAppointments((current) =>
        current.map((item) => item._id === updated._id ? updated : item)
      );
    } catch (requestError) {
      setActionErrors((current) => ({
        ...current,
        [appointment._id]: requestError.message,
      }));
    } finally {
      setWorkingId("");
    }
  }

  return (
    <div className="appointments-page">
      <header className="appointments-heading">
        <p className="appointments-eyebrow">{isSeller ? "Service requests" : "Your service bookings"}</p>
        <h1>{isSeller ? "Appointments" : "My appointments"}</h1>
        <p>
          {isSeller
            ? "Review booking requests, confirm a price, and update appointment status."
            : "Track appointment requests and see the confirmed service details."}
        </p>
      </header>

      {error && <p className="appointments-alert" role="alert">{error}</p>}
      {loading && <p className="appointments-loading">Loading appointments…</p>}
      {!loading && !error && appointments.length === 0 && (
        <section className="appointments-empty">
          <div className="appointments-empty-icon" aria-hidden="true">⌁</div>
          <h2>{isSeller ? "No service requests yet" : "No appointments yet"}</h2>
          <p>
            {isSeller
              ? "Save your service location in Profile settings so customers can find you and request a booking."
              : "When you request an in-person repair or service, it will appear here."}
          </p>
          <button
            type="button"
            className="appointments-button"
            onClick={() => onNavigate(isSeller ? "Profile" : "Services")}
          >
            {isSeller ? "Set service location" : "Browse services"}
          </button>
        </section>
      )}

      <div className="appointments-list">
        {appointments.map((appointment) => {
          const isRequested = appointment.status === "Requested";
          const isConfirmed = appointment.status === "Confirmed";
          const quote = quotes[appointment._id] ?? "";
          const quoteNumber = Number(quote);
          const validQuote =
            quote !== "" &&
            Number.isInteger(quoteNumber) &&
            quoteNumber >= appointment.estimateMin &&
            quoteNumber <= appointment.estimateMax;

          return (
            <article className="appointment-card" key={appointment._id}>
              <div className="appointment-card-header">
                <div>
                  <p className="appointment-category">{appointment.serviceCategory}</p>
                  <h2>{appointment.serviceType}</h2>
                </div>
                <span className={`appointment-status ${statusClass(appointment.status)}`}>
                  {appointment.status}
                </span>
              </div>

              <div className="appointment-details-grid">
                <div>
                  <span className="appointment-detail-label">Date &amp; time</span>
                  <strong>{formatAppointmentDate(appointment.appointmentDate)}</strong>
                  <span>{formatAppointmentTime(appointment.appointmentTime)}</span>
                </div>
                {isSeller ? (
                  <>
                    <div>
                      <span className="appointment-detail-label">Customer</span>
                      <strong>{appointment.customer?.fullName}</strong>
                      <span>{appointment.customer?.email}</span>
                      <span>{appointment.contactPhone}</span>
                    </div>
                    <div>
                      <span className="appointment-detail-label">Device</span>
                      <strong>{appointment.deviceModel}</strong>
                      {appointment.issueDetails && <span>{appointment.issueDetails}</span>}
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <span className="appointment-detail-label">Service provider</span>
                      <strong>{appointment.seller?.storeName}</strong>
                      <span>{appointment.seller?.serviceLocation}</span>
                    </div>
                    <div>
                      <span className="appointment-detail-label">Your device</span>
                      <strong>{appointment.deviceModel}</strong>
                      {appointment.issueDetails && <span>{appointment.issueDetails}</span>}
                    </div>
                  </>
                )}
              </div>

              <div className="appointment-price-row">
                <div>
                  <span className="appointment-detail-label">
                    {appointment.confirmedPrice == null ? "Estimated price" : "Confirmed price"}
                  </span>
                  <strong>
                    {appointment.confirmedPrice == null
                      ? `${formatAmount(appointment.estimateMin, "PHP")}–${formatAmount(appointment.estimateMax, "PHP")}`
                      : formatAmount(appointment.confirmedPrice, "PHP")}
                  </strong>
                </div>
                <div>
                  <span className="appointment-detail-label">Payment</span>
                  <strong>Cash at service location</strong>
                </div>
              </div>

              {appointment.basicCleaningIncluded && (
                <p className="appointment-inclusion">Basic cleaning included with this repair.</p>
              )}
              {isSeller && isRequested && (
                <div className="appointment-actions">
                  <label>
                    Confirmed price (PHP)
                    <input
                      type="number"
                      min={appointment.estimateMin}
                      max={appointment.estimateMax}
                      step="1"
                      placeholder={`${appointment.estimateMin}–${appointment.estimateMax}`}
                      value={quote}
                      onChange={(event) => updateQuote(appointment._id, event.target.value)}
                    />
                    <small>
                      Estimate range: {formatAmount(appointment.estimateMin, "PHP")}–{formatAmount(appointment.estimateMax, "PHP")}
                    </small>
                  </label>
                  <div className="appointment-action-buttons">
                    <button
                      type="button"
                      className="appointment-decline-button"
                      onClick={() => updateStatus(appointment, "Declined")}
                      disabled={workingId === appointment._id}
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      className="appointments-button"
                      onClick={() => updateStatus(appointment, "Confirmed")}
                      disabled={!validQuote || workingId === appointment._id}
                    >
                      {workingId === appointment._id ? "Saving…" : "Confirm appointment"}
                    </button>
                  </div>
                </div>
              )}
              {isSeller && isConfirmed && (
                <div className="appointment-actions appointment-complete-action">
                  <p>After the service has been provided, mark this appointment complete.</p>
                  <button
                    type="button"
                    className="appointments-button"
                    onClick={() => updateStatus(appointment, "Completed")}
                    disabled={workingId === appointment._id}
                  >
                    {workingId === appointment._id ? "Saving…" : "Mark complete"}
                  </button>
                </div>
              )}
              {actionErrors[appointment._id] && (
                <p className="appointments-alert appointment-action-error" role="alert">
                  {actionErrors[appointment._id]}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default Appointments;
