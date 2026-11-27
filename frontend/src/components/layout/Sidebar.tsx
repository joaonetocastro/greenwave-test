import Brand from "./Brand";
import CalendarMonthRounded from "@mui/icons-material/CalendarMonthRounded";
import MeetingRoomRounded from "@mui/icons-material/MeetingRoomRounded";
import LogoutRounded from "@mui/icons-material/LogoutRounded";

export type Section = "reservations" | "rooms";

type Props = {
  section: Section;
  onSelect: (section: Section) => void;
  onLogout: () => void;
};

export default function Sidebar({ section, onSelect, onLogout }: Props) {
  return (
    <aside className="sidebar">
      <Brand />
      <div className="sidebar-label">MENU PRINCIPAL</div>
      <nav>
        <button
          className={
            section === "reservations" ? "nav-item active" : "nav-item"
          }
          onClick={() => onSelect("reservations")}
        >
          <CalendarMonthRounded /> Agendamentos
        </button>
        <button
          className={section === "rooms" ? "nav-item active" : "nav-item"}
          onClick={() => onSelect("rooms")}
        >
          <MeetingRoomRounded /> Salas
        </button>
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-note">
          <span>✳</span>
          <b>
            Um espaço para
            <br />
            cada ideia.
          </b>
          <small>Faça seus encontros acontecerem.</small>
        </div>
        <button className="nav-item" onClick={onLogout}>
          <LogoutRounded /> Sair da conta
        </button>
      </div>
    </aside>
  );
}
