export type ElementType =
  | "Path"
  | "Rectangle"
  | "Ellipse"
  | "Line"
  | "Text"
  | "StickyNote"
  | "Image";

export interface Point {
  x: number;
  y: number;
}

export interface BoardElement {
  id: string;
  type: ElementType;

  // Geometry
  x: number;
  y: number;
  width?: number;
  height?: number;
  points?: Point[];

  // Style
  strokeColor: string;
  fillColor?: string;
  strokeWidth: number;

  // Content
  text?: string;
  imageUrl?: string;

  // Ordering & metadata
  zIndex: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}