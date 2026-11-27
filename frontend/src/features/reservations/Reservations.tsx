import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import type { Dayjs } from "dayjs";
import CalendarMonthRounded from "@mui/icons-material/CalendarMonthRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import {
  api,
  json,
  type Availability,
  type Page,
  type Reservation,
  type Room,
} from "../../api";
import { time, today } from "../../utils/date";
import { errorMessage } from "../../utils/errors";
import ReservationCard from "./ReservationCard";

export default function Reservations({
  token,
  notify,
}: {
  token: string;
  notify: (s: string) => void;
}) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [items, setItems] = useState<Reservation[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [room, setRoom] = useState("");
  const [day, setDay] = useState<Dayjs>(today());
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [availabilityError, setAvailabilityError] = useState("");
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cancelId, setCancelId] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        let all: Room[] = [],
          offset = 0,
          total = 0;
        do {
          const result = await api<Page<{ rooms: Room[] }>>(
            `/rooms?limit=100&offset=${offset}`,
            {},
            token,
          );
          all = all.concat(result.rooms);
          total = result.total;
          offset += result.rooms.length;
          if (!result.rooms.length) break;
        } while (offset < total);
        if (live) setRooms(all.filter((r) => r.active));
      } catch (e) {
        if (live) setError(errorMessage(e));
      }
    }
    load();
    return () => {
      live = false;
    };
  }, [token, version]);
  useEffect(() => {
    let live = true;
    setLoading(true);
    api<Page<{ reservations: Reservation[] }>>(
      `/reservations?limit=6&offset=${page * 6}`,
      {},
      token,
    )
      .then((data) => {
        if (live) {
          setItems(data.reservations);
          setTotal(data.total);
        }
      })
      .catch((e) => {
        if (live) setError(errorMessage(e));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [token, page, version]);
  useEffect(() => {
    if (!room) {
      setAvailability(null);
      return;
    }
    let live = true;
    setAvailability(null);
    setChecking(true);
    setAvailabilityError("");
    api<Availability>(
      `/rooms/${room}/availability?day=${day.format("YYYY-MM-DD")}`,
      {},
      token,
    )
      .then((data) => {
        if (live) setAvailability(data);
      })
      .catch((e) => {
        if (live) setAvailabilityError(errorMessage(e));
      })
      .finally(() => {
        if (live) setChecking(false);
      });
    return () => {
      live = false;
    };
  }, [room, day, token, version]);
  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!room || !start || !end) return;
    setBusy(true);
    setFormError("");
    try {
      await api(
        "/reservations",
        {
          method: "POST",
          body: json({
            roomId: room,
            startAt: new Date(
              `${day.format("YYYY-MM-DD")}T${start}:00-03:00`,
            ).toISOString(),
            endAt: new Date(
              `${day.format("YYYY-MM-DD")}T${end}:00-03:00`,
            ).toISOString(),
          }),
        },
        token,
      );
      setStart("");
      setEnd("");
      setPage(0);
      setVersion((v) => v + 1);
      notify("Agendamento criado com sucesso.");
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function cancel() {
    setBusy(true);
    try {
      await api(`/reservations/${cancelId}/cancel`, { method: "PATCH" }, token);
      setCancelId("");
      setVersion((v) => v + 1);
      notify("Agendamento cancelado.");
    } catch (e) {
      setError(errorMessage(e));
      setCancelId("");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">ORGANIZE SEUS ENCONTROS</div>
          <Typography variant="h4">
            Seu próximo encontro começa aqui<span className="accent">.</span>
          </Typography>
          <Typography color="text.secondary">
            Escolha um espaço, reserve um horário e faça acontecer.
          </Typography>
        </div>
        <div className="date-badge">
          <CalendarMonthRounded /> {today().format("DD [de] MMMM, YYYY")}
        </div>
      </div>
      {error && (
        <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      <div className="booking-grid">
        <Paper className="panel calendar-panel" elevation={0}>
          <div className="panel-heading">
            <div className="step">01 / ESCOLHA A DATA</div>
            <Typography variant="h6">Quando vamos nos encontrar?</Typography>
            <Typography variant="body2" color="text.secondary">
              Selecione um dia no calendário.
            </Typography>
          </div>
          <DateCalendar
            value={day}
            onChange={(value) => {
              if (value) {
                setDay(value);
                setStart("");
                setEnd("");
              }
            }}
            minDate={today()}
            sx={{ width: "100%", maxWidth: 360 }}
          />
          <div className="timezone">Horários no fuso de Brasília (GMT−3)</div>
        </Paper>
        <Paper className="panel booking-panel" elevation={0}>
          <div className="panel-heading">
            <div className="step">02 / RESERVE UM ESPAÇO</div>
            <Typography variant="h6">Encontre sua sala</Typography>
            <Typography variant="body2" color="text.secondary">
              Confira os horários livres para a data escolhida.
            </Typography>
          </div>
          <Stack component="form" spacing={2} onSubmit={create}>
            {formError && (
              <Alert severity="error" onClose={() => setFormError("")}>
                {formError}
              </Alert>
            )}
            <TextField
              select
              label="Sala"
              value={room}
              onChange={(e) => {
                setRoom(e.target.value);
                setStart("");
                setEnd("");
              }}
              required
              fullWidth
            >
              <MenuItem value="" disabled>
                Selecione uma sala
              </MenuItem>
              {rooms.map((r) => (
                <MenuItem key={r.id} value={r.id}>
                  {r.name} · {r.location} · {r.capacity} pessoas
                </MenuItem>
              ))}
            </TextField>
            <div className="availability">
              <div className="availability-title">
                <span className="availability-dot" /> DISPONIBILIDADE{" "}
                <span>{day.format("DD/MM")}</span>
              </div>
              {!room ? (
                <p>Selecione uma sala para consultar os horários.</p>
              ) : checking ? (
                <CircularProgress size={20} />
              ) : availabilityError ? (
                <p>{availabilityError}</p>
              ) : !availability?.active ? (
                <p>Esta sala está inativa.</p>
              ) : availability.available.length ? (
                <div className="slots">
                  {availability.available.map((slot) => (
                    <span key={slot.startAt}>
                      {time(slot.startAt)} – {time(slot.endAt)}
                    </span>
                  ))}
                </div>
              ) : (
                <p>Não há horários disponíveis neste dia.</p>
              )}
            </div>
            <div className="time-fields">
              <TextField
                label="Início"
                type="time"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                required
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                label="Fim"
                type="time"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                required
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </div>
            <Typography variant="caption" color="text.secondary">
              Reservas de 30 minutos a 4 horas, entre 07h e 20h.
            </Typography>
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={
                busy || !availability?.active || !availability.available.length
              }
              endIcon={<ArrowForwardRounded />}
            >
              Confirmar agendamento
            </Button>
          </Stack>
        </Paper>
      </div>
      <div className="section-heading">
        <div>
          <div className="eyebrow">ACOMPANHE SEUS ENCONTROS</div>
          <Typography variant="h5">Agendamentos</Typography>
          <Typography variant="body2" color="text.secondary">
            Consulte e gerencie suas reservas.
          </Typography>
        </div>
        <span className="count-badge">{total} no total</span>
      </div>
      {loading ? (
        <Box sx={{ textAlign: "center", p: 4 }}>
          <CircularProgress size={28} />
        </Box>
      ) : items.length === 0 ? (
        <Paper className="empty panel" elevation={0}>
          <CalendarMonthRounded />
          <Typography fontWeight={700}>Nenhum agendamento por aqui</Typography>
          <Typography color="text.secondary" variant="body2">
            Escolha uma data e uma sala para começar.
          </Typography>
        </Paper>
      ) : (
        <div className="reservation-list">
          {items.map((item) => (
            <ReservationCard key={item.id} item={item} onCancel={setCancelId} />
          ))}
        </div>
      )}
      <div className="pagination">
        <Button
          disabled={page === 0 || loading}
          onClick={() => setPage((p) => p - 1)}
        >
          Anterior
        </Button>
        <Typography variant="body2" color="text.secondary">
          Página {page + 1} de {Math.max(1, Math.ceil(total / 6))}
        </Typography>
        <Button
          disabled={(page + 1) * 6 >= total || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          Próxima
        </Button>
      </div>
      <Dialog open={!!cancelId} onClose={() => setCancelId("")}>
        <DialogTitle>Cancelar agendamento?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            O cancelamento só é permitido com pelo menos uma hora de
            antecedência.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelId("")}>Voltar</Button>
          <Button color="error" onClick={cancel} disabled={busy}>
            Confirmar cancelamento
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
