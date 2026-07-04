import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Stage, Layer, Line } from "react-konva";
import { CircularProgress, Box, Alert, Typography } from "@mui/material";
import { BoardService } from "../Services/BoardService";
import type { Board as BoardType } from "../types/board.types";
import { useCanvasHub } from "../hooks/useCanvasHub";

// ----- types -----
interface Stroke {
  id: string;
  points: number[];   // flat: [x1, y1, x2, y2, ...]
  stroke: string;     // color
  strokeWidth: number;
}

export default function Board() {
  const { boardId = "" } = useParams();

  // board metadata
  const [board, setBoard] = useState<BoardType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // canvas state
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const currentStroke = useRef<Stroke | null>(null);
  const isDrawing = useRef(false);

  // stage size
  const [stageSize, setStageSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight - 56,
  });
  // receive a stroke from another user — just add it to local state
const handleStrokeReceived = useCallback((stroke: Stroke) => {
  setStrokes((prev) => [...prev, stroke]);
}, []);

const { sendStroke } = useCanvasHub({
  boardId,
  onStrokeReceived: handleStrokeReceived,
});

  // resize handler
  useEffect(() => {
  const handleResize = () =>
    setStageSize({ width: window.innerWidth, height: window.innerHeight - 56 });

  const handleBlur = () => {
    isDrawing.current = false;
    currentStroke.current = null;
  };

  window.addEventListener("resize", handleResize);
  window.addEventListener("blur", handleBlur);

  return () => {
    window.removeEventListener("resize", handleResize);
    window.removeEventListener("blur", handleBlur);
  };
}, []);

  // load board
  useEffect(() => {
    if (!boardId) return;
    setLoading(true);
    BoardService.getBoard(boardId)
      .then((res) => setBoard(res.data))
      .catch(() => setError("Couldn't load this board."))
      .finally(() => setLoading(false));
  }, [boardId]);

  // ---- drawing handlers ----
  const handleMouseDown = (e: any) => {
  isDrawing.current = true;
  const pos = e.target.getStage()?.getPointerPosition();
  if (!pos) return;

  // just initialize — don't push to state yet
  currentStroke.current = {
    id: crypto.randomUUID(),
    points: [pos.x, pos.y],
    stroke: "#000000",
    strokeWidth: 3,
  };
};

const handleMouseMove = (e: any) => {
  if (!isDrawing.current || !currentStroke.current) return;

  const pos = e.target.getStage()?.getPointerPosition();
  if (!pos) return;

  // update the ref
  currentStroke.current = {
    ...currentStroke.current,
    points: [...currentStroke.current.points, pos.x, pos.y],
  };

  const snapshot = currentStroke.current;

  setStrokes((prev) => {
    const exists = prev.find(s => s.id === snapshot.id);
    if (exists) {
      return prev.map(s => s.id === snapshot.id ? snapshot : s);
    }
    return [...prev, snapshot];
  });
};

// const handleMouseUp = () => {
//   isDrawing.current = false;
//   currentStroke.current = null;
// };

const handleMouseUp = () => {
  if (!isDrawing.current || !currentStroke.current) return;
  isDrawing.current = false;

  // broadcast the completed stroke to all other users on this board
  sendStroke(currentStroke.current);

  currentStroke.current = null;
};

const handleMouseLeave = () => {
  if (isDrawing.current) {
    isDrawing.current = false;
    currentStroke.current = null;
  }
};
  // ---- render ----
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

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" }}>
      {/* Toolbar */}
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
      </Box>

      {/* Canvas */}
      <Stage
        width={stageSize.width}
        height={stageSize.height}
        style={{ background: "#f8f9fa", cursor: "crosshair" }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      >
        <Layer>
          {strokes.map((stroke) => (
            <Line
              key={stroke.id}
              points={stroke.points}
              stroke={stroke.stroke}
              strokeWidth={stroke.strokeWidth}
              tension={0.4}
              lineCap="round"
              lineJoin="round"
              globalCompositeOperation="source-over"
            />
          ))}
        </Layer>
      </Stage>
    </Box>
  );
}