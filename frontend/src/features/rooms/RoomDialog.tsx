import { useState, type FormEvent } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
} from "@mui/material";
import { api, json, type Room } from "../../api";
import { errorMessage } from "../../utils/errors";

type Props = {
  room: Room | "new";
  token: string;
  onClose: () => void;
  onSaved: () => void;
};

export default function RoomDialog({ room, token, onClose, onSaved }: Props) {
  const initial = room === "new" ? undefined : room;
  const [name, setName] = useState(initial?.name || "");
  const [location, setLocation] = useState(initial?.location || "");
  const [capacity, setCapacity] = useState(String(initial?.capacity || 1));
  const [active, setActive] = useState(initial?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api(
        room === "new" ? "/rooms" : `/rooms/${room.id}`,
        {
          method: room === "new" ? "POST" : "PATCH",
          body: json({
            name: name.trim(),
            location: location.trim(),
            capacity: Number(capacity),
            active,
          }),
        },
        token,
      );
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <Box component="form" onSubmit={save}>
        <DialogTitle>
          {room === "new" ? "Nova sala" : "Editar sala"}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Nome"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              inputProps={{ maxLength: 100 }}
            />
            <TextField
              label="Localização"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              inputProps={{ maxLength: 255 }}
            />
            <TextField
              label="Capacidade"
              type="number"
              required
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              inputProps={{ min: 1, max: 2147483647, step: 1 }}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                />
              }
              label="Sala ativa"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            type="submit"
            variant="contained"
            disabled={saving || !name.trim() || !location.trim()}
          >
            Salvar sala
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
