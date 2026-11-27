import { useCallback, useEffect, useState } from "react";
import { Snackbar } from "@mui/material";
import { readToken } from "./api";
import Navbar from "./components/layout/Navbar";
import Sidebar, { type Section } from "./components/layout/Sidebar";
import Auth from "./features/auth/Auth";
import Reservations from "./features/reservations/Reservations";
import Rooms from "./features/rooms/Rooms";

export default function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem("greenwave_token") || "",
  );
  const actor = readToken(token);
  const [section, setSection] = useState<Section>("reservations");
  const [message, setMessage] = useState("");
  const logout = useCallback(() => {
    localStorage.removeItem("greenwave_token");
    setToken("");
  }, []);
  useEffect(() => {
    if (!token) return;
    if (!actor) {
      logout();
      return;
    }
    const timer = window.setTimeout(
      logout,
      Math.min(actor.exp * 1000 - Date.now(), 2147483647),
    );
    return () => window.clearTimeout(timer);
  }, [token, actor?.exp, logout]);
  if (!actor)
    return (
      <Auth
        onLogin={(value) => {
          localStorage.setItem("greenwave_token", value);
          setToken(value);
        }}
      />
    );
  return (
    <div className="app-shell">
      <Sidebar section={section} onSelect={setSection} onLogout={logout} />
      <main className="main">
        <Navbar section={section} admin={actor.role === "ADMIN"} />
        <div className="content">
          {section === "rooms" ? (
            <Rooms
              token={token}
              admin={actor.role === "ADMIN"}
              notify={setMessage}
            />
          ) : (
            <Reservations token={token} notify={setMessage} />
          )}
        </div>
      </main>
      <Snackbar
        open={!!message}
        autoHideDuration={4500}
        onClose={() => setMessage("")}
        message={message}
      />
    </div>
  );
}
