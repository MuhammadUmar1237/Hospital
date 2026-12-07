export const instant = false;

export default function ServicePage() {
  return (
    <div className="simple-page">
      <div className="simple-heading"><div><h1>Hospital Services</h1><p>Our clinical and hospital services</p></div></div>
      <section className="info-card field-grid">
        {["Emergency Care","Cardiology","Neurology","Orthopedics","Dermatology","Laboratory"].map((service) => (
          <div className="department-row" key={service}><div><span>{service}</span></div><div className="progress"><i style={{width:"100%",background:"#6965d8"}} /></div></div>
        ))}
      </section>
    </div>
  );
}
