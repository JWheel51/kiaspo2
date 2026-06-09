import { useState } from "react";

// ─── Config ────────────────────────────────────────────────────────────────
// Replace with your preferred email delivery service endpoint.
// Out-of-the-box options are shown in comments below.
const EMAIL_CONFIG = {
  // Option A: Your own API route (Next.js / Express / etc.)
  endpoint: "/api/send-email",

  // Option B: EmailJS (https://www.emailjs.com) — no backend needed
  // endpoint: `https://api.emailjs.com/api/v1.0/email/send`,

  // Option C: Formspree (https://formspree.io) — no backend needed
  // endpoint: `https://formspree.io/f/YOUR_FORM_ID`,

  recipient: "you@example.com",   // ← change this
};

// ─── Email payload builder ─────────────────────────────────────────────────
// Adapts the form data into the shape each service expects.
// Swap out the body/headers for your chosen provider.
function buildRequest(formData) {
  // --- Generic JSON POST (works with Next.js /api, Express, etc.) ---
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      to: EMAIL_CONFIG.recipient,
      subject: `New message from ${formData.name}`,
      replyTo: formData.email,
      fields: formData,          // full payload for your backend template
    }),
  };

  // --- Formspree variant (uncomment if using Formspree) ---
  // return {
  //   method: "POST",
  //   headers: { "Content-Type": "application/json", Accept: "application/json" },
  //   body: JSON.stringify(formData),
  // };

  // --- EmailJS variant (uncomment if using EmailJS) ---
  // return {
  //   method: "POST",
  //   headers: { "Content-Type": "application/json" },
  //   body: JSON.stringify({
  //     service_id: "YOUR_SERVICE_ID",
  //     template_id: "YOUR_TEMPLATE_ID",
  //     user_id: "YOUR_PUBLIC_KEY",
  //     template_params: {
  //       from_name: formData.name,
  //       reply_to: formData.email,
  //       message: formData.message,
  //       to_email: EMAIL_CONFIG.recipient,
  //     },
  //   }),
  // };
}

// ─── Validation ────────────────────────────────────────────────────────────
function validate(fields) {
  const errors = {};
  if (!fields.name.trim()) errors.name = "Name is required.";
  if (!fields.email.trim()) {
    errors.email = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!fields.subject.trim()) errors.subject = "Subject is required.";
  if (!fields.message.trim()) errors.message = "Message is required.";
  return errors;
}

// ─── Component ─────────────────────────────────────────────────────────────
export default function ContactForm() {
  const [fields, setFields] = useState({
    name: "", email: "", subject: "", message: "",
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | success | error
  const [serverError, setServerError] = useState("");

  function handleChange(e) {
    const { name, value } = e.target;
    setFields((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate(fields);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setStatus("sending");
    setServerError("");

    try {
      const res = await fetch(EMAIL_CONFIG.endpoint, buildRequest(fields));

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || `Server responded with ${res.status}`);
      }

      setStatus("success");
      setFields({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setStatus("error");
      setServerError(err.message || "Something went wrong. Please try again.");
    }
  }

  function handleReset() {
    setStatus("idle");
    setServerError("");
  }

  // ── Success screen ───────────────────────────────────────────────────────
  if (status === "success") {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <div style={styles.successIcon}>✓</div>
          <h2 style={styles.successHeading}>Message sent</h2>
          <p style={styles.successBody}>
            We'll get back to you at <strong>{fields.email || "your inbox"}</strong> as soon as possible.
          </p>
          <button style={styles.btn} onClick={handleReset}>
            Send another message
          </button>
        </div>
      </div>
    );
  }

  // ── Form ─────────────────────────────────────────────────────────────────
  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <header style={styles.header}>
          <h1 style={styles.title}>Get in touch</h1>
          <p style={styles.subtitle}>
            Fill in the form and your message goes straight to{" "}
            <code style={styles.code}>{EMAIL_CONFIG.recipient}</code>.
          </p>
        </header>

        <form onSubmit={handleSubmit} noValidate style={styles.form}>
          {/* Name + Email row */}
          <div style={styles.row}>
            <Field
              label="Name"
              name="name"
              type="text"
              placeholder="Jane Smith"
              value={fields.name}
              error={errors.name}
              onChange={handleChange}
              autoComplete="name"
            />
            <Field
              label="Email"
              name="email"
              type="email"
              placeholder="jane@example.com"
              value={fields.email}
              error={errors.email}
              onChange={handleChange}
              autoComplete="email"
            />
          </div>

          {/* Subject */}
          <Field
            label="Subject"
            name="subject"
            type="text"
            placeholder="What's this about?"
            value={fields.subject}
            error={errors.subject}
            onChange={handleChange}
          />

          {/* Message */}
          <Field
            label="Message"
            name="message"
            type="textarea"
            placeholder="Write your message here…"
            value={fields.message}
            error={errors.message}
            onChange={handleChange}
            rows={5}
          />

          {/* Server error banner */}
          {status === "error" && (
            <div style={styles.errorBanner} role="alert">
              <span style={styles.errorBannerIcon}>!</span>
              {serverError}
            </div>
          )}

          <button
            type="submit"
            style={{ ...styles.btn, ...(status === "sending" ? styles.btnDisabled : {}) }}
            disabled={status === "sending"}
          >
            {status === "sending" ? "Sending…" : "Send message"}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Field sub-component ───────────────────────────────────────────────────
function Field({ label, name, type, placeholder, value, error, onChange, rows, autoComplete }) {
  const inputStyle = {
    ...styles.input,
    ...(error ? styles.inputError : {}),
  };

  return (
    <div style={styles.fieldWrapper}>
      <label htmlFor={name} style={styles.label}>{label}</label>
      {type === "textarea" ? (
        <textarea
          id={name}
          name={name}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          rows={rows || 4}
          style={{ ...inputStyle, resize: "vertical", lineHeight: "1.6" }}
          aria-describedby={error ? `${name}-error` : undefined}
        />
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          style={inputStyle}
          autoComplete={autoComplete}
          aria-describedby={error ? `${name}-error` : undefined}
        />
      )}
      {error && (
        <span id={`${name}-error`} style={styles.fieldError} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────
const palette = {
  bg: "#F7F8FA",
  card: "#FFFFFF",
  ink: "#1A1A2E",
  muted: "#6B7280",
  accent: "#4F46E5",
  accentHover: "#4338CA",
  border: "#E5E7EB",
  borderFocus: "#4F46E5",
  errorRed: "#DC2626",
  errorBg: "#FEF2F2",
  successGreen: "#059669",
  successBg: "#ECFDF5",
};

const styles = {
  page: {
    minHeight: "100vh",
    background: palette.bg,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "40px 16px",
    fontFamily: "'Inter', system-ui, sans-serif",
    boxSizing: "border-box",
  },
  card: {
    background: palette.card,
    borderRadius: "16px",
    boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
    padding: "48px",
    width: "100%",
    maxWidth: "640px",
    boxSizing: "border-box",
  },
  header: { marginBottom: "36px" },
  title: {
    margin: "0 0 8px",
    fontSize: "28px",
    fontWeight: "700",
    color: palette.ink,
    letterSpacing: "-0.5px",
  },
  subtitle: {
    margin: 0,
    fontSize: "15px",
    color: palette.muted,
    lineHeight: "1.6",
  },
  code: {
    background: "#F3F4F6",
    padding: "2px 6px",
    borderRadius: "4px",
    fontFamily: "'Fira Code', monospace",
    fontSize: "13px",
    color: palette.accent,
  },
  form: { display: "flex", flexDirection: "column", gap: "20px" },
  row: { display: "flex", gap: "16px", flexWrap: "wrap" },
  fieldWrapper: { flex: "1 1 200px", display: "flex", flexDirection: "column", gap: "6px" },
  label: {
    fontSize: "13px",
    fontWeight: "600",
    color: palette.ink,
    letterSpacing: "0.02em",
  },
  input: {
    padding: "10px 14px",
    fontSize: "15px",
    color: palette.ink,
    background: "#FAFAFA",
    border: `1.5px solid ${palette.border}`,
    borderRadius: "8px",
    outline: "none",
    transition: "border-color 0.15s",
    width: "100%",
    boxSizing: "border-box",
  },
  inputError: { borderColor: palette.errorRed, background: palette.errorBg },
  fieldError: { fontSize: "12px", color: palette.errorRed, marginTop: "2px" },
  errorBanner: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "12px 16px",
    background: palette.errorBg,
    border: `1px solid #FECACA`,
    borderRadius: "8px",
    color: palette.errorRed,
    fontSize: "14px",
  },
  errorBannerIcon: {
    width: "20px",
    height: "20px",
    borderRadius: "50%",
    background: palette.errorRed,
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "12px",
    fontWeight: "700",
    flexShrink: 0,
  },
  btn: {
    padding: "12px 28px",
    background: palette.accent,
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer",
    alignSelf: "flex-start",
    transition: "background 0.15s",
  },
  btnDisabled: {
    background: "#A5B4FC",
    cursor: "not-allowed",
  },
  // Success screen
  successIcon: {
    width: "56px",
    height: "56px",
    borderRadius: "50%",
    background: palette.successBg,
    color: palette.successGreen,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "24px",
    fontWeight: "700",
    marginBottom: "20px",
  },
  successHeading: {
    margin: "0 0 8px",
    fontSize: "24px",
    fontWeight: "700",
    color: palette.ink,
  },
  successBody: {
    margin: "0 0 28px",
    fontSize: "15px",
    color: palette.muted,
    lineHeight: "1.6",
  },
};
