import { useState, useEffect, useMemo, type MouseEvent, type JSX } from "react";
import { UserButton, useUser } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "@mui/material/styles";
import {
  Box,
  Stack,
  Typography,
  Button,
  IconButton,
  Tooltip,
  AppBar,
  Toolbar,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  TextField,
  InputAdornment,
  Chip,
  Card,
  CardActionArea,
  CardContent,
  Menu,
  MenuItem,
  Tabs,
  Tab,
  ToggleButtonGroup,
  ToggleButton,
  Select,
  FormControl,
  Skeleton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
  Badge,
} from "@mui/material";
import {
  Search,
  NotificationsNoneOutlined,
  DarkModeOutlined,
  LightModeOutlined,
  ChevronLeft,
  ChevronRight,
  DashboardOutlined,
  WidgetsOutlined,
  PeopleAltOutlined,
  SettingsOutlined,
  Add,
  MoreVert,
  ViewModuleOutlined,
  ViewListOutlined,
  SwapVert,
  ContentCopyOutlined,
  EditOutlined,
  FileCopyOutlined,
  ShareOutlined,
  CropSquareOutlined,
  AccountTreeOutlined,
  LightbulbOutlined,
  GridOnOutlined,
  DeleteOutlined,
} from "@mui/icons-material";
import { UserService } from "../Services/UserService";
import { BoardService } from "../Services/BoardService";
import type { Board } from "../types/board.types";
import CreateBoardModal from "../compoenents/CreateBoardModal";

// ---- Design tokens (promote these into a real MUI theme once you touch App.tsx) ----
const tokens = {
  canvas: "#F5F6F8",
  surface: "#FFFFFF",
  ink: "#15171C",
  slate: "#5B616E",
  hairline: "#E4E6EB",
  brand: "#4B4FE0",
  brandHover: "#3D40C9",
  brandSoft: "#EEEEFC",
  rail: "#14161B",
  railHover: "rgba(255,255,255,0.07)",
  railText: "rgba(255,255,255,0.72)",
};

// Requires IBM Plex Sans / IBM Plex Mono loaded (Google Fonts link or @fontsource
// package). Falls back cleanly to system fonts if not installed yet.
const FONT_UI = "'IBM Plex Sans','Inter',system-ui,sans-serif";
const FONT_MONO = "'IBM Plex Mono','SFMono-Regular',monospace";

// Deterministic per-board accent, standing in for real multiplayer presence colors.
const PRESENCE_COLORS = ["#F2664B", "#E0982E", "#1CA890", "#D6488F", "#4B4FE0"];

function hashId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function presenceColorFor(id: string): string {
  return PRESENCE_COLORS[hashId(id) % PRESENCE_COLORS.length];
}

// Placeholder only — swap for board.updatedAt once the API returns it.
const RELATIVE_TIME_PLACEHOLDERS = [
  "Edited just now",
  "Edited 2h ago",
  "Edited yesterday",
  "Edited 3d ago",
  "Edited last week",
];
function relativeTimeFor(id: string): string {
  return RELATIVE_TIME_PLACEHOLDERS[hashId(id) % RELATIVE_TIME_PLACEHOLDERS.length];
}

type NavKey = "boards" | "templates" | "shared" | "trash";

const NAV_ITEMS: { key: NavKey; label: string; icon: JSX.Element }[] = [
  { key: "boards", label: "Boards", icon: <DashboardOutlined fontSize="small" /> },
  { key: "templates", label: "Templates", icon: <WidgetsOutlined fontSize="small" /> },
  { key: "shared", label: "Shared with me", icon: <PeopleAltOutlined fontSize="small" /> },
  { key: "trash", label: "Trash", icon: <DeleteOutlined fontSize="small" /> },
];

const QUICK_START = [
  { key: "blank", label: "Blank canvas", icon: <CropSquareOutlined fontSize="small" /> },
  { key: "flow", label: "Flowchart", icon: <AccountTreeOutlined fontSize="small" /> },
  { key: "brainstorm", label: "Brainstorm", icon: <LightbulbOutlined fontSize="small" /> },
  { key: "wireframe", label: "Wireframe", icon: <GridOnOutlined fontSize="small" /> },
];

export default function Dashboard() {
  const { user } = useUser();
  const navigate = useNavigate();
  const theme = useTheme();

  const [synced, setSynced] = useState(false);
  const [loadingBoards, setLoadingBoards] = useState(true);
  const [boards, setBoards] = useState<Board[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [feedback, setFeedback] = useState<{
    message: string;
    severity: "success" | "error" | "info";
  } | null>(null);

  const [railOpen, setRailOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(false); // decorative — wire to a real ThemeContext later
  const [activeNav, setActiveNav] = useState<NavKey>("boards");
  const [boardsView, setBoardsView] = useState<"all" | "recent">("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "name">("recent");
  const [view, setView] = useState<"grid" | "list">("grid");

  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuBoard, setMenuBoard] = useState<Board | null>(null);

  const [renameTarget, setRenameTarget] = useState<Board | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Board | null>(null);
  const [shareTarget, setShareTarget] = useState<Board | null>(null);

  useEffect(() => {
    if (!user) return;
    UserService.syncUser({
      email: user.emailAddresses[0]?.emailAddress ?? "",
      displayName: user.firstName ?? "",
      avatarUrl: user.imageUrl,
    })
      .then(() => setSynced(true))
      .catch((error) => {
        console.error("Error syncing user:", error);
        setFeedback({ message: "Failed to sync your account. Please refresh.", severity: "error" });
      });
  }, [user]);

  useEffect(() => {
    if (!synced) return;
    BoardService.getBoards()
      .then((res) => setBoards(res.data))
      .catch((error) => {
        console.error("Failed to load boards:", error);
        setFeedback({ message: "Couldn't load your boards. Please refresh.", severity: "error" });
      })
      .finally(() => setLoadingBoards(false));
  }, [synced]);

  const handleBoardCreated = (board: Board) => {
    setBoards((prev) => [board, ...prev]);
    navigate(`/board/${board?.id}`);
  };

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  const mostRecentBoard = boards[0];

  const visibleBoards = useMemo(() => {
    let list = boardsView === "recent" ? boards.slice(0, 4) : boards;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((b) => b.title.toLowerCase().includes(q));
    }
    if (sortBy === "name") {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [boards, boardsView, query, sortBy]);

  const openCardMenu = (e: MouseEvent<HTMLElement>, board: Board) => {
    e.stopPropagation();
    setMenuAnchor(e.currentTarget);
    setMenuBoard(board);
  };
  const closeCardMenu = () => {
    setMenuAnchor(null);
    setMenuBoard(null);
  };

  const handleRenameOpen = () => {
    if (menuBoard) {
      setRenameTarget(menuBoard);
      setRenameValue(menuBoard.title);
    }
    closeCardMenu();
  };
  const handleRenameConfirm = () => {
    if (!renameTarget) return;
    // Local-only optimistic update — call BoardService.rename(id, title) once it exists.
    setBoards((prev) =>
      prev.map((b) => (b.id === renameTarget.id ? { ...b, title: renameValue.trim() || b.title } : b))
    );
    setRenameTarget(null);
    setFeedback({ message: "Board renamed.", severity: "success" });
  };

  const handleDuplicate = () => {
    if (!menuBoard) return;
    // Local-only clone — call BoardService.duplicate(id) once it exists.
    const copy: Board = { ...menuBoard, id: `local-${Date.now()}`, title: `${menuBoard.title} copy` };
    setBoards((prev) => [copy, ...prev]);
    setFeedback({ message: "Board duplicated locally.", severity: "info" });
    closeCardMenu();
  };

  const handleDeleteOpen = () => {
    if (menuBoard) setDeleteTarget(menuBoard);
    closeCardMenu();
  };
  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    // Local-only removal — call BoardService.delete(id) once it exists.
    setBoards((prev) => prev.filter((b) => b.id !== deleteTarget.id));
    setDeleteTarget(null);
    setFeedback({ message: "Board deleted.", severity: "success" });
  };

  const handleShareOpen = () => {
    if (menuBoard) setShareTarget(menuBoard);
    closeCardMenu();
  };
  const shareLink = shareTarget ? `${window.location.origin}/join/${shareTarget.id}` : "";
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareLink);
      setFeedback({ message: "Link copied to clipboard.", severity: "success" });
    } catch {
      setFeedback({ message: "Couldn't copy the link.", severity: "error" });
    }
  };

  const railWidth = railOpen ? 232 : 76;

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: tokens.canvas, fontFamily: FONT_UI }}>
      {/* ---------- Nav rail ---------- */}
      <Drawer
        variant="permanent"
        sx={{
          width: railWidth,
          flexShrink: 0,
          transition: theme.transitions.create("width", { duration: theme.transitions.duration.shortest }),
          "& .MuiDrawer-paper": {
            width: railWidth,
            boxSizing: "border-box",
            bgcolor: tokens.rail,
            borderRight: "none",
            overflowX: "hidden",
            transition: theme.transitions.create("width", { duration: theme.transitions.duration.shortest }),
          },
        }}
      >
        <Stack sx={{ height: "100%" }}>
          <Stack
            direction="row"
            spacing={1.5}
            sx={{
              px: railOpen ? 2.5 : 0,
              py: 3,
              alignItems: "center",
              justifyContent: railOpen ? "flex-start" : "center",
            }}
          >
            <Box
              sx={{
                width: 30,
                height: 30,
                borderRadius: "8px",
                bgcolor: tokens.brand,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Typography sx={{ color: "#fff", fontWeight: 700, fontFamily: FONT_UI, fontSize: 15 }}>C</Typography>
            </Box>
            {railOpen && (
              <Typography sx={{ color: "#fff", fontWeight: 600, fontFamily: FONT_UI, fontSize: 16 }}>
                CapCanvo
              </Typography>
            )}
          </Stack>

          <List sx={{ px: railOpen ? 1.5 : 1, flexGrow: 1 }}>
            {NAV_ITEMS.map((item) => (
              <ListItemButton
                key={item.key}
                selected={activeNav === item.key}
                onClick={() => setActiveNav(item.key)}
                sx={{
                  borderRadius: "8px",
                  mb: 0.5,
                  color: tokens.railText,
                  justifyContent: railOpen ? "flex-start" : "center",
                  px: railOpen ? 1.5 : 0,
                  borderLeft: activeNav === item.key ? `3px solid ${tokens.brand}` : "3px solid transparent",
                  "&.Mui-selected": { bgcolor: tokens.railHover, color: "#fff" },
                  "&:hover": { bgcolor: tokens.railHover },
                }}
              >
                <ListItemIcon sx={{ minWidth: 0, mr: railOpen ? 1.5 : 0, color: "inherit" }}>
                  {item.icon}
                </ListItemIcon>
                {railOpen && (
                  <ListItemText
                    primary={item.label}
                    slotProps={{ primary: { sx: { fontFamily: FONT_UI, fontSize: 14, fontWeight: 500 } } }}
                  />
                )}
              </ListItemButton>
            ))}
          </List>

          <Box sx={{ p: railOpen ? 1.5 : 1 }}>
            <ListItemButton
              sx={{
                borderRadius: "8px",
                color: tokens.railText,
                justifyContent: railOpen ? "flex-start" : "center",
                px: railOpen ? 1.5 : 0,
                "&:hover": { bgcolor: tokens.railHover },
              }}
            >
              <ListItemIcon sx={{ minWidth: 0, mr: railOpen ? 1.5 : 0, color: "inherit" }}>
                <SettingsOutlined fontSize="small" />
              </ListItemIcon>
              {railOpen && (
                <ListItemText primary="Settings" slotProps={{ primary: { sx: { fontFamily: FONT_UI, fontSize: 14 } } }} />
              )}
            </ListItemButton>
          </Box>
          <Divider sx={{ borderColor: "rgba(255,255,255,0.08)" }} />
          <Stack sx={{ py: 1.5, alignItems: "center" }}>
            <IconButton size="small" onClick={() => setRailOpen((o) => !o)} sx={{ color: tokens.railText }}>
              {railOpen ? <ChevronLeft fontSize="small" /> : <ChevronRight fontSize="small" />}
            </IconButton>
          </Stack>
        </Stack>
      </Drawer>

      {/* ---------- Main ---------- */}
      <Box component="main" sx={{ flexGrow: 1, minWidth: 0 }}>
        <AppBar
          position="sticky"
          elevation={0}
          sx={{ bgcolor: tokens.surface, color: tokens.ink, borderBottom: `1px solid ${tokens.hairline}` }}
        >
          <Toolbar disableGutters sx={{ minHeight: 64, px: 3, display: "flex", justifyContent: "space-between" }}>
            <Typography sx={{ fontFamily: FONT_UI, fontWeight: 600, fontSize: 17, textTransform: "capitalize" }}>
              {activeNav === "boards" ? "Boards" : activeNav}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <Tooltip title="Notifications">
                <IconButton>
                  <Badge badgeContent={2} color="error" variant="dot">
                    <NotificationsNoneOutlined />
                  </Badge>
                </IconButton>
              </Tooltip>
              <Tooltip title={darkMode ? "Switch to light mode" : "Switch to dark mode"}>
                <IconButton onClick={() => setDarkMode((d) => !d)}>
                  {darkMode ? <LightModeOutlined /> : <DarkModeOutlined />}
                </IconButton>
              </Tooltip>
              <Divider orientation="vertical" flexItem sx={{ mx: 0.5, borderColor: tokens.hairline }} />
              <UserButton />
            </Stack>
          </Toolbar>
        </AppBar>

        <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, mx: "auto" }}>
          {activeNav === "boards" && (
            <Stack spacing={4}>
              <Box>
                <Typography sx={{ color: tokens.slate, fontFamily: FONT_UI, fontSize: 14 }}>{greeting}</Typography>
                <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 2 }}>
                  <Typography sx={{ fontFamily: FONT_UI, fontWeight: 600, fontSize: 28, color: tokens.ink }}>
                    {user?.firstName ?? "there"}
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => setModalOpen(true)}
                    sx={{
                      bgcolor: tokens.brand,
                      textTransform: "none",
                      fontFamily: FONT_UI,
                      fontWeight: 600,
                      borderRadius: "10px",
                      px: 2.5,
                      boxShadow: "none",
                      "&:hover": { bgcolor: tokens.brandHover, boxShadow: "none" },
                    }}
                  >
                    Create board
                  </Button>
                </Stack>
                <Typography sx={{ color: tokens.slate, fontFamily: FONT_UI, fontSize: 14, mt: 0.5 }}>
                  {loadingBoards ? "Loading your boards…" : `${boards.length} board${boards.length === 1 ? "" : "s"}`}
                </Typography>
              </Box>

              <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: "wrap" }}>
                {QUICK_START.map((t) => (
                  <Chip
                    key={t.key}
                    icon={t.icon}
                    label={t.label}
                    onClick={() => setModalOpen(true)}
                    variant="outlined"
                    sx={{
                      fontFamily: FONT_UI,
                      borderColor: tokens.hairline,
                      color: tokens.ink,
                      bgcolor: tokens.surface,
                      py: 2.4,
                      px: 0.5,
                      "& .MuiChip-icon": { color: tokens.brand },
                      "&:hover": { borderColor: tokens.brand, bgcolor: tokens.brandSoft },
                    }}
                  />
                ))}
              </Stack>

              {!loadingBoards && boardsView === "all" && !query && mostRecentBoard && (
                <Card variant="outlined" sx={{ borderColor: tokens.hairline, borderRadius: "14px", overflow: "hidden" }}>
                  <CardActionArea
                    onClick={() => navigate(`/board/${mostRecentBoard.id}`)}
                    sx={{ display: "flex", alignItems: "stretch" }}
                  >
                    <Box
                      sx={{
                        width: 200,
                        flexShrink: 0,
                        backgroundImage: `radial-gradient(${tokens.hairline} 1px, transparent 1px)`,
                        backgroundSize: "14px 14px",
                        backgroundColor: tokens.surface,
                        borderTop: `4px solid ${presenceColorFor(mostRecentBoard.id)}`,
                      }}
                    />
                    <CardContent sx={{ flexGrow: 1 }}>
                      <Typography sx={{ color: tokens.slate, fontFamily: FONT_UI, fontSize: 13 }}>
                        Continue editing
                      </Typography>
                      <Typography sx={{ fontFamily: FONT_UI, fontWeight: 600, fontSize: 19, color: tokens.ink, mt: 0.5 }}>
                        {mostRecentBoard.title}
                      </Typography>
                      <Typography sx={{ fontFamily: FONT_MONO, fontSize: 12, color: tokens.slate, mt: 1 }}>
                        {relativeTimeFor(mostRecentBoard.id)}
                      </Typography>
                    </CardContent>
                  </CardActionArea>
                </Card>
              )}

              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexWrap: "wrap", gap: 1.5 }}>
                <Tabs
                  value={boardsView}
                  onChange={(_, v: "all" | "recent") => setBoardsView(v)}
                  sx={{
                    minHeight: 0,
                    "& .MuiTab-root": {
                      minHeight: 0,
                      textTransform: "none",
                      fontFamily: FONT_UI,
                      fontWeight: 600,
                      fontSize: 14,
                      px: 1.5,
                    },
                    "& .MuiTabs-indicator": { bgcolor: tokens.brand },
                  }}
                >
                  <Tab value="all" label="All boards" />
                  <Tab value="recent" label="Recent" />
                </Tabs>

                <Box sx={{ flexGrow: 1 }} />

                <TextField
                  size="small"
                  placeholder="Search boards"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <Search fontSize="small" sx={{ color: tokens.slate }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                  sx={{ width: 220, "& .MuiOutlinedInput-root": { borderRadius: "10px", fontFamily: FONT_UI, bgcolor: tokens.surface } }}
                />
                <FormControl size="small">
                  <Select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "recent" | "name")}
                    renderValue={(value) => (
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                        <SwapVert fontSize="small" sx={{ color: tokens.slate }} />
                        <Typography sx={{ fontFamily: FONT_UI, fontSize: 13 }}>
                          {value === "recent" ? "Last edited" : "Name (A–Z)"}
                        </Typography>
                      </Stack>
                    )}
                    sx={{
                      borderRadius: "10px",
                      fontFamily: FONT_UI,
                      bgcolor: tokens.surface,
                      minWidth: 160,
                      "& .MuiSelect-select": { display: "flex", alignItems: "center", py: 0.9 },
                    }}
                  >
                    <MenuItem value="recent">Last edited</MenuItem>
                    <MenuItem value="name">Name (A–Z)</MenuItem>
                  </Select>
                </FormControl>

                <ToggleButtonGroup
                  value={view}
                  exclusive
                  onChange={(_, v: "grid" | "list" | null) => v && setView(v)}
                  size="small"
                  sx={{
                    bgcolor: tokens.surface,
                    "& .MuiToggleButton-root": { border: `1px solid ${tokens.hairline}` },
                    "& .Mui-selected": { bgcolor: `${tokens.brandSoft} !important`, color: `${tokens.brand} !important` },
                  }}
                >
                  <ToggleButton value="grid">
                    <ViewModuleOutlined fontSize="small" />
                  </ToggleButton>
                  <ToggleButton value="list">
                    <ViewListOutlined fontSize="small" />
                  </ToggleButton>
                </ToggleButtonGroup>
              </Stack>

              {loadingBoards ? (
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: view === "grid" ? "repeat(auto-fill, minmax(220px, 1fr))" : "1fr",
                    gap: 2,
                  }}
                >
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} variant="rounded" height={view === "grid" ? 150 : 64} sx={{ borderRadius: "12px" }} />
                  ))}
                </Box>
              ) : visibleBoards.length === 0 ? (
                <Stack
                  spacing={1.5}
                  sx={{ py: 8, alignItems: "center", border: `1px dashed ${tokens.hairline}`, borderRadius: "14px" }}
                >
                  <DashboardOutlined sx={{ fontSize: 36, color: tokens.slate }} />
                  <Typography sx={{ fontFamily: FONT_UI, fontWeight: 600, color: tokens.ink }}>
                    {query ? "No boards match your search" : "This is where your boards will live"}
                  </Typography>
                  <Typography sx={{ fontFamily: FONT_UI, color: tokens.slate, fontSize: 14 }}>
                    {query ? "Try a different name." : "Start one to begin sketching with your team."}
                  </Typography>
                  {!query && (
                    <Button
                      variant="contained"
                      startIcon={<Add />}
                      onClick={() => setModalOpen(true)}
                      sx={{
                        bgcolor: tokens.brand,
                        textTransform: "none",
                        fontFamily: FONT_UI,
                        boxShadow: "none",
                        "&:hover": { bgcolor: tokens.brandHover, boxShadow: "none" },
                      }}
                    >
                      Create board
                    </Button>
                  )}
                </Stack>
              ) : view === "grid" ? (
                <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 2 }}>
                  {visibleBoards.map((board) => (
                    <Card
                      key={board.id}
                      variant="outlined"
                      sx={{
                        borderColor: tokens.hairline,
                        borderRadius: "12px",
                        overflow: "hidden",
                        transition: "box-shadow .15s ease",
                        "&:hover": { boxShadow: "0 4px 16px rgba(20,22,30,0.08)" },
                      }}
                    >
                      <CardActionArea onClick={() => navigate(`/board/${board.id}`)}>
                        <Box
                          sx={{
                            height: 90,
                            backgroundImage: `radial-gradient(${tokens.hairline} 1px, transparent 1px)`,
                            backgroundSize: "12px 12px",
                            backgroundColor: tokens.canvas,
                            borderTop: `4px solid ${presenceColorFor(board.id)}`,
                          }}
                        />
                      </CardActionArea>
                      <CardContent sx={{ pb: "12px !important" }}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
                          <Box sx={{ minWidth: 0, cursor: "pointer" }} onClick={() => navigate(`/board/${board.id}`)}>
                            <Typography noWrap sx={{ fontFamily: FONT_UI, fontWeight: 600, fontSize: 14.5, color: tokens.ink }}>
                              {board.title}
                            </Typography>
                            <Typography sx={{ fontFamily: FONT_MONO, fontSize: 11.5, color: tokens.slate, mt: 0.3 }}>
                              {relativeTimeFor(board.id)}
                            </Typography>
                          </Box>
                          <IconButton size="small" onClick={(e) => openCardMenu(e, board)}>
                            <MoreVert fontSize="small" />
                          </IconButton>
                        </Stack>
                      </CardContent>
                    </Card>
                  ))}
                </Box>
              ) : (
                <Stack spacing={1}>
                  {visibleBoards.map((board) => (
                    <Card key={board.id} variant="outlined" sx={{ borderColor: tokens.hairline, borderRadius: "10px" }}>
                      <Stack direction="row" sx={{ pr: 1, alignItems: "center", justifyContent: "space-between" }}>
                        <CardActionArea
                          onClick={() => navigate(`/board/${board.id}`)}
                          sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2, py: 1.2, flexGrow: 1 }}
                        >
                          <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: presenceColorFor(board.id), flexShrink: 0 }} />
                          <Typography sx={{ fontFamily: FONT_UI, fontWeight: 600, fontSize: 14, color: tokens.ink }}>
                            {board.title}
                          </Typography>
                          <Typography sx={{ fontFamily: FONT_MONO, fontSize: 11.5, color: tokens.slate, ml: "auto", mr: 1 }}>
                            {relativeTimeFor(board.id)}
                          </Typography>
                        </CardActionArea>
                        <IconButton size="small" onClick={(e) => openCardMenu(e, board)}>
                          <MoreVert fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Card>
                  ))}
                </Stack>
              )}
            </Stack>
          )}

          {activeNav === "templates" && (
            <Stack spacing={3}>
              <Box>
                <Typography sx={{ fontFamily: FONT_UI, fontWeight: 600, fontSize: 22, color: tokens.ink }}>
                  Start from a template
                </Typography>
                <Typography sx={{ fontFamily: FONT_UI, color: tokens.slate, fontSize: 14, mt: 0.5 }}>
                  A full gallery is on the way — for now, jump in with one of these.
                </Typography>
              </Box>
              <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 2 }}>
                {QUICK_START.map((t) => (
                  <Card key={t.key} variant="outlined" sx={{ borderColor: tokens.hairline, borderRadius: "12px" }}>
                    <CardActionArea onClick={() => setModalOpen(true)} sx={{ p: 2.5 }}>
                      <Box sx={{ color: tokens.brand, mb: 1.5 }}>{t.icon}</Box>
                      <Typography sx={{ fontFamily: FONT_UI, fontWeight: 600, fontSize: 14.5, color: tokens.ink }}>
                        {t.label}
                      </Typography>
                    </CardActionArea>
                  </Card>
                ))}
              </Box>
            </Stack>
          )}

          {(activeNav === "shared" || activeNav === "trash") && (
            <Stack spacing={1.5} sx={{ py: 10, alignItems: "center", border: `1px dashed ${tokens.hairline}`, borderRadius: "14px" }}>
              {activeNav === "shared" ? (
                <PeopleAltOutlined sx={{ fontSize: 36, color: tokens.slate }} />
              ) : (
                <DeleteOutlined sx={{ fontSize: 36, color: tokens.slate }} />
              )}
              <Typography sx={{ fontFamily: FONT_UI, fontWeight: 600, color: tokens.ink }}>
                {activeNav === "shared" ? "Nothing shared with you yet" : "Trash is empty"}
              </Typography>
              <Typography sx={{ fontFamily: FONT_UI, color: tokens.slate, fontSize: 14, textAlign: "center", maxWidth: 320 }}>
                {activeNav === "shared"
                  ? "Boards shared with you will show up here once a teammate invites you."
                  : "Deleted boards stay here for 30 days before they're gone for good."}
              </Typography>
            </Stack>
          )}
        </Box>
      </Box>

      {/* ---------- Card menu ---------- */}
      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={closeCardMenu}>
        <MenuItem onClick={handleRenameOpen}>
          <ListItemIcon>
            <EditOutlined fontSize="small" />
          </ListItemIcon>
          Rename
        </MenuItem>
        <MenuItem onClick={handleDuplicate}>
          <ListItemIcon>
            <FileCopyOutlined fontSize="small" />
          </ListItemIcon>
          Duplicate
        </MenuItem>
        <MenuItem onClick={handleShareOpen}>
          <ListItemIcon>
            <ShareOutlined fontSize="small" />
          </ListItemIcon>
          Share
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleDeleteOpen} sx={{ color: "#D6304B" }}>
          <ListItemIcon>
  <DeleteOutlined fontSize="small" sx={{ color: "#D6304B" }} />
</ListItemIcon>
Delete
        </MenuItem>
      </Menu>

      {/* ---------- Rename dialog ---------- */}
      <Dialog open={Boolean(renameTarget)} onClose={() => setRenameTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontFamily: FONT_UI, fontWeight: 600 }}>Rename board</DialogTitle>
        <DialogContent>
          <TextField autoFocus fullWidth margin="dense" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRenameTarget(null)} sx={{ textTransform: "none", fontFamily: FONT_UI }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleRenameConfirm}
            sx={{ textTransform: "none", fontFamily: FONT_UI, bgcolor: tokens.brand, boxShadow: "none", "&:hover": { bgcolor: tokens.brandHover, boxShadow: "none" } }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---------- Delete dialog ---------- */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontFamily: FONT_UI, fontWeight: 600 }}>Delete "{deleteTarget?.title}"?</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontFamily: FONT_UI, color: tokens.slate, fontSize: 14 }}>
            This can't be undone once it's wired to the backend.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)} sx={{ textTransform: "none", fontFamily: FONT_UI }}>
            Cancel
          </Button>
          <Button variant="contained" color="error" onClick={handleDeleteConfirm} sx={{ textTransform: "none", fontFamily: FONT_UI, boxShadow: "none" }}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---------- Share dialog ---------- */}
      <Dialog open={Boolean(shareTarget)} onClose={() => setShareTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontFamily: FONT_UI, fontWeight: 600 }}>Share "{shareTarget?.title}"</DialogTitle>
        <DialogContent>
         <TextField
          fullWidth
          value={shareLink}
          margin="dense"
          slotProps={{
            input: {
              readOnly: true,
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={handleCopyLink}>
                    <ContentCopyOutlined fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShareTarget(null)} sx={{ textTransform: "none", fontFamily: FONT_UI }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <CreateBoardModal open={modalOpen} onClose={() => setModalOpen(false)} onCreated={handleBoardCreated} />

      <Snackbar open={Boolean(feedback)} autoHideDuration={4000} onClose={() => setFeedback(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert severity={feedback?.severity ?? "info"} onClose={() => setFeedback(null)} variant="filled" sx={{ fontFamily: FONT_UI }}>
          {feedback?.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
