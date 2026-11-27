export default function Dziekujemy() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <header style={{ background: "var(--navy)", color: "#fff", padding: "20px 16px" }}>
        <div style={{ maxWidth: 560, margin: "0 auto", display: "flex", gap: 10, alignItems: "center" }}>
          <span className="brand-bar" aria-hidden="true" />
          <span className="brand-name">Cementownia Warta</span>
        </div>
      </header>
      <main style={{ maxWidth: 560, margin: "0 auto", padding: "40px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 className="h1" style={{ fontSize: 26 }}>Dziękujemy, jesteś zapisany</h1>
        <p style={{ margin: 0, color: "var(--ink-2)", lineHeight: 1.5 }}>
          Odezwiemy się w ciągu kilku dni z informacją o praktykach, wydarzeniach i tematach prac. Do zobaczenia w Warcie.
        </p>
      </main>
    </div>
  );
}
