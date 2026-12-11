import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api.js";
import { useCurrency } from "../contexts/useCurrency.js";
import laptopCleaningPhoto from "../assets/laptop-cleaning-care.png";
import motherboardRepairPhoto from "../assets/laptop-motherboard-repair.png";
import laptopUpgradePhoto from "../assets/laptop-upgrade-optimization.png";
import "./Services.css";

const serviceOptions = [
  {
    title: "Repair & Troubleshoot",
    description: "Certified screen, battery, and motherboard fixes.",
    action: "Book a Repair",
    art: "repair",
    categoryId: "repair",
  },
  {
    title: "Cleaning & Care",
    description: "Thermal paste refresh, dust extraction, and deep exterior sanitization.",
    action: "Schedule Cleaning",
    art: "cleaning",
    categoryId: "cleaning",
  },
  {
    title: "Upgrades & Optimization",
    description: "SSD/RAM installations and performance upgrades.",
    action: "Explore Upgrades",
    art: "upgrade",
    categoryId: "upgrade",
  },
];

const servicePhotos = {
  repair: {
    src: motherboardRepairPhoto,
    alt: "A laptop motherboard being repaired",
  },
  cleaning: {
    src: laptopCleaningPhoto,
    alt: "A laptop being cleaned with a microfiber cloth",
  },
  upgrade: {
    src: laptopUpgradePhoto,
    alt: "A laptop opened for a hardware upgrade",
  },
};

const techTips = [
  {
    title: "Keep airflow clear",
    description: "Use your laptop on a firm surface and keep vents clear to help it stay cool.",
  },
  {
    title: "Back up before service",
    description: "Save important files before repair or upgrade work begins.",
  },
  {
    title: "Use a compatible charger",
    description: "Choose a charger rated for your laptop to avoid power and battery issues.",
  },
];

function getManilaDateTime() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const value = (type) => parts.find((part) => part.type === type)?.value;
  return {
    date: `${value("year")}-${value("month")}-${value("day")}`,
    time: `${value("hour")}:${value("minute")}`,
  };
}

function formatAppointmentTime(time) {
  const [hour, minute] = time.split(":").map(Number);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function Services({ onNavigate }) {
  const { formatAmount } = useCurrency();
  const [bookingCategory, setBookingCategory] = useState("");
  const [catalog, setCatalog] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingOptionsError, setLoadingOptionsError] = useState("");
  const [booking, setBooking] = useState({
    sellerId: "",
    serviceTypeId: "",
    appointmentDate: "",
    appointmentTime: "",
    deviceModel: "",
    contactPhone: "",
    issueDetails: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [createdAppointment, setCreatedAppointment] = useState(null);
  const [availabilityState, setAvailabilityState] = useState({
    key: "",
    unavailableTimes: [],
    error: "",
  });
  const [availabilityRevision, setAvailabilityRevision] = useState(0);
  const manilaNow = getManilaDateTime();

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest("/api/appointments/catalog"),
      apiRequest("/api/appointments/providers"),
    ])
      .then(([serviceCatalog, serviceProviders]) => {
        if (!active) return;
        setCatalog(serviceCatalog.options);
        setTimeSlots(serviceCatalog.timeSlots);
        setProviders(serviceProviders);
      })
      .catch((requestError) => {
        if (active) setLoadingOptionsError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadingOptions(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const categoryServices = useMemo(
    () => catalog.filter((option) => option.categoryId === bookingCategory),
    [bookingCategory, catalog]
  );
  useEffect(() => {
    if (!bookingCategory) return undefined;
    function handleEscape(event) {
      if (event.key === "Escape" && !submitting) {
        setBookingCategory("");
        setBookingError("");
        setCreatedAppointment(null);
      }
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [bookingCategory, submitting]);

  const selectedService = categoryServices.find(
    (option) => option.id === booking.serviceTypeId
  ) || categoryServices[0];
  const selectedProviderId = booking.sellerId || (providers.length === 1 ? providers[0].id : "");
  const selectedProvider = providers.find((provider) => provider.id === selectedProviderId);
  const availabilityKey =
    bookingCategory && selectedProviderId && booking.appointmentDate
      ? `${selectedProviderId}:${booking.appointmentDate}:${availabilityRevision}`
      : "";
  const currentAvailability = availabilityState.key === availabilityKey
    ? availabilityState
    : null;
  const availabilityLoading = Boolean(availabilityKey && !currentAvailability);
  const unavailableTimes = currentAvailability?.unavailableTimes || [];
  const availabilityError = currentAvailability?.error || "";
  const availableTimeSlots = timeSlots.filter(
    (slot) =>
      (booking.appointmentDate !== manilaNow.date || slot > manilaNow.time) &&
      !unavailableTimes.includes(slot)
  );

  useEffect(() => {
    if (!availabilityKey) return undefined;
    let active = true;
    apiRequest(
      `/api/appointments/availability?sellerId=${encodeURIComponent(selectedProviderId)}&date=${encodeURIComponent(booking.appointmentDate)}`
    )
      .then((result) => {
        if (!Array.isArray(result.unavailableTimes)) {
          throw new Error("The availability response was invalid. Please try again.");
        }
        if (!active) return;
        setAvailabilityState({
          key: availabilityKey,
          unavailableTimes: result.unavailableTimes,
          error: "",
        });
        setBooking((current) =>
          result.unavailableTimes.includes(current.appointmentTime)
            ? { ...current, appointmentTime: "" }
            : current
        );
      })
      .catch((requestError) => {
        if (active) {
          setAvailabilityState({
            key: availabilityKey,
            unavailableTimes: [],
            error: requestError.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [availabilityKey, booking.appointmentDate, selectedProviderId]);

  function openBooking(categoryId) {
    const firstOption = catalog.find((option) => option.categoryId === categoryId);
    setBookingCategory(categoryId);
    setBooking((current) => ({
      ...current,
      sellerId: providers.length === 1 ? providers[0].id : current.sellerId,
      serviceTypeId: firstOption?.id || "",
      appointmentDate: "",
      appointmentTime: "",
    }));
    setBookingError("");
    setCreatedAppointment(null);
  }

  function closeBooking() {
    if (submitting) return;
    setBookingCategory("");
    setBookingError("");
    setCreatedAppointment(null);
  }

  function handleBookingChange(event) {
    const { name, value } = event.target;
    const fieldValue = name === "contactPhone"
      ? value.replace(/\D/g, "").slice(0, 15)
      : value;
    setBooking((current) => ({
      ...current,
      [name]: fieldValue,
      ...(name === "appointmentDate" || name === "sellerId"
        ? { appointmentTime: "" }
        : {}),
    }));
    if (name === "appointmentDate" || name === "sellerId") {
      setAvailabilityRevision((current) => current + 1);
    }
    setBookingError("");
  }

  async function submitBooking(event) {
    event.preventDefault();
    setSubmitting(true);
    setBookingError("");
    try {
      const appointment = await apiRequest("/api/appointments", {
        method: "POST",
        body: {
          ...booking,
          sellerId: selectedProviderId,
          serviceTypeId: selectedService?.id || "",
        },
      });
      setCreatedAppointment(appointment);
    } catch (requestError) {
      setBookingError(requestError.message);
      setAvailabilityRevision((current) => current + 1);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="services-page">
      <div className="services-content">
        <header className="services-heading">
          <p className="services-eyebrow">Shopbyte Care</p>
          <h1>Professional Laptop Services</h1>
          <p>Reliable care, repairs, and upgrades to help your laptop work its best.</p>
        </header>

        <section aria-label="Laptop services">
          <div className="service-card-grid">
            {serviceOptions.map((service) => {
              const photo = servicePhotos[service.art];
              return (
                <article className="service-card" key={service.title}>
                  <div className={`service-art service-art-${service.art}`}>
                    <img
                      className={`service-art-photo service-art-photo-${service.art}`}
                      src={photo.src}
                      alt={photo.alt}
                    />
                  </div>
                  <div className="service-card-content">
                    <h2>{service.title}</h2>
                    <p>{service.description}</p>
                    <button
                      type="button"
                      onClick={() => openBooking(service.categoryId)}
                    >
                      {service.action}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {bookingCategory && (
          <div className="service-booking-backdrop" role="presentation" onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeBooking();
          }}>
            <section
              className="service-booking-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="service-booking-title"
            >
              <button
                className="service-booking-close"
                type="button"
                aria-label="Close booking form"
                onClick={closeBooking}
                disabled={submitting}
              >
                ×
              </button>
              {createdAppointment ? (
                <div className="service-booking-success">
                  <p className="services-eyebrow">Request received</p>
                  <h2 id="service-booking-title">Appointment requested</h2>
                  <p>
                    Your request is pending confirmation from {createdAppointment.seller?.storeName}.
                    The final price will be confirmed after the technician inspects your device.
                  </p>
                  <dl>
                    <div>
                      <dt>Service</dt>
                      <dd>{createdAppointment.serviceType}</dd>
                    </div>
                    <div>
                      <dt>Date &amp; time</dt>
                      <dd>{createdAppointment.appointmentDate} · {createdAppointment.appointmentTime}</dd>
                    </div>
                    <div>
                      <dt>Visit location</dt>
                      <dd>{createdAppointment.seller?.serviceLocation}</dd>
                    </div>
                    <div>
                      <dt>Estimated price</dt>
                      <dd>
                        {formatAmount(createdAppointment.estimateMin, "PHP")}–{formatAmount(createdAppointment.estimateMax, "PHP")}
                      </dd>
                    </div>
                    <div>
                      <dt>Payment</dt>
                      <dd>Cash at the service location</dd>
                    </div>
                  </dl>
                  {bookingCategory === "repair" && createdAppointment.estimateMax >= 2000 && (
                    <p className="service-cleaning-inclusion">
                      Basic cleaning is included if the confirmed repair quote is ₱2,000 or more.
                    </p>
                  )}
                  <div className="service-booking-actions">
                    <button type="button" className="service-booking-secondary" onClick={closeBooking}>
                      Done
                    </button>
                    <button
                      type="button"
                      className="service-booking-primary"
                      onClick={() => {
                        closeBooking();
                        onNavigate("My appointments");
                      }}
                    >
                      View my appointments
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="services-eyebrow">{serviceOptions.find((item) => item.categoryId === bookingCategory)?.title}</p>
                  <h2 id="service-booking-title">Book an in-person service</h2>
                  <p className="service-booking-intro">
                    Choose a technician, appointment time, and tell us what your laptop needs.
                  </p>

                  {loadingOptions && <p className="service-booking-message">Loading service providers…</p>}
                  {loadingOptionsError && (
                    <p className="service-booking-message error" role="alert">{loadingOptionsError}</p>
                  )}
                  {!loadingOptions && providers.length === 0 && !loadingOptionsError && (
                    <div className="service-booking-message">
                      No technicians have added a service location yet. Please check back later.
                    </div>
                  )}
                  {bookingError && <p className="service-booking-message error" role="alert">{bookingError}</p>}

                  {!loadingOptions && providers.length > 0 && (
                    <form className="service-booking-form" onSubmit={submitBooking}>
                      <label className="service-booking-full">
                        Technician or seller
                        <select name="sellerId" value={selectedProviderId} onChange={handleBookingChange} required>
                          <option value="">Choose a service provider</option>
                          {providers.map((provider) => (
                            <option key={provider.id} value={provider.id}>{provider.storeName}</option>
                          ))}
                        </select>
                      </label>

                      {selectedProvider && (
                        <div className="service-booking-location service-booking-full">
                          <strong>In-person visit location</strong>
                          <span>{selectedProvider.serviceLocation}</span>
                          <small>Travel to this location for your appointment. Pickup is not available.</small>
                        </div>
                      )}

                      <label className="service-booking-full">
                        What do you need help with?
                        <select
                          name="serviceTypeId"
                          value={selectedService?.id || ""}
                          onChange={handleBookingChange}
                          required
                        >
                          <option value="">Choose a service</option>
                          {categoryServices.map((option) => (
                            <option key={option.id} value={option.id}>{option.name}</option>
                          ))}
                        </select>
                      </label>

                      {selectedService && (
                        <div className="service-booking-estimate service-booking-full">
                          <span>Estimated price</span>
                          <strong>
                            {formatAmount(selectedService.estimateMin, "PHP")}–{formatAmount(selectedService.estimateMax, "PHP")}
                          </strong>
                          <small>Final price is confirmed by the technician after inspection.</small>
                          {bookingCategory === "repair" && selectedService.estimateMax >= 2000 && (
                            <small>
                              Basic cleaning is included if the confirmed repair quote is ₱2,000 or more.
                            </small>
                          )}
                          {bookingCategory === "upgrade" && (
                            <small>Estimate is for labor; parts are not included.</small>
                          )}
                        </div>
                      )}

                      <label>
                        Appointment date
                        <input
                          type="date"
                          name="appointmentDate"
                          min={manilaNow.date}
                          value={booking.appointmentDate}
                          onChange={handleBookingChange}
                          required
                        />
                      </label>
                      <div className="service-booking-time-field">
                        <label>
                          Available time
                          <select
                            name="appointmentTime"
                            value={booking.appointmentTime}
                            onChange={handleBookingChange}
                            required
                            disabled={
                              !booking.appointmentDate ||
                              !selectedProviderId ||
                              availabilityLoading ||
                              Boolean(availabilityError) ||
                              availableTimeSlots.length === 0
                            }
                          >
                            <option value="">
                              {!selectedProviderId
                                ? "Choose a service provider first"
                                : !booking.appointmentDate
                                  ? "Choose a date first"
                                  : availabilityLoading
                                    ? "Checking availability…"
                                    : availabilityError
                                      ? "Availability could not be checked"
                                      : availableTimeSlots.length === 0
                                        ? "No times available"
                                        : "Choose an available time"}
                            </option>
                            {availableTimeSlots.map((slot) => (
                              <option key={slot} value={slot}>
                                {formatAppointmentTime(slot)}
                              </option>
                            ))}
                          </select>
                        </label>
                        {availabilityLoading && (
                          <small className="service-booking-availability-message" aria-live="polite">
                            Checking this seller’s open times…
                          </small>
                        )}
                        {availabilityError && (
                          <div className="service-booking-availability-message error" role="alert">
                            <span>Could not check availability: {availabilityError}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setBookingError("");
                                setAvailabilityRevision((current) => current + 1);
                              }}
                            >
                              Try again
                            </button>
                          </div>
                        )}
                        {booking.appointmentDate &&
                          !availabilityLoading &&
                          !availabilityError &&
                          availableTimeSlots.length === 0 && (
                            <small className="service-booking-no-slots">
                              No available times remain on this date. Choose another date or seller.
                            </small>
                          )}
                      </div>

                      <label>
                        Laptop make and model
                        <input
                          type="text"
                          name="deviceModel"
                          maxLength={100}
                          placeholder="e.g. Acer Aspire 5"
                          value={booking.deviceModel}
                          onChange={handleBookingChange}
                          required
                        />
                      </label>
                      <label>
                        Contact number
                        <input
                          type="tel"
                          inputMode="numeric"
                          name="contactPhone"
                          autoComplete="tel"
                          maxLength={15}
                          placeholder="09XX XXX XXXX"
                          value={booking.contactPhone}
                          onChange={handleBookingChange}
                          required
                        />
                      </label>
                      <label className="service-booking-full">
                        Describe the issue or service details
                        <textarea
                          name="issueDetails"
                          rows={3}
                          maxLength={1000}
                          placeholder="Tell the technician what happened or what you'd like upgraded."
                          value={booking.issueDetails}
                          onChange={handleBookingChange}
                        />
                      </label>

                      <div className="service-booking-payment service-booking-full">
                        <strong>Payment: Cash only</strong>
                        <span>No online payment is taken. Pay the confirmed amount at the service location.</span>
                      </div>
                      <p className="service-booking-disclaimer service-booking-full">
                        Your selected time is held while this request is pending. The technician must still confirm the appointment and final price.
                      </p>
                      <div className="service-booking-actions service-booking-full">
                        <button
                          type="button"
                          className="service-booking-secondary"
                          onClick={closeBooking}
                          disabled={submitting}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="service-booking-primary"
                          disabled={
                            submitting ||
                            !selectedService ||
                            !selectedProviderId ||
                            availabilityLoading ||
                            Boolean(availabilityError)
                          }
                        >
                          {submitting ? "Sending request…" : "Request appointment"}
                        </button>
                      </div>
                    </form>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        <section className="service-tips-section" aria-labelledby="service-tips-title">
          <div className="service-section-heading">
            <div>
              <h2 id="service-tips-title">Featured Services &amp; Tech Tips</h2>
              <p>Simple ways to protect your laptop and keep it running smoothly.</p>
            </div>
          </div>
          <div className="service-tips-grid">
            {techTips.map((tip, index) => (
              <article className="service-tip-card" key={tip.title}>
                <span>0{index + 1}</span>
                <h3>{tip.title}</h3>
                <p>{tip.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="service-reviews-section" aria-labelledby="service-reviews-title">
          <div className="service-section-heading">
            <div>
              <h2 id="service-reviews-title">Customer Reviews</h2>
              <p>Customer trust is important to us. Feedback from our service customers will appear here.</p>
            </div>
          </div>
          <div className="service-reviews-empty">
            <span aria-hidden="true">✦</span>
            <p>Customer reviews are coming soon.</p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Services;
