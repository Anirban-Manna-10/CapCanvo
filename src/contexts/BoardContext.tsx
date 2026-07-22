import { createContext, useContext, useReducer } from "react";
import type { ReactNode } from "react";
import type { BoardElement } from "../types/canvas.types";

// ---- 1. Shape of the state ----
interface BoardState {
  elements: Record<string, BoardElement>;
  activeUsers: string[];
  cursors: Record<string, { x: number; y: number }>;
}

const initialState: BoardState = {
  elements: {},
  activeUsers: [],
  cursors: {},
};

// ---- 2. Actions that can happen to the state ----
type BoardAction =
  | { type: "ADD_ELEMENT"; payload: BoardElement }
  | { type: "UPDATE_ELEMENT"; payload: BoardElement }
  | { type: "REMOVE_ELEMENT"; payload: string }
  | { type: "SET_ELEMENTS"; payload: BoardElement[] }
  | { type: "SET_ACTIVE_USERS"; payload: string[] }
  | { type: "SET_CURSOR"; payload: { connectionId: string; x: number; y: number } }
  | { type: "REMOVE_CURSOR"; payload: string };

// ---- 3. Reducer: given current state + an action, returns new state ----
function boardReducer(state: BoardState, action: BoardAction): BoardState {
  switch (action.type) {
    case "ADD_ELEMENT":
    case "UPDATE_ELEMENT":
      return {
        ...state,
        elements: { ...state.elements, [action.payload.id]: action.payload },
      };

    case "REMOVE_ELEMENT": {
      const next = { ...state.elements };
      delete next[action.payload];
      return { ...state, elements: next };
    }

    case "SET_ELEMENTS":
      return {
        ...state,
        elements: Object.fromEntries(action.payload.map((e) => [e.id, e])),
      };

    case "SET_ACTIVE_USERS":
      return { ...state, activeUsers: action.payload };

    case "SET_CURSOR":
      return {
        ...state,
        cursors: {
          ...state.cursors,
          [action.payload.connectionId]: { x: action.payload.x, y: action.payload.y },
        },
      };

    case "REMOVE_CURSOR": {
      const next = { ...state.cursors };
      delete next[action.payload];
      return { ...state, cursors: next };
    }

    default:
      return state;
  }
}

// ---- 4. The Context itself ----
interface BoardContextValue {
  state: BoardState;
  dispatch: React.Dispatch<BoardAction>;
}

const BoardContext = createContext<BoardContextValue | undefined>(undefined);

// ---- 5. Provider component — wraps your app/board page ----
export function BoardProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(boardReducer, initialState);

  return (
    <BoardContext.Provider value={{ state, dispatch }}>
      {children}
    </BoardContext.Provider>
  );
}

// ---- 6. Hook to consume it easily in any component ----
export function useBoardContext() {
  const context = useContext(BoardContext);
  if (!context) {
    throw new Error("useBoardContext must be used within a BoardProvider");
  }
  return context;
}