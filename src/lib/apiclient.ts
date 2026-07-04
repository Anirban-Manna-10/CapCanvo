import axios from "axios";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_LOCAL_URL,
});

let getTokenFn: (() => Promise<string | null>) | null = null;

export function registerTokenGetter(fn: () => Promise<string | null>) {
  getTokenFn = fn;
}

export async function getClerkToken(): Promise<string> {
  const token = await getTokenFn?.();
  return token ?? "";
}

apiClient.interceptors.request.use(async (config) => {
  if (getTokenFn) {
    const token = await getTokenFn();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});