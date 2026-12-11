import { useState } from "react";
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
                      onClick={() => setNotice(`${service.action} requests are coming soon.`)}
                    >
                      {service.action}
                    </button>
                  </div>
                </article>
              );
            })}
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
