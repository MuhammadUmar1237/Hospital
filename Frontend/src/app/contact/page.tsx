export const instant = false;

export default function ContactPage() {
  return (
    <div className="simple-page">
      <div className="simple-heading"><div><h1>Contact</h1><p>Get in touch with our hospital</p></div></div>
      <section className="info-card">
        <div className="field-grid">
          <label>Full Name<input placeholder="Enter full name" /></label>
          <label>Email Address<input type="email" placeholder="Enter email address" /></label>
          <label>Phone Number<input placeholder="+92 ..." /></label>
          <label className="wide">Message<textarea placeholder="Write your message" /></label>
        </div>
      </section>
    </div>
  );
}
