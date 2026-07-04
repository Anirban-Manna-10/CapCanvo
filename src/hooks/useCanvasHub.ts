import { useEffect, useRef, useCallback } from "react";
import * as signalR from "@microsoft/signalr";
import { getClerkToken } from "../lib/apiClient";

interface Stroke {
  id: string;
  points: number[];
  stroke: string;
  strokeWidth: number;
}

interface UseCanvasHubOptions {
  boardId: string;
  onStrokeReceived: (stroke: Stroke) => void;
}

export function useCanvasHub({ boardId, onStrokeReceived }: UseCanvasHubOptions) {
  const connectionRef = useRef<signalR.HubConnection | null>(null);

  useEffect(() => {
    if (!boardId) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl("http://localhost:5138/hubs/canvas", {
        accessTokenFactory: () => {
          return getClerkToken();
        },
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    // when another user sends a stroke, this fires
    connection.on("ReceiveStroke", (stroke: Stroke) => {
      onStrokeReceived(stroke);
    });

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

  const sendStroke = useCallback((stroke: Stroke) => {
    if (connectionRef.current?.state === signalR.HubConnectionState.Connected) {
      connectionRef.current.invoke("SendStroke", boardId, stroke);
    }
  }, [boardId]);

  return { sendStroke };
}