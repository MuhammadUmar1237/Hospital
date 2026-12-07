"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { apiRequest } from "../lib/api";

type SettingsData = {
  hospitalName: string;
  hospitalLogo: string;
  hospitalAddress: string;
  contactInformation: Record<string, unknown>;
};

type SettingsResponse = { data: SettingsData };

const facilities = [
  "Emergency Department",
  "Intensive Care Unit (ICU)",
  "Operation Theater",
  "Laboratory",
  "Pharmacy",
  "Radiology & Imaging",
  "Inpatient Rooms",
  "Ambulance Services",
  "24/7 Emergency Care",
];

const specialties = [
  "Cardiology",
  "Neurology",
  "Orthopedics",
  "Pediatrics",
  "Dermatology",
  "Gynecology",
  "General Medicine",
];

const sampleStatistics = [
  ["50+", "Expert Doctors"],
  ["500+", "Hospital Beds"],
  ["15+", "Departments"],
  ["10K+", "Registered Patients"],
];

function value(settings: SettingsData | null, key: string) {
  const result = settings?.contactInformation[key];
  return typeof result === "string" || typeof result === "number" ? String(result) : "";
}

function configuredOrPrompt(text: string) {
  return text.trim() || "Not configured";
}

export default function AboutOverview() {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<SettingsResponse>("/settings")
      .then((response) => setSettings(response.data))
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Could not load hospital profile"));
  }, []);

  const hospitalName = settings?.hospitalName || "MediCore Hospital";
  const banner = value(settings, "hospitalBanner");
  const imageStyle = banner ? { backgroundImage: `linear-gradient(90deg, rgba(20,35,63,.86), rgba(20,35,63,.2)), url("${banner}")` } : undefined;
  const mapValue = value(settings, "googleMapsLocation");
  const mapUrl = mapValue.startsWith("http")
    ? mapValue
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapValue)}`;
  const leaders = [
    ["Hospital Director", "hospitalDirector"],
    ["Medical Director", "medicalDirector"],
    ["Chief Executive Officer", "chiefExecutiveOfficer"],
    ["Head of Departments", "headOfDepartments"],
    ["Hospital Administration", "hospitalAdministration"],
  ];
  const quality = [
    ["Hospital Licenses", "hospitalLicenses"],
    ["Healthcare Certifications", "healthcareCertifications"],
    ["Quality Standards", "qualityStandards"],
    ["Patient Safety Policies", "patientSafetyPolicies"],
  ];

  return (
    <div className="about-page">
      {error && <div className="module-error" role="alert">{error}<button onClick={() => window.location.reload()}>Retry</button></div>}
      <section className="about-hero" style={imageStyle}>
        <div className="about-brand">
          {settings?.hospitalLogo ? <Image src={settings.hospitalLogo} alt={`${hospitalName} logo`} width={54} height={54} unoptimized /> : <span><Icon name="heart" size={25} /></span>}
          <div><p className="eyebrow">ABOUT OUR HOSPITAL</p><h1>{hospitalName}</h1></div>
        </div>
        <p>{configuredOrPrompt(value(settings, "hospitalDescription"))}</p>
        <Link className="about-edit-link" href="/settings">Edit hospital profile <Icon name="chevron" size={15} /></Link>
      </section>

      <section className="about-stat-grid" aria-label="Illustrative hospital statistics">
        {sampleStatistics.map(([number, label]) => (
          <article className="about-stat" key={label}><strong>{number}</strong><span>{label}</span></article>
        ))}
      </section>
      <p className="about-sample-note">Illustrative design examples only — these are not actual hospital statistics.</p>

      <section className="about-overview-grid">
        <article className="about-card about-mission-card">
          <p className="eyebrow">OUR PURPOSE</p><h2>Mission &amp; Vision</h2>
          <div className="about-purpose"><h3>Hospital Mission</h3><p>{configuredOrPrompt(value(settings, "hospitalMission"))}</p></div>
          <div className="about-purpose"><h3>Hospital Vision</h3><p>{configuredOrPrompt(value(settings, "hospitalVision"))}</p></div>
          <div className="about-purpose"><h3>Core Values</h3><p>{configuredOrPrompt(value(settings, "coreValues"))}</p></div>
          <div className="about-purpose"><h3>Healthcare Philosophy</h3><p>{configuredOrPrompt(value(settings, "healthcarePhilosophy"))}</p></div>
        </article>
        <article className="about-card">
          <p className="eyebrow">HOSPITAL OVERVIEW</p><h2>At a glance</h2>
          <dl className="about-details">
            <div><dt>Hospital Type</dt><dd>{configuredOrPrompt(value(settings, "hospitalType"))}</dd></div>
            <div><dt>Established</dt><dd>{configuredOrPrompt(value(settings, "establishedYear"))}</dd></div>
            <div><dt>Branches</dt><dd>{configuredOrPrompt(value(settings, "numberOfBranches"))}</dd></div>
            <div><dt>Capacity</dt><dd>{configuredOrPrompt(value(settings, "hospitalCapacity"))}</dd></div>
            <div><dt>Registration Number</dt><dd>{configuredOrPrompt(value(settings, "registrationNumber"))}</dd></div>
          </dl>
        </article>
      </section>

      <section className="about-card">
        <div className="about-section-heading"><div><p className="eyebrow">CARE &amp; SUPPORT</p><h2>Hospital Facilities</h2></div></div>
        <div className="about-feature-grid">
          {facilities.map((facility) => <div className="about-feature" key={facility}><span><Icon name="heart" size={17} /></span>{facility}</div>)}
        </div>
      </section>

      <section className="about-card">
        <div className="about-section-heading"><div><p className="eyebrow">SPECIALIZED CARE</p><h2>Medical Specialties</h2></div></div>
        <div className="about-specialty-grid">
          {specialties.map((specialty) => <div className="about-specialty" key={specialty}><Icon name="doctors" size={18} /><span>{specialty}</span></div>)}
        </div>
      </section>

      <section className="about-overview-grid">
        <article className="about-card">
          <p className="eyebrow">LEADERSHIP</p><h2>Leadership &amp; Management</h2>
          <dl className="about-details">
            {leaders.map(([label, key]) => <div key={key}><dt>{label}</dt><dd>{configuredOrPrompt(value(settings, key))}</dd></div>)}
          </dl>
        </article>
        <article className="about-card">
          <p className="eyebrow">TRUST &amp; SAFETY</p><h2>Accreditation &amp; Quality</h2>
          <dl className="about-details">
            {quality.map(([label, key]) => <div key={key}><dt>{label}</dt><dd>{configuredOrPrompt(value(settings, key))}</dd></div>)}
          </dl>
        </article>
      </section>

      <section className="about-contact-card">
        <div><p className="eyebrow">GET IN TOUCH</p><h2>Contact Information</h2><p>{configuredOrPrompt(settings?.hospitalAddress || "")}</p></div>
        <div className="about-contact-items">
          {value(settings, "hospitalEmail") ? <a href={`mailto:${value(settings, "hospitalEmail")}`}>{value(settings, "hospitalEmail")}</a> : <span>Hospital email not configured</span>}
          {value(settings, "phoneNumber") ? <a href={`tel:${value(settings, "phoneNumber")}`}>{value(settings, "phoneNumber")}</a> : <span>Phone number not configured</span>}
          {value(settings, "website") ? <a href={value(settings, "website")} target="_blank" rel="noreferrer">{value(settings, "website")}</a> : <span>Website not configured</span>}
          <span>{configuredOrPrompt(value(settings, "workingHours"))}</span>
          {mapValue && <a href={mapUrl} target="_blank" rel="noreferrer">View map location</a>}
        </div>
      </section>
    </div>
  );
}
