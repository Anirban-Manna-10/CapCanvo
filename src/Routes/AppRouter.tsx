import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Suspense, lazy } from "react";
import { useAuth } from "@clerk/clerk-react";
import { BoardProvider } from "../contexts/BoardContext";

// --- Lazy-loaded pages ---
const Landing = lazy(() => import("../Pages/Landing"));
const Dashboard = lazy(() => import("../Pages/Dashboard"));
const Board = lazy(() => import("../Pages/Board"));

// --- Simple fallback shown while a chunk is downloading ---
function PageLoader() {
  return (
    <div className="flex h-screen w-screen items-center justify-center">
      <span className="text-sm text-muted-foreground">Loading...</span>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded) return <PageLoader />;
  if (!isSignedIn) return <Navigate to="/" replace />;

  return <>{children}</>;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Landing />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/board/:boardId"
            element={
              <ProtectedRoute>
                <BoardProvider>
                  <Board />
                </BoardProvider>
              </ProtectedRoute>
            }
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}