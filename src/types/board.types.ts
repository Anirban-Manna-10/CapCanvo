import type { BoardElement } from "./canvas.types";

export interface Board {
  id: string;
  title: string;
  ownerId: string;
  ownerName: string;
  shareToken: string;
  createdAt: string;
  updatedAt: string;
  elements: BoardElement[];
}

export interface CreateBoardRequest {
  title: string;
}