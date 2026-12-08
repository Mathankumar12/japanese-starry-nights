export interface InteractiveMeta {
  id: string;
  title: string;
  activity: string;
  condition: string;
  tag: string;
}

export interface HoverInfo {
  meta: InteractiveMeta;
  x: number;
  y: number;
}
