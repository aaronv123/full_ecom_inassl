import { useState } from "react";
import "./Services.css";

const serviceOptions = [
  {
    title: "Repair & Troubleshoot",
    description: "Certified screen, battery, and motherboard fixes.",
    action: "Book a Repair",
    art: "repair",
  },
  {
    title: "Cleaning & Care",
    description: "Thermal paste refresh, dust extraction, and deep exterior sanitization.",
    action: "Schedule Cleaning",
    art: "cleaning",
  },
  {
    title: "Upgrades & Optimization",
    description: "SSD/RAM installations and performance upgrades.",
    action: "Explore Upgrades",
    art: "upgrade",
  },
];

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

function ServiceIllustration({ kind }) {
  if (kind === "repair") {
    return (
      <svg viewBox="0 0 320 170" aria-hidden="true">
        <rect x="34" y="24" width="252" height="122" rx="8" />
        <circle cx="92" cy="85" r="37" />
        <circle cx="92" cy="85" r="22" />
        <path d="M92 48v74M55 85h74M66 59l52 52M118 59l-52 52" />
        <rect x="157" y="46" width="78" height="55" rx="5" />
        <path d="M169 59h54M169 71h39M169 83h47M157 115h91" />
        <circle cx="263" cy="43" r="5" />
      </svg>
    );
  }
  if (kind === "cleaning") {
    return (
      <svg viewBox="0 0 320 170" aria-hidden="true">
        <rect x="69" y="22" width="184" height="112" rx="9" />
        <rect x="82" y="35" width="158" height="84" rx="4" />
        <path d="M104 84h114M104 96h81M105 109h45" />
        <path d="m45 46 7 15 16 6-16 7-7 15-7-15-16-7 16-6zM264 63l5 11 12 5-12 5-5 12-5-12-11-5 11-5z" />
        <path d="M51 127h218l-19 18H69z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 170" aria-hidden="true">
      <rect x="46" y="34" width="114" height="86" rx="7" />
      <rect x="60" y="48" width="86" height="58" rx="3" />
      <path d="M74 63h58M74 76h58M74 89h34M60 132h130" />
      <rect x="198" y="52" width="72" height="58" rx="5" />
      <path d="M211 66h46M211 79h46M211 92h29M184 81h14M269 81h20" />
      <path d="m245 29 10 10-10 10M245 130l10-10-10-10" />
    </svg>
  );
}

function Services() {
  const [notice, setNotice] = useState("");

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
            {serviceOptions.map((service) => (
              <article className="service-card" key={service.title}>
                <div className={`service-art service-art-${service.art}`}>
                  <ServiceIllustration kind={service.art} />
                </div>
                <div className="service-card-content">
                  <h2>{service.title}</h2>
                  <p>{service.description}</p>
                  <button
                    type="button"
                    onClick={() => setNotice(`${service.action} requests are coming soon.`)}
                  >
                    {service.action}
                  </button>
                </div>
              </article>
            ))}
          </div>
          {notice && <p className="service-notice" role="status">{notice}</p>}
        </section>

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
