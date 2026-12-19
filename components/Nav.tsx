export default function Nav() {
  return (
    <nav className="nav">
      <div className="brand display">
        <div className="brand-bars"><span /><span /><span /></div>
        J.A.R.V.I.S
      </div>
      <div className="nav-links">
        <a className="nav-link active" href="#">Dashboard</a>
        <a className="nav-link" href="#calendar">Calendar</a>
        <a className="nav-link" href="#habits">Habits</a>
        <a className="nav-link" href="#vault">Vault</a>
        <a className="nav-link" href="#folders">Folders</a>
        <button className="pill-btn" style={{ marginLeft: "0.6rem" }}>Talk to JARVIS</button>
      </div>
    </nav>
  );
}
