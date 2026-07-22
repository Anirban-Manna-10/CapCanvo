import { useEffect, useRef, useCallback } from "react";
import * as signalR from "@microsoft/signalr";
import { getClerkToken } from "../lib/apiClient";
import type { BoardElement } from "../types/canvas.types";

interface UseCanvasHubOptions {
  boardId: string;
  onElementAdded: (el: BoardElement) => void;
  onElementUpdated: (el: BoardElement) => void;
  onElementDeleted: (id: string) => void;
  onActiveUsers?: (users: string[]) => void;
  onCursorMoved?: (connectionId: string, x: number, y: number) => void;
}

export function useCanvasHub({
  boardId,
  onElementAdded,
  onElementUpdated,
  onElementDeleted,
  onActiveUsers,
  onCursorMoved,
}: UseCanvasHubOptions) {
  const connectionRef = useRef<signalR.HubConnection | null>(null);

  useEffect(() => {
    if (!boardId) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl("http://localhost:5138/hubs/canvas", {
        accessTokenFactory: () => getClerkToken(),
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    // --- Match actual Hub broadcast event names exactly ---
    connection.on("ElementAdded", onElementAdded);
    connection.on("ElementUpdated", onElementUpdated);
    connection.on("ElementDeleted", onElementDeleted);

    if (onActiveUsers) connection.on("ActiveUsers", onActiveUsers);
    if (onCursorMoved) connection.on("CursorMoved", onCursorMoved);

    connection
      .start()
      .then(() => {
        console.log("SignalR connected");
        return connection.invoke("JoinBoard", boardId);
      })
      .catch((err) => console.error("SignalR connection error:", err));

    connectionRef.current = connection;

    return () => {
      connection.invoke("LeaveBoard", boardId).finally(() => {
        connection.stop();
      });
    };
  }, [boardId]);

  // --- Match actual Hub method names exactly ---
  const sendAddElement = useCallback(
    (element: BoardElement) => {
      connectionRef.current?.invoke("AddElement", boardId, element);
    },
    [boardId]
  );

  const sendUpdateElement = useCallback(
    (element: BoardElement) => {
      connectionRef.current?.invoke("UpdateElement", boardId, element);
    },
    [boardId]
  );

  const sendDeleteElement = useCallback(
    (elementId: string) => {
      connectionRef.current?.invoke("DeleteElement", boardId, elementId);
    },
    [boardId]
  );

  const sendCursorMove = useCallback(
    (x: number, y: number) => {
      connectionRef.current?.invoke("MoveCursor", boardId, x, y);
    },
    [boardId]
  );

  return { sendAddElement, sendUpdateElement, sendDeleteElement, sendCursorMove };
}