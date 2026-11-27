import React from "react";
import { createRoot } from "react-dom/client";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import "dayjs/locale/pt-br";
import App from "./App";
import "./style.css";

const theme = createTheme({
  palette: {
    primary: { main: "#006da8" },
    secondary: { main: "#24b72c" },
    background: { default: "#f4f8f9" },
  },
  typography: {
    fontFamily: '"DM Sans", sans-serif',
    h3: { fontFamily: '"Manrope", sans-serif', fontWeight: 750 },
    h4: { fontFamily: '"Manrope", sans-serif', fontWeight: 750 },
    h5: { fontFamily: '"Manrope", sans-serif', fontWeight: 750 },
    h6: { fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 700 },
  },
  shape: { borderRadius: 12 },
  components: { MuiButton: { defaultProps: { disableElevation: true } } },
});

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="pt-br">
        <App />
      </LocalizationProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
