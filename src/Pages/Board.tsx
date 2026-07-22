import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Stage, Layer, Line, Rect, Ellipse, Text } from "react-konva";
import { CircularProgress, Box, Alert, Typography, ToggleButton, ToggleButtonGroup } from "@mui/material";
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

type Tool = "pen" | "rectangle" | "ellipse" | "text" | "select";

export default function Board() {
  const { boardId = "" } = useParams();
  const { userId } = useAuth();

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
  setLoading(true);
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

function commitTextInput() {
  setTextInput((current) => {
    if (!current || !current.value.trim()) return null;

    const textElement: BoardElement = {
      id: crypto.randomUUID(),
      type: "Text",
      x: current.x,
      y: current.y,
      text: current.value,
      strokeColor: "#000000",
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

const handleStageClick = (e: any) => {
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

  const handleMouseDown = (e: any) => {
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
        strokeColor: "#000000",
        strokeWidth: 3,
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
        strokeColor: "#000000",
        strokeWidth: 2,
        fillColor: "transparent",
        zIndex: Object.keys(elements).length,
        createdBy: userId ?? "unknown",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }
  };

  const handleMouseMove = (e: any) => {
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
    onDragEnd: (e: any) => {
      const updated = { ...el, x: e.target.x(), y: e.target.y(), updatedAt: new Date().toISOString() };
      setElements((prev) => ({ ...prev, [updated.id]: updated }));
      sendUpdateElement(updated);
    },
    stroke: isSelected ? "#1976d2" : el.strokeColor,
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
          fill={isSelected ? "#1976d2" : el.strokeColor}
          fontSize={16}
        />
      );
    default:
      return null;
  }
}

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity="error">{error}</Alert>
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

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" }}>
      <Box
        sx={{
          height: 56,
          px: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
          zIndex: 10,
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          {board?.title ?? "Untitled Board"}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {boardId}
        </Typography>
        <ToggleButtonGroup
          value={activeTool}
          exclusive
          onChange={(_, val) => val && setActiveTool(val)}
          size="small"
        >
          <ToggleButton value="select"><NearMeIcon fontSize="small" /></ToggleButton>
          <ToggleButton value="pen"><CreateIcon fontSize="small" /></ToggleButton>
          <ToggleButton value="rectangle"><CropSquareIcon fontSize="small" /></ToggleButton>
          <ToggleButton value="ellipse"><RadioButtonUncheckedIcon fontSize="small" /></ToggleButton>
          <ToggleButton value="text"><TitleIcon fontSize="small" /></ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Box sx={{ position: "relative", flex: 1 }}>
        <Stage
          width={stageSize.width}
          height={stageSize.height}
          style={{ background: "#f8f9fa", cursor: cursorForTool[activeTool] }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          onClick={handleStageClick}
        >
          <Layer>{Object.values(elements).map(renderElement)}</Layer>
        </Stage>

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
              border: "1px solid #1976d2",
              outline: "none",
              padding: "2px 4px",
              background: "white",
              zIndex: 20,
              color: "black"
            }}
          />
        )}
      </Box>
    </Box>
  );
}