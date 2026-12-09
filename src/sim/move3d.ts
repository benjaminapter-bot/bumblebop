export const WALK = 96;
export const SPRINT = 156;
export const GRAVITY = 28;
export const JUMP_V = 8.4;
export const DODGE_TIME = 0.38;
export const DODGE_CD = 1.15;

export interface Pose3 {
  x: number;
  z: number;
  h: number;
  vy: number;
  yaw: number;
  iframe: number;
  dodgeCd: number;
  dodgeT: number;
}

export interface MoveCmd {
  forward: number;
  strafe: number;
  jump: boolean;
  sprint: boolean;
  dodge: boolean;
  yaw: number;
}

export function step3(
  pose: Pose3,
  cmd: MoveCmd,
  dt: number,
  blocked: (x: number, z: number) => boolean,
  scale = 1,
): Pose3 {
  const step = Math.min(Math.max(dt, 0), 0.05);
  const next: Pose3 = { ...pose, yaw: cmd.yaw };
  next.dodgeCd = Math.max(0, pose.dodgeCd - step);
  next.iframe = Math.max(0, pose.iframe - step);
  next.dodgeT = Math.max(0, pose.dodgeT - step);
  if (cmd.dodge && pose.dodgeCd <= 0 && pose.dodgeT <= 0) {
    next.dodgeT = DODGE_TIME;
    next.iframe = DODGE_TIME;
    next.dodgeCd = DODGE_CD;
  }
  const speed = (cmd.sprint ? SPRINT : WALK) * (next.dodgeT > 0 ? 2.35 : 1) * Math.max(0.5, Math.min(scale, 2));
  const slide = screenStep(next.yaw, cmd.forward, cmd.strafe);
  let dx = slide.x * speed * step;
  let dz = slide.z * speed * step;
  const len = Math.hypot(dx, dz);
  const max = speed * step;
  if (len > max && len > 0) {
    dx *= max / len;
    dz *= max / len;
  }
  const nx = pose.x + dx;
  const nz = pose.z + dz;
  next.x = blocked(nx, pose.z) ? pose.x : nx;
  next.z = blocked(pose.x, nz) ? pose.z : nz;
  if (cmd.jump && pose.h <= 0.06 && pose.vy <= 0.01) next.vy = JUMP_V;
  else next.vy = pose.vy - GRAVITY * step;
  next.h = pose.h + next.vy * step;
  if (next.h <= 0) {
    next.h = 0;
    next.vy = 0;
  }
  return next;
}

export function replay3(
  start: Pose3,
  frames: { dt: number; cmd: MoveCmd }[],
  blocked: (x: number, z: number) => boolean,
): Pose3 {
  return frames.reduce((pose, frame) => step3(pose, frame.cmd, frame.dt, blocked), start);
}

/** Camera looks along +Z at yaw 0, so screen-left is +X and screen-right is -X. */
export function screenStep(yaw: number, forward: number, strafe: number) {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return { x: sin * forward - cos * strafe, z: cos * forward + sin * strafe };
}

export function axesFromKeys(down: Record<string, boolean>, turning: boolean) {
  const forward = (down.KeyW || down.ArrowUp ? 1 : 0) - (down.KeyS || down.ArrowDown ? 1 : 0);
  const left = Boolean(down.KeyA || down.ArrowLeft);
  const right = Boolean(down.KeyD || down.ArrowRight);
  if (turning) {
    return { forward, strafe: (down.KeyE ? 1 : 0) - (down.KeyQ ? 1 : 0), turn: (left ? 1 : 0) - (right ? 1 : 0) };
  }
  return { forward, strafe: (right ? 1 : 0) - (left ? 1 : 0), turn: 0 };
}

export function yawFromFacing(facing: string): number {
  if (facing === "up") return Math.PI;
  if (facing === "left") return Math.PI / 2;
  if (facing === "right") return -Math.PI / 2;
  return 0;
}
