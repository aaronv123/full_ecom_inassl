import "./SiteFooter.css";

function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>© {new Date().getFullYear()} Shopbyte</span>
      <div className="site-footer-contact">
        <a href="mailto:aaronvincepenetrante@gmail.com">
          aaronvincepenetrante@gmail.com
        </a>
        <a href="tel:+6309955462325">(+63) 09955462325</a>
      </div>
      <address>Metro Manila, Philippines</address>
    </footer>
  );
}

export default SiteFooter;
