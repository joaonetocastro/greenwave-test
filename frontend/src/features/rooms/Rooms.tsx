import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Chip,
  Paper,
  Typography,
} from "@mui/material";
import {
  DataGrid,
  type GridColDef,
  type GridPaginationModel,
} from "@mui/x-data-grid";
import AddRounded from "@mui/icons-material/AddRounded";
import { api, type Page, type Room } from "../../api";
import { errorMessage } from "../../utils/errors";
import RoomDialog from "./RoomDialog";

export default function Rooms({
  token,
  admin,
  notify,
}: {
  token: string;
  admin: boolean;
  notify: (s: string) => void;
}) {
  const [rows, setRows] = useState<Room[]>([]);
  const [total, setTotal] = useState(0);
  const [pagination, setPagination] = useState<GridPaginationModel>({
    page: 0,
    pageSize: 10,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Room | null | "new">(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    api<Page<{ rooms: Room[] }>>(
      `/rooms?limit=${pagination.pageSize}&offset=${pagination.page * pagination.pageSize}`,
      {},
      token,
    )
      .then((data) => {
        if (live) {
          setRows(data.rooms);
          setTotal(data.total);
          setError("");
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
  }, [token, pagination, version]);
  function open(room?: Room) {
    setEditing(room || "new");
    setError("");
  }
  const columns: GridColDef<Room>[] = [
    { field: "name", headerName: "SALA", flex: 1.3, minWidth: 160 },
    { field: "location", headerName: "LOCALIZAÇÃO", flex: 1, minWidth: 150 },
    {
      field: "capacity",
      headerName: "CAPACIDADE",
      flex: 0.8,
      minWidth: 120,
      renderCell: (p) => `${p.value} pessoas`,
    },
    {
      field: "active",
      headerName: "STATUS",
      flex: 0.7,
      minWidth: 110,
      renderCell: (p) => (
        <Chip
          size="small"
          label={p.value ? "Ativa" : "Inativa"}
          color={p.value ? "success" : "default"}
          variant="outlined"
        />
      ),
    },
    ...(admin
      ? [
          {
            field: "actions",
            headerName: "",
            sortable: false,
            width: 100,
            renderCell: (p: { row: Room }) => (
              <Button size="small" onClick={() => open(p.row)}>
                Editar
              </Button>
            ),
          },
        ]
      : []),
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">ESPAÇOS GREENWAVE</div>
          <Typography variant="h4">Nossas salas</Typography>
          <Typography color="text.secondary">
            Conheça e gerencie os espaços disponíveis.
          </Typography>
        </div>
        {admin && (
          <Button
            variant="contained"
            startIcon={<AddRounded />}
            onClick={() => open()}
          >
            Nova sala
          </Button>
        )}
      </div>
      {error && !editing && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      <Paper className="panel" elevation={0}>
        <div className="panel-heading">
          <div>
            <Typography variant="h6">Todas as salas</Typography>
            <Typography variant="body2" color="text.secondary">
              {total}{" "}
              {total === 1 ? "espaço cadastrado" : "espaços cadastrados"}
            </Typography>
          </div>
        </div>
        <DataGrid
          rows={rows}
          columns={columns}
          loading={loading}
          rowCount={total}
          paginationMode="server"
          paginationModel={pagination}
          onPaginationModelChange={setPagination}
          pageSizeOptions={[10, 25, 50]}
          disableRowSelectionOnClick
          disableColumnFilter
          disableColumnMenu
          disableColumnSorting
          autoHeight
          localeText={{
            noRowsLabel: "Nenhuma sala cadastrada",
            footerRowSelected: (count) => `${count} selecionada(s)`,
          }}
          sx={{
            border: 0,
            "& .MuiDataGrid-columnHeaders": {
              bgcolor: "#f8faf7",
              color: "#77877e",
              fontSize: 11,
              letterSpacing: 1,
            },
            "& .MuiDataGrid-cell": { display: "flex", alignItems: "center" },
          }}
        />
      </Paper>
      {editing && (
        <RoomDialog
          room={editing}
          token={token}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setVersion((v) => v + 1);
            notify("Sala salva com sucesso.");
          }}
        />
      )}
    </>
  );
}
