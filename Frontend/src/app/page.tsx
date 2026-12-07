import Icon from "./components/Icon";
import DashboardGreeting from "./components/DashboardGreeting";
import Link from "next/link";

export const instant = false;

const stats = [
  { label: "Total Patients", value: "1,240", change: "+12.5%", icon: "patients" as const, tone: "blue" },
  { label: "Appointments", value: "248", change: "+8.2%", icon: "appointments" as const, tone: "purple" },
  { label: "Doctors", value: "84", change: "+4.1%", icon: "doctors" as const, tone: "green" },
  { label: "Revenue", value: "$48,290", change: "+15.3%", icon: "money" as const, tone: "orange" },
];

const appointments = [
  ["#APT-2048", "Sophia Miller", "Dr. James Wilson", "Cardiology", "09:30 AM", "Confirmed"],
  ["#APT-2047", "Ethan Brown", "Dr. Sarah Chen", "Neurology", "10:00 AM", "Checked In"],
  ["#APT-2046", "Olivia Davis", "Dr. Michael Lee", "Orthopedics", "10:30 AM", "Pending"],
  ["#APT-2045", "Noah Garcia", "Dr. Emma Taylor", "Dermatology", "11:15 AM", "Confirmed"],
];

export default function Home() {
  return (
    <div className="dashboard">
      <div className="page-heading">
        <div><p className="eyebrow">Friday, 28 November</p><DashboardGreeting /><p>Here&apos;s what&apos;s happening in your hospital today.</p></div>
        <Link className="primary-button" href="/appointments?new=1"><Icon name="plus" size={18} /> New Appointment</Link>
      </div>

      <section className="stats-grid">
        {stats.map((stat) => (
          <article className="stat-card" key={stat.label}>
            <div className={`stat-icon ${stat.tone}`}><Icon name={stat.icon} size={22} /></div>
            <div className="stat-copy"><span>{stat.label}</span><strong>{stat.value}</strong></div>
            <span className="change">↗ {stat.change}</span>
          </article>
        ))}
      </section>

      <section className="dashboard-grid">
        <article className="panel appointments-panel">
          <div className="panel-header"><div><h2>Recent Appointments</h2><p>Today&apos;s scheduled appointments</p></div><Link href="/appointments">View all <Icon name="chevron" size={14} /></Link></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Appointment</th><th>Patient</th><th>Doctor</th><th>Time</th><th>Status</th></tr></thead>
              <tbody>{appointments.map((row) => (
                <tr key={row[0]}><td><strong>{row[0]}</strong></td><td><div className="patient-cell"><span className="mini-avatar">{row[1].split(" ").map(n => n[0]).join("")}</span>{row[1]}</div></td><td>{row[2]}<small>{row[3]}</small></td><td>{row[4]}</td><td><span className={`status ${row[5].toLowerCase().replace(" ", "-")}`}>{row[5]}</span></td></tr>
              ))}</tbody>
            </table>
          </div>
        </article>

        <article className="panel availability-panel">
          <div className="panel-header"><div><h2>Doctors Availability</h2><p>Available doctors today</p></div><Link href="/doctors">View all</Link></div>
          {[
            ["JW", "Dr. James Wilson", "Cardiology", "Available", "green"],
            ["SC", "Dr. Sarah Chen", "Neurology", "In Surgery", "red"],
            ["ML", "Dr. Michael Lee", "Orthopedics", "Available", "green"],
            ["ET", "Dr. Emma Taylor", "Dermatology", "On Break", "yellow"],
          ].map((doctor) => (
            <div className="doctor-row" key={doctor[1]}>
              <span className="doctor-avatar">{doctor[0]}</span>
              <div><strong>{doctor[1]}</strong><small>{doctor[2]}</small></div>
              <span className={`availability ${doctor[4]}`}><i />{doctor[3]}</span>
            </div>
          ))}
        </article>

        <article className="panel chart-panel">
          <div className="panel-header"><div><h2>Appointment Statistics</h2><p>Weekly appointment overview</p></div><select aria-label="Chart period"><option>This week</option></select></div>
          <div className="chart">
            <div className="chart-axis"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div>
            <div className="chart-bars">
              {[62,78,55,92,68,48,72].map((height, i) => (
                <div className="bar-group" key={i}><div className="bar" style={{ height: `${height}%` }} /><span>{["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i]}</span></div>
              ))}
            </div>
          </div>
        </article>

        <article className="panel revenue-panel">
          <div className="panel-header"><div><h2>Revenue</h2><p>Monthly revenue overview</p></div><span className="revenue-total">$48,290</span></div>
          <div className="line-chart" aria-label="Revenue line chart">
            <svg viewBox="0 0 520 150" preserveAspectRatio="none">
              <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6c63ff" stopOpacity=".28"/><stop offset="100%" stopColor="#6c63ff" stopOpacity="0"/></linearGradient></defs>
              <path d="M0 125 C55 110,70 118,115 92 S180 70,220 82 S280 105,320 58 S390 30,430 48 S490 20,520 30 L520 150 L0 150 Z" fill="url(#area)" />
              <path d="M0 125 C55 110,70 118,115 92 S180 70,220 82 S280 105,320 58 S390 30,430 48 S490 20,520 30" fill="none" stroke="#6c63ff" strokeWidth="3" />
            </svg>
            <div className="month-axis"><span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span></div>
          </div>
        </article>

        <article className="panel departments-panel">
          <div className="panel-header"><div><h2>Department Overview</h2><p>Patient distribution</p></div></div>
          <div className="department-list">
            {[["Cardiology","32%","#6c63ff"],["Neurology","24%","#2da8a3"],["Orthopedics","18%","#f4a84a"],["General","26%","#ec6b87"]].map((d) => (
              <div className="department-row" key={d[0]}><div><span>{d[0]}</span><strong>{d[1]}</strong></div><div className="progress"><i style={{width:d[1],background:d[2]}} /></div></div>
            ))}
          </div>
        </article>

        <article className="panel emergency-panel">
          <div className="panel-header"><div><h2>Emergency Cases</h2><p>Active emergency cases</p></div><span className="live-dot">Live</span></div>
          {[
            ["EC-103","Road Traffic Accident","Critical","Dr. Wilson"],
            ["EC-102","Severe Chest Pain","High","Dr. Chen"],
            ["EC-101","High Fever","Medium","Dr. Taylor"],
          ].map((item) => (
            <div className="emergency-row" key={item[0]}><span className={`priority ${item[2].toLowerCase()}`}><Icon name="emergency" size={16}/></span><div><strong>{item[1]}</strong><small>{item[0]} · {item[3]}</small></div><span className={`priority-label ${item[2].toLowerCase()}`}>{item[2]}</span></div>
          ))}
        </article>
      </section>
    </div>
  );
}
