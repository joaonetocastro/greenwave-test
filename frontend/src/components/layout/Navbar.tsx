import { Chip } from "@mui/material";
import type { Section } from "./Sidebar";

export default function Navbar({
  section,
  admin,
}: {
  section: Section;
  admin: boolean;
}) {
  return (
    <header className="topbar">
      <span>
        GESTÃO DE ESPAÇOS <span className="slash">/</span>{" "}
        {section === "rooms" ? "SALAS" : "AGENDAMENTOS"}
      </span>
      <Chip
        size="small"
        label={admin ? "Administrador" : "Minha conta"}
        sx={{ bgcolor: "#e7f4f5", color: "#006d78", fontWeight: 700 }}
      />
    </header>
  );
}
