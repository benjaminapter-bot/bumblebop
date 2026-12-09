export const TILE = 16;
export const SPEED = 92;

export interface Body {
  x: number;
  y: number;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export function integrate(
  body: Body,
  input: InputState,
  dt: number,
  blocked: (x: number, y: number) => boolean,
  jitter = 0,
): Body {
  const step = Math.max(0, Math.min(dt, 0.05));
  let dx = (Number(input.right) - Number(input.left)) * SPEED * step;
  let dy = (Number(input.down) - Number(input.up)) * SPEED * step;
  if (jitter > 0) {
    dx += Math.sin(body.x * 0.2 + body.y) * jitter * step * 18;
    dy += Math.cos(body.y * 0.2) * jitter * step * 12;
  }
  const len = Math.hypot(dx, dy);
  const max = SPEED * step * (1 + jitter);
  if (len > max && len > 0) {
    dx *= max / len;
    dy *= max / len;
  }
  let nx = body.x + dx;
  let ny = body.y + dy;
  if (blocked(nx, body.y)) nx = body.x;
  if (blocked(body.x, ny)) ny = body.y;
  return { x: nx, y: ny };
}
