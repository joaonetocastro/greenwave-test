import { Button, Chip, Paper, Typography } from "@mui/material";
import CalendarMonthRounded from "@mui/icons-material/CalendarMonthRounded";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import PeopleOutlineRounded from "@mui/icons-material/PeopleOutlineRounded";
import type { Reservation } from "../../api";
import { brDate, date, time } from "../../utils/date";

export default function ReservationCard({
  item,
  onCancel,
}: {
  item: Reservation;
  onCancel: (id: string) => void;
}) {
  return (
    <Paper className="reservation-card" elevation={0}>
      <div className="reservation-date">
        <b>{brDate(item.startAt, { day: "2-digit" })}</b>
        <span>
          {brDate(item.startAt, { month: "short" })
            .replace(".", "")
            .toUpperCase()}
        </span>
      </div>
      <div className="reservation-info">
        <div className="reservation-title">
          <Typography fontWeight={750}>{item.room.name}</Typography>
          <Chip
            size="small"
            label={item.status === "ACTIVE" ? "Confirmado" : "Cancelado"}
            color={item.status === "ACTIVE" ? "success" : "default"}
            variant="outlined"
          />
        </div>
        <div className="reservation-meta">
          <span>
            <CalendarMonthRounded /> {date(item.startAt)} · {time(item.startAt)}{" "}
            às {time(item.endAt)}
          </span>
          <span>
            <PlaceOutlined /> {item.room.location}
          </span>
          <span>
            <PeopleOutlineRounded /> {item.room.capacity} pessoas
          </span>
        </div>
      </div>
      {item.status === "ACTIVE" && (
        <Button color="inherit" onClick={() => onCancel(item.id)}>
          Cancelar
        </Button>
      )}
    </Paper>
  );
}
