import { useCallback, useEffect, useRef, useState, type JSX, type MouseEvent as ReactMouseEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Stage, Layer, Line, Rect, Ellipse, Text } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import {
  CircularProgress,
  Box,
  Alert,
  Typography,
  IconButton,
  Tooltip,
  Paper,
  Stack,
  Divider,
  Popover,
  TextField,
  Button,
} from "@mui/material";
import { BoardService } from "../Services/BoardService";
import type { Board as BoardType } from "../types/board.types";
import { useCanvasHub } from "../hooks/useCanvasHub";
import type { BoardElement, Point } from "../types/canvas.types";
import { useAuth } from "@clerk/clerk-react";
import CreateIcon from "@mui/icons-material/Create";
import TitleIcon from "@mui/icons-material/Title";
import NearMeIcon from "@mui/icons-material/NearMe";
import CropSquareIcon from "@mui/icons-material/CropSquare";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ShareIcon from "@mui/icons-material/Share";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";

type Tool = "pen" | "rectangle" | "ellipse" | "text" | "select";
type KonvaMouseEvent = KonvaEventObject<MouseEvent>;
type KonvaDragEvent = KonvaEventObject<DragEvent>;

// ---- Same token system as Dashboard — extract to a shared file once both screens are settled ----
const tokens = {
  canvas: "#F5F6F8",
  surface: "#FFFFFF",
  ink: "#15171C",
  slate: "#5B616E",
  hairline: "#E4E6EB",
  brand: "#4B4FE0",
  brandHover: "#3D40C9",
  brandSoft: "#EEEEFC",
};
const FONT_UI = "'IBM Plex Sans','Inter',system-ui,sans-serif";
const FONT_MONO = "'IBM Plex Mono','SFMono-Regular',monospace";

const STROKE_COLORS = ["#15171C", "#D6304B", "#4B4FE0", "#1CA890", "#E0982E"];
const STROKE_WIDTHS = [2, 4, 6];

const TOOLS: { key: Tool; label: string; icon: JSX.Element; shortcut: string }[] = [
  { key: "select", label: "Select", icon: <NearMeIcon fontSize="small" />, shortcut: "V" },
  { key: "pen", label: "Pen", icon: <CreateIcon fontSize="small" />, shortcut: "P" },
  { key: "rectangle", label: "Rectangle", icon: <CropSquareIcon fontSize="small" />, shortcut: "R" },
  { key: "ellipse", label: "Ellipse", icon: <RadioButtonUncheckedIcon fontSize="small" />, shortcut: "O" },
  { key: "text", label: "Text", icon: <TitleIcon fontSize="small" />, shortcut: "T" },
];

export default function Board() {
  const { boardId = "" } = useParams();
  const { userId } = useAuth();
  const navigate = useNavigate();

  const [board, setBoard] = useState<BoardType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [elements, setElements] = useState<Record<string, BoardElement>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const currentStroke = useRef<BoardElement | null>(null);
  const isDrawing = useRef(false);
  const startPos = useRef<Point | null>(null);

  const [stageSize, setStageSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight - 56,
  });

  const [activeTool, setActiveTool] = useState<Tool>("pen");
  const [strokeColor, setStrokeColor] = useState(tokens.ink);
  const [strokeWidthValue, setStrokeWidthValue] = useState(3);

  const [shareAnchor, setShareAnchor] = useState<null | HTMLElement>(null);

  const [textInput, setTextInput] = useState<{ x: number; y: number; value: string } | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);

  // --- Hub event handlers ---
  const handleElementAdded = useCallback((el: BoardElement) => {
    setElements((prev) => ({ ...prev, [el.id]: el }));
  }, []);

  const handleElementUpdated = useCallback((el: BoardElement) => {
    setElements((prev) => ({ ...prev, [el.id]: el }));
  }, []);

  const handleElementDeleted = useCallback((id: string) => {
    setElements((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const { sendAddElement, sendUpdateElement, sendDeleteElement } = useCanvasHub({
    boardId,
    onElementAdded: handleElementAdded,
    onElementUpdated: handleElementUpdated,
    onElementDeleted: handleElementDeleted,
  });

  // resize + blur-safety handler
  useEffect(() => {
    const handleResize = () =>
      setStageSize({ width: window.innerWidth, height: window.innerHeight - 56 });

    const handleWindowBlur = () => {
      isDrawing.current = false;
      currentStroke.current = null;
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, []);

  // load board
  useEffect(() => {
    if (!boardId) return;
    BoardService.getBoard(boardId)
      .then((res) => {
        console.log(res.data);
        setBoard(res.data);

        // Populate canvas with existing elements
        const initialElements: Record<string, BoardElement> = {};
        for (const el of res.data.elements ?? []) {
          initialElements[el.id] = el;
        }
        setElements(initialElements);
      })
      .catch(() => setError("Couldn't load this board."))
      .finally(() => setLoading(false));
  }, [boardId]);

  // --- Text tool: fix focus-stealing race with Konva ---
  useEffect(() => {
    if (!textInput) return;

    const focusTimer = setTimeout(() => {
      textInputRef.current?.focus();
    }, 0);

    function handleOutsideClick(e: MouseEvent) {
      if (textInputRef.current && !textInputRef.current.contains(e.target as Node)) {
        commitTextInput();
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("mousedown", handleOutsideClick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textInput]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.key === "Delete" || e.key === "Backspace") && selectedId && activeTool === "select") {
        // avoid deleting while typing in the text input
        if (document.activeElement?.tagName === "INPUT") return;

        setElements((prev) => {
          const next = { ...prev };
          delete next[selectedId];
          return next;
        });
        sendDeleteElement(selectedId);
        setSelectedId(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedId, activeTool, sendDeleteElement]);

  // --- Tool shortcuts (V/P/R/O/T) — isolated from the delete-key effect above on purpose ---
  useEffect(() => {
    function handleShortcut(e: KeyboardEvent) {
      if (document.activeElement?.tagName === "INPUT") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key.toLowerCase()) {
        case "v":
          setActiveTool("select");
          break;
        case "p":
          setActiveTool("pen");
          break;
        case "r":
          setActiveTool("rectangle");
          break;
        case "o":
          setActiveTool("ellipse");
          break;
        case "t":
          setActiveTool("text");
          break;
        default:
          break;
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  function commitTextInput() {
    setTextInput((current) => {
      if (!current || !current.value.trim()) return null;

      const textElement: BoardElement = {
        id: crypto.randomUUID(),
        type: "Text",
        x: current.x,
        y: current.y,
        text: current.value,
        strokeColor: strokeColor,
        strokeWidth: 1,
        zIndex: Object.keys(elements).length,
        createdBy: userId ?? "unknown",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setElements((prev) => ({ ...prev, [textElement.id]: textElement }));
      sendAddElement(textElement);
      return null;
    });
  }

  const handleStageClick = (e: KonvaMouseEvent) => {
    if (activeTool === "text") {
      const pos = e.target.getStage()?.getPointerPosition();
      if (!pos) return;
      setTextInput({ x: pos.x, y: pos.y, value: "" });
      return;
    }

    if (activeTool === "select") {
      if (e.target === e.target.getStage()) {
        setSelectedId(null);
      }
    }
  };

  const handleMouseDown = (e: KonvaMouseEvent) => {
    if (activeTool === "text" || activeTool === "select") return; // don't start a drag-shape for these tools

    const pos = e.target.getStage()?.getPointerPosition();
    if (!pos) return;
    isDrawing.current = true;
    startPos.current = pos;

    if (activeTool === "pen") {
      currentStroke.current = {
        id: crypto.randomUUID(),
        type: "Path",
        x: 0,
        y: 0,
        points: [{ x: pos.x, y: pos.y }],
        strokeColor: strokeColor,
        strokeWidth: strokeWidthValue,
        zIndex: Object.keys(elements).length,
        createdBy: userId ?? "unknown",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } else if (activeTool === "rectangle" || activeTool === "ellipse") {
      currentStroke.current = {
        id: crypto.randomUUID(),
        type: activeTool === "rectangle" ? "Rectangle" : "Ellipse",
        x: pos.x,
        y: pos.y,
        width: 0,
        height: 0,
        strokeColor: strokeColor,
        strokeWidth: strokeWidthValue,
        fillColor: "transparent",
        zIndex: Object.keys(elements).length,
        createdBy: userId ?? "unknown",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }
  };

  const handleMouseMove = (e: KonvaMouseEvent) => {
    if (!isDrawing.current || !currentStroke.current || !startPos.current) return;
    const pos = e.target.getStage()?.getPointerPosition();
    if (!pos) return;

    if (activeTool === "pen") {
      currentStroke.current = {
        ...currentStroke.current,
        points: [...(currentStroke.current.points ?? []), { x: pos.x, y: pos.y }],
      };
    } else if (activeTool === "rectangle" || activeTool === "ellipse") {
      currentStroke.current = {
        ...currentStroke.current,
        x: Math.min(startPos.current.x, pos.x),
        y: Math.min(startPos.current.y, pos.y),
        width: Math.abs(pos.x - startPos.current.x),
        height: Math.abs(pos.y - startPos.current.y),
      };
    }

    const snapshot = currentStroke.current;
    setElements((prev) => ({ ...prev, [snapshot.id]: snapshot }));
  };

  const handleMouseUp = () => {
    if (!isDrawing.current || !currentStroke.current) {
      isDrawing.current = false;
      return;
    }
    isDrawing.current = false;

    const finished = currentStroke.current;
    currentStroke.current = null;
    startPos.current = null;

    const tooSmall =
      finished.type === "Path"
        ? (finished.points?.length ?? 0) < 2
        : (finished.width ?? 0) < 3 || (finished.height ?? 0) < 3;

    if (tooSmall) {
      setElements((prev) => {
        const next = { ...prev };
        delete next[finished.id];
        return next;
      });
      return;
    }

    sendAddElement(finished);
  };

  const handleMouseLeave = () => {
    if (isDrawing.current) {
      isDrawing.current = false;
      currentStroke.current = null;
    }
  };

  function pointsToFlatArray(points: Point[]) {
    return points.flatMap((p) => [p.x, p.y]);
  }

  function renderElement(el: BoardElement) {
    const isSelected = el.id === selectedId;
    const commonProps = {
      key: el.id,
      draggable: activeTool === "select",
      onClick: () => {
        if (activeTool === "select") setSelectedId(el.id);
      },
      onDragEnd: (e: KonvaDragEvent) => {
        const updated = { ...el, x: e.target.x(), y: e.target.y(), updatedAt: new Date().toISOString() };
        setElements((prev) => ({ ...prev, [updated.id]: updated }));
        sendUpdateElement(updated);
      },
      stroke: isSelected ? tokens.brand : el.strokeColor,
      strokeWidth: isSelected ? el.strokeWidth + 1 : el.strokeWidth,
    };

    switch (el.type) {
      case "Path":
        return (
          <Line
            {...commonProps}
            points={pointsToFlatArray(el.points ?? [])}
            tension={0.4}
            lineCap="round"
            lineJoin="round"
            globalCompositeOperation="source-over"
          />
        );
      case "Rectangle":
        return (
          <Rect
            {...commonProps}
            x={el.x}
            y={el.y}
            width={el.width ?? 0}
            height={el.height ?? 0}
            fill={el.fillColor}
          />
        );
      case "Ellipse":
        return (
          <Ellipse
            {...commonProps}
            x={el.x}
            y={el.y}
            radiusX={(el.width ?? 0) / 2}
            radiusY={(el.height ?? 0) / 2}
            fill={el.fillColor}
          />
        );
      case "Text":
        return (
          <Text
            {...commonProps}
            x={el.x}
            y={el.y}
            text={el.text ?? ""}
            fill={isSelected ? tokens.brand : el.strokeColor}
            fontSize={16}
          />
        );
      default:
        return null;
    }
  }

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 1.5,
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          bgcolor: tokens.canvas,
        }}
      >
        <CircularProgress sx={{ color: tokens.brand }} />
        <Typography sx={{ fontFamily: FONT_UI, color: tokens.slate, fontSize: 14 }}>Loading board…</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", bgcolor: tokens.canvas, p: 2 }}>
        <Alert severity="error" variant="filled" sx={{ fontFamily: FONT_UI, maxWidth: 360 }}>
          {error}
        </Alert>
      </Box>
    );
  }

  const cursorForTool: Record<Tool, string> = {
    select: "default",
    pen: "crosshair",
    rectangle: "crosshair",
    ellipse: "crosshair",
    text: "text",
  };

  const shareLink = `${window.location.origin}/join/${boardId}`;
  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareLink);
    } catch {
      // clipboard permission denied — non-critical, link is still visible/selectable
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden", fontFamily: FONT_UI }}>
      <Box
        sx={{
          height: 56,
          px: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: `1px solid ${tokens.hairline}`,
          bgcolor: tokens.surface,
          zIndex: 10,
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ minWidth: 0, alignItems: "center" }}>
          <Tooltip title="Back to dashboard">
            {/* adjust the path below if your dashboard route differs */}
            <IconButton size="small" onClick={() => navigate("/dashboard")}>
              <ArrowBackIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Divider orientation="vertical" flexItem sx={{ borderColor: tokens.hairline }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap sx={{ fontFamily: FONT_UI, fontWeight: 600, fontSize: 15, color: tokens.ink }}>
              {board?.title ?? "Untitled board"}
            </Typography>
            <Typography sx={{ fontFamily: FONT_MONO, fontSize: 11, color: tokens.slate }}>{boardId}</Typography>
          </Box>
        </Stack>

        <Tooltip title="Share this board">
          <IconButton onClick={(e: ReactMouseEvent<HTMLElement>) => setShareAnchor(e.currentTarget)}>
            <ShareIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ position: "relative", flex: 1 }}>
        <Stage
          width={stageSize.width}
          height={stageSize.height}
          style={{
            backgroundColor: tokens.canvas,
            backgroundImage: `radial-gradient(${tokens.hairline} 1px, transparent 1px)`,
            backgroundSize: "24px 24px",
            cursor: cursorForTool[activeTool],
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          onClick={handleStageClick}
        >
          <Layer>{Object.values(elements).map(renderElement)}</Layer>
        </Stage>

        {/* Floating tool dock */}
        <Paper
          elevation={0}
          sx={{
            position: "absolute",
            top: "50%",
            left: 16,
            transform: "translateY(-50%)",
            display: "flex",
            flexDirection: "column",
            gap: 0.5,
            p: 0.75,
            borderRadius: "14px",
            border: `1px solid ${tokens.hairline}`,
            bgcolor: tokens.surface,
            zIndex: 5,
          }}
        >
          {TOOLS.map((t) => (
            <Tooltip key={t.key} title={`${t.label} (${t.shortcut})`} placement="right">
              <IconButton
                onClick={() => setActiveTool(t.key)}
                sx={{
                  borderRadius: "10px",
                  color: activeTool === t.key ? "#fff" : tokens.ink,
                  bgcolor: activeTool === t.key ? tokens.brand : "transparent",
                  "&:hover": { bgcolor: activeTool === t.key ? tokens.brandHover : tokens.brandSoft },
                }}
              >
                {t.icon}
              </IconButton>
            </Tooltip>
          ))}
        </Paper>

        {/* Contextual style panel — only relevant while drawing */}
        {activeTool !== "select" && (
          <Paper
            elevation={0}
            sx={{
              position: "absolute",
              top: 16,
              right: 16,
              p: 1.5,
              borderRadius: "14px",
              border: `1px solid ${tokens.hairline}`,
              bgcolor: tokens.surface,
              zIndex: 5,
              minWidth: 180,
            }}
          >
            <Typography sx={{ fontFamily: FONT_UI, fontSize: 12, fontWeight: 600, color: tokens.slate, mb: 1 }}>
              Color
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mb: activeTool === "text" ? 0 : 2 }}>
              {STROKE_COLORS.map((c) => (
                <Box
                  key={c}
                  onClick={() => setStrokeColor(c)}
                  sx={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    bgcolor: c,
                    cursor: "pointer",
                    border: strokeColor === c ? `2px solid ${tokens.brand}` : "2px solid transparent",
                    outline: `1px solid ${tokens.hairline}`,
                    outlineOffset: "1px",
                  }}
                />
              ))}
            </Stack>

            {activeTool !== "text" && (
              <>
                <Typography sx={{ fontFamily: FONT_UI, fontSize: 12, fontWeight: 600, color: tokens.slate, mb: 1 }}>
                  Stroke
                </Typography>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  {STROKE_WIDTHS.map((w) => (
                    <Box
                      key={w}
                      onClick={() => setStrokeWidthValue(w)}
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: "8px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        bgcolor: strokeWidthValue === w ? tokens.brandSoft : "transparent",
                        border: `1px solid ${strokeWidthValue === w ? tokens.brand : tokens.hairline}`,
                      }}
                    >
                      <Box sx={{ width: w + 4, height: w + 4, borderRadius: "50%", bgcolor: tokens.ink }} />
                    </Box>
                  ))}
                </Stack>
              </>
            )}
          </Paper>
        )}

        {textInput && (
          <input
            ref={textInputRef}
            value={textInput.value}
            onChange={(e) => setTextInput({ ...textInput, value: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitTextInput();
              if (e.key === "Escape") setTextInput(null);
            }}
            style={{
              position: "absolute",
              left: textInput.x,
              top: textInput.y,
              fontSize: 16,
              border: `1px solid ${tokens.brand}`,
              outline: "none",
              padding: "2px 4px",
              background: "white",
              zIndex: 20,
              color: "black",
            }}
          />
        )}
      </Box>

      <Popover
        open={Boolean(shareAnchor)}
        anchorEl={shareAnchor}
        onClose={() => setShareAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Box sx={{ p: 2, width: 280 }}>
          <Typography sx={{ fontFamily: FONT_UI, fontWeight: 600, fontSize: 14, mb: 1 }}>Share this board</Typography>
          <TextField fullWidth size="small" value={shareLink} slotProps={{ input: { readOnly: true } }} />
          <Button
            fullWidth
            variant="contained"
            startIcon={<ContentCopyIcon fontSize="small" />}
            onClick={handleCopyShareLink}
            sx={{
              mt: 1.5,
              textTransform: "none",
              fontFamily: FONT_UI,
              bgcolor: tokens.brand,
              boxShadow: "none",
              "&:hover": { bgcolor: tokens.brandHover, boxShadow: "none" },
            }}
          >
            Copy link
          </Button>
        </Box>
      </Popover>
    </Box>
  );
}
