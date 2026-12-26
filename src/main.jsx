import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "./styles.css";
import App from "./App.jsx";
import { backupNow, loadUsers } from "./lib/store.js";

class Guard extends React.Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <main><h1>Something broke on this screen</h1><p>Your log is still saved on this phone. Reload to carry on. If it keeps happening, save a backup first.</p>
        <button className="main" onClick={() => location.reload()}>Reload</button>
        <button className="line" onClick={() => backupNow(loadUsers().users)}>Save a backup</button>
        <p className="dim">{String(this.state.err.message || this.state.err)}</p></main>
    );
  }
}
createRoot(document.getElementById("root")).render(<Guard><App /></Guard>);
if ("serviceWorker" in navigator && import.meta.env.PROD) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
