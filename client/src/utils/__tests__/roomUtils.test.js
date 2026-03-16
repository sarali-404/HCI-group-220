import { describe, expect, it } from 'vitest';
import {
  buildRoomShape,
  getWallSegments,
  getNearestPointOnSegment,
  isPointInsideRoom,
} from '../roomUtils';

describe('roomUtils', () => {
  it('builds rectangle shape centered at origin', () => {
    const shape = buildRoomShape({ shape: 'rectangle', length: 8, width: 6 });
    const points = shape.getPoints();
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);

    expect(Math.min(...xs)).toBeCloseTo(-4);
    expect(Math.max(...xs)).toBeCloseTo(4);
    expect(Math.min(...ys)).toBeCloseTo(-3);
    expect(Math.max(...ys)).toBeCloseTo(3);
  });

  it('builds square shape using the smaller side', () => {
    const shape = buildRoomShape({ shape: 'square', length: 10, width: 6 });
    const points = shape.getPoints();
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);

    expect(Math.min(...xs)).toBeCloseTo(-3);
    expect(Math.max(...xs)).toBeCloseTo(3);
    expect(Math.min(...ys)).toBeCloseTo(-3);
    expect(Math.max(...ys)).toBeCloseTo(3);
  });

  it('builds l-shape with cutout dimensions', () => {
    const shape = buildRoomShape({
      shape: 'l-shape',
      length: 10,
      width: 8,
      lCutWidth: 3,
      lCutDepth: 2,
    });
    const points = shape.getPoints();

    expect(points.some((p) => p.x === 2 && p.y === 2)).toBe(true);
    expect(points.some((p) => p.x === 2 && p.y === 4)).toBe(true);
  });

  it('builds t-shape using bar and stem dimensions', () => {
    const shape = buildRoomShape({
      shape: 't-shape',
      length: 10,
      width: 8,
      tBarLength: 10,
      tBarWidth: 2,
      tStemLength: 4,
      tStemWidth: 4,
    });
    const points = shape.getPoints();

    expect(points.some((p) => p.x === 5 && p.y === 3)).toBe(true);
    expect(points.some((p) => p.x === 2 && p.y === -3)).toBe(true);
    expect(points.some((p) => p.x === -2 && p.y === -3)).toBe(true);
  });

  it('extracts wall segments that chain point-to-point', () => {
    const shape = buildRoomShape({ shape: 'rectangle', length: 8, width: 6 });
    const segments = getWallSegments(shape);

    expect(segments.length).toBe(shape.getPoints().length);
    expect(segments[0][0].x).toBeCloseTo(shape.getPoints()[0].x);
    expect(segments[0][1].x).toBeCloseTo(shape.getPoints()[1].x);
  });

  it('finds nearest point on segment interior with angle', () => {
    const nearest = getNearestPointOnSegment(
      { x: 2, y: 4 },
      { x: 0, y: 0 },
      { x: 4, y: 0 }
    );

    expect(nearest.x).toBeCloseTo(2);
    expect(nearest.y).toBeCloseTo(0);
    expect(nearest.distance).toBeCloseTo(4);
    expect(nearest.angle).toBeCloseTo(0);
  });

  it('clamps nearest point to segment endpoint when projected outside', () => {
    const nearest = getNearestPointOnSegment(
      { x: 10, y: 3 },
      { x: 0, y: 0 },
      { x: 4, y: 0 }
    );

    expect(nearest.x).toBeCloseTo(4);
    expect(nearest.y).toBeCloseTo(0);
  });

  it('handles degenerate segment as a point', () => {
    const nearest = getNearestPointOnSegment(
      { x: 3, y: 4 },
      { x: 1, y: 1 },
      { x: 1, y: 1 }
    );

    expect(nearest.x).toBe(1);
    expect(nearest.y).toBe(1);
    expect(nearest.distance).toBeCloseTo(Math.hypot(2, 3));
  });

  it('checks if scene point is inside rectangle room', () => {
    const roomData = { shape: 'rectangle', length: 8, width: 6 };

    expect(isPointInsideRoom(0, 0, roomData)).toBe(true);
    expect(isPointInsideRoom(4.2, 0, roomData)).toBe(false);
  });

  it('respects wall margin when checking inside room', () => {
    const roomData = { shape: 'rectangle', length: 8, width: 6 };

    expect(isPointInsideRoom(3.8, 0, roomData, 0)).toBe(true);
    expect(isPointInsideRoom(3.8, 0, roomData, 0.3)).toBe(false);
  });
});
