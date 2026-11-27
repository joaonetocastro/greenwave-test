import Brand from "../../components/layout/Brand";
import { useState } from "react";
import { Alert, Button, Stack, TextField, Typography } from "@mui/material";
import CalendarMonthRounded from "@mui/icons-material/CalendarMonthRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { api, json } from "../../api";
import { errorMessage } from "../../utils/errors";

export default function Auth({
  onLogin,
}: {
  onLogin: (token: string) => void;
}) {
  const [register, setRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    let accountCreated = false;
    try {
      if (register) {
        await api("/users", {
          method: "POST",
          body: json({ username, password }),
        });
        accountCreated = true;
      }
      const result = await api<{ token: string }>("/login", {
        method: "POST",
        body: json({ username, password }),
      });
      onLogin(result.token);
    } catch (err) {
      if (accountCreated) {
        setRegister(false);
        setNotice("Conta criada! Não foi possível entrar automaticamente; tente novamente.");
      }
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-layout">
      <div className="auth-story">
        <Brand light />
        <div>
          <div className="eyebrow light">ESPAÇOS QUE APROXIMAM</div>
          <h1>Boas ideias precisam de um lugar.</h1>
          <p>
            Encontre o espaço certo para conectar pessoas e fazer as coisas
            acontecerem.
          </p>
          <div className="auth-art">
            <div className="art-circle one" />
            <div className="art-circle two" />
            <div className="art-card">
              <CalendarMonthRounded />{" "}
              <span>
                Mais encontros.
                <br />
                <b>Mais possibilidades.</b>
              </span>
            </div>
          </div>
        </div>
        <small>GREENWAVE · GESTÃO DE ESPAÇOS</small>
      </div>
      <div className="auth-form">
        <div className="auth-inner">
          <div className="eyebrow">BEM-VINDO À GREENWAVE</div>
          <Typography variant="h4" sx={{ mt: 2 }}>
            {register ? "Crie sua conta" : "Que bom ter você aqui."}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 4 }}>
            {register
              ? "Comece a reservar espaços para suas ideias."
              : "Entre para organizar seus próximos encontros."}
          </Typography>
          <Stack component="form" spacing={2.5} onSubmit={submit}>
            {error && <Alert severity="error">{error}</Alert>}
            {notice && <Alert severity="success">{notice}</Alert>}
            <TextField
              label="Usuário"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              fullWidth
              inputProps={{ maxLength: 100 }}
              autoComplete="username"
            />
            <TextField
              label="Senha"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
              autoComplete={register ? "new-password" : "current-password"}
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={busy}
              endIcon={<ArrowForwardRounded />}
            >
              {busy ? "Aguarde..." : register ? "Criar conta" : "Entrar"}
            </Button>
          </Stack>
          <Typography
            color="text.secondary"
            sx={{ mt: 4, textAlign: "center" }}
          >
            {register ? "Já tem uma conta?" : "Ainda não tem conta?"}{" "}
            <Button
              disabled={busy}
              onClick={() => {
                setRegister(!register);
                setError("");
                setNotice("");
              }}
            >
              {register ? "Entrar" : "Cadastre-se"}
            </Button>
          </Typography>
        </div>
      </div>
    </div>
  );
}
