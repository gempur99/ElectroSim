import type { ComponentDef, ComponentInstance, Point2D, PortDef } from './types';

export const GRID_SIZE = 20;

export function snapToGrid(value: number, enabled = true): number {
  if (!enabled) return value;
  return Math.round(value / GRID_SIZE) * GRID_SIZE;
}

export function transformPortLocal(
  port: PortDef,
  def: ComponentDef,
  rotation: 0 | 90 | 180 | 270,
  mirrored: boolean,
): Point2D {
  const cx = def.width / 2;
  const cy = def.height / 2;

  let dx = port.x - cx;
  const dy = port.y - cy;

  if (mirrored) {
    dx = -dx;
  }

  let rx = dx;
  let ry = dy;

  switch (rotation) {
    case 90:
      rx = -dy;
      ry = dx;
      break;
    case 180:
      rx = -dx;
      ry = -dy;
      break;
    case 270:
      rx = dy;
      ry = -dx;
      break;
    case 0:
    default:
      break;
  }

  return {
    x: cx + rx,
    y: cy + ry,
  };
}

export function getPortWorldPosition(
  instance: ComponentInstance,
  def: ComponentDef,
  portId: string,
): Point2D | null {
  const port = def.ports.find((p) => p.id === portId);
  if (!port) return null;
  const local = transformPortLocal(port, def, instance.rotation, instance.mirrored);
  return {
    x: instance.x + local.x,
    y: instance.y + local.y,
  };
}

export function makePortKey(componentId: string, portId: string): string {
  return `${componentId}:${portId}`;
}

export function parsePortKey(key: string): { componentId: string; portId: string } {
  const idx = key.indexOf(':');
  return {
    componentId: key.slice(0, idx),
    portId: key.slice(idx + 1),
  };
}

export function buildOrthogonalPath(
  start: Point2D,
  end: Point2D,
  waypoints: Point2D[],
): Point2D[] {
  if (waypoints.length > 0) {
    return [start, ...waypoints, end];
  }
  if (Math.abs(start.x - end.x) < 1 || Math.abs(start.y - end.y) < 1) {
    return [start, end];
  }
  const midY = Math.round(((start.y + end.y) / 2) / GRID_SIZE) * GRID_SIZE;
  return [
    start,
    { x: start.x, y: midY },
    { x: end.x, y: midY },
    end,
  ];
}

export function pointsToSvgPolyline(points: Point2D[]): string {
  return points.map((p) => `${p.x},${p.y}`).join(' ');
}

export function distanceToSegment(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
}
