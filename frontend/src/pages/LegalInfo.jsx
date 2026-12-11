import "./LegalInfo.css";

const legalContent = {
  Terms: {
    title: "Terms of use",
    intro: "These starter terms explain the basic expectations for using Shopbyte.",
    sections: [
      ["Using the service", "Use Shopbyte only for lawful store management and shopping. Keep your account details secure and provide accurate information."],
      ["Your content", "You are responsible for the accuracy and rights associated with the products, prices, customer details, and other information you add."],
      ["Availability", "Shopbyte is provided as-is during development. Features may change, and you should keep your own records of important business information."],
      ["Before launch", "The service owner should review and replace this starter text with terms that reflect the business, applicable law, and actual service commitments."],
    ],
  },
  Privacy: {
    title: "Privacy notice",
    intro: "This starter notice describes data currently used by the Shopbyte application.",
    sections: [
      ["Account information", "Shopbyte stores the name, email address, account type, and (for sellers) store name provided during registration. Passwords are stored as salted hashes."],
      ["Store information", "The app stores products, inventory, customer, and order information entered by sellers. Customer accounts may also store cart information in this browser."],
      ["Sessions and deletion", "Sign-in sessions are stored by the service. Deleting an account removes that account's owned products, customers, orders, and active sessions."],
      ["Before launch", "The service owner should document hosting, email delivery, retention, access, and any third-party providers, then replace this starter text with a reviewed privacy policy."],
    ],
  },
};

function LegalInfo({ page, onNavigate }) {
  const content = legalContent[page];

  return (
    <main className="legal-page app-page-transition">
      <article className="legal-card">
        <a className="legal-brand" href="/signin">Shopbyte</a>
        <p className="legal-draft">Starter copy — review before public launch</p>
        <h1>{content.title}</h1>
        <p className="legal-intro">{content.intro}</p>
        {content.sections.map(([title, body]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </section>
        ))}
        <button type="button" className="legal-back" onClick={() => onNavigate("Sign in")}>
          Back to sign in
        </button>
      </article>
    </main>
  );
}

export default LegalInfo;
