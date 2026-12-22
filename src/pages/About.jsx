import { Link } from "react-router-dom";

function About() {
  return (
    <div style={{ padding: "40px 16px" }}>
      <main
        style={{
          maxWidth: "780px",
          margin: "0 auto",
          background: "#fff",
          padding: "32px",
          borderRadius: "12px",
          boxShadow: "0 6px 20px rgba(0, 0, 0, 0.08)",
          lineHeight: 1.7,
        }}
      >
        <h2 style={{ marginBottom: "14px", color: "#2c2c2c" }}>About Go cart</h2>
        <p style={{ color: "#555", marginBottom: "16px" }}>
          Go cart is a lightweight e-commerce storefront originally built with
          HTML, CSS, and vanilla JavaScript, converted here into a React + Vite
          single-page application. Products are fetched from DummyJSON, and your
          shopping cart is saved in localStorage.
        </p>
        <Link
          to="/"
          style={{
            display: "inline-block",
            padding: "10px 18px",
            backgroundColor: "#2874f0",
            color: "#fff",
            textDecoration: "none",
            borderRadius: "6px",
          }}
        >
          Back to Home
        </Link>
      </main>
    </div>
  );
}

export default About;
