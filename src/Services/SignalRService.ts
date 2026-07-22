import * as signalR from "@microsoft/signalr";

const API_BASE_URL = import.meta.env.VITE_API_LOCAL_URL;
if (!API_BASE_URL) {
  throw new Error("VITE_API_LOCAL_URL is not defined in .env file");
}

let connection: signalR.HubConnection | null = null;

export async function createCanvasConnection(getToken: () => Promise<string | null>) {
  if (connection && connection.state === signalR.HubConnectionState.Connected) {
    return connection;
  }

  connection = new signalR.HubConnectionBuilder()
    .withUrl(`${API_BASE_URL}/hubs/canvas`, {
      accessTokenFactory: async () => (await getToken()) ?? "",
    })
    .withAutomaticReconnect()
    .build();

  await connection.start();
  return connection;
}

export function getCanvasConnection() {
  return connection;
}

export async function stopCanvasConnection() {
  if (connection) {
    await connection.stop();
    connection = null;
  }
}