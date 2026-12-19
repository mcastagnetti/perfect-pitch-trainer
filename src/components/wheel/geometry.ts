/** Wheel geometry in a 200 x 200 viewBox, centered on (100, 100). Segment 0 (C) is at the top. */
export const WHEEL_CENTER = 100;
export const LABEL_RADIUS = 91;
const SEGMENT_COUNT = 12;
const SEGMENT_ANGLE = 360 / SEGMENT_COUNT;
const SEGMENT_GAP_DEGREES = 3;
/** Radii of the three rings, outer (1 voice) first. */
export const RING_RADII = [
  { inner: 62, outer: 78 },
  { inner: 42, outer: 58 },
  { inner: 22, outer: 38 },
] as const;

export interface Point {
  x: number;
  y: number;
}

/** Point at `radius` from the center, `degrees` clockwise from the top. */
export function polar(radius: number, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return {
    x: WHEEL_CENTER + radius * Math.sin(radians),
    y: WHEEL_CENTER - radius * Math.cos(radians),
  };
}

/** Angle of the middle of segment `index`, clockwise from the top. */
export function segmentCenterAngle(index: number): number {
  return index * SEGMENT_ANGLE;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** SVG path of the annular sector for segment `index` between two radii, with a small gap on each side. */
export function segmentPath(index: number, inner: number, outer: number): string {
  const half = SEGMENT_ANGLE / 2 - SEGMENT_GAP_DEGREES / 2;
  const center = segmentCenterAngle(index);
  const outerStart = polar(outer, center - half);
  const outerEnd = polar(outer, center + half);
  const innerEnd = polar(inner, center + half);
  const innerStart = polar(inner, center - half);
  const point = (p: Point) => `${round(p.x)} ${round(p.y)}`;
  return [
    `M ${point(outerStart)}`,
    `A ${outer} ${outer} 0 0 1 ${point(outerEnd)}`,
    `L ${point(innerEnd)}`,
    `A ${inner} ${inner} 0 0 0 ${point(innerStart)}`,
    'Z',
  ].join(' ');
}
