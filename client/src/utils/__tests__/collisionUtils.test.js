import { describe, expect, it, vi } from 'vitest';
import {
  buildFurnitureAABBs,
  checkPlayerCollision,
  slideMove,
} from '../collisionUtils';

describe('collisionUtils', () => {
  const baseItem = {
    id: 'chair-1',
    width: 2,
    depth: 1,
    height: 1,
    scale: 1,
    rotation: 0,
    position: { x: 0, y: 0, z: 0 },
  };

  it('builds AABB for unrotated item', () => {
    const [aabb] = buildFurnitureAABBs([baseItem]);

    expect(aabb.minX).toBeCloseTo(-1);
    expect(aabb.maxX).toBeCloseTo(1);
    expect(aabb.minZ).toBeCloseTo(-0.5);
    expect(aabb.maxZ).toBeCloseTo(0.5);
    expect(aabb.maxY).toBeCloseTo(1);
  });

  it('builds larger rotated extents when rotated', () => {
    const [aabb] = buildFurnitureAABBs([{ ...baseItem, rotation: 90 }]);

    expect(aabb.minX).toBeCloseTo(-0.5);
    expect(aabb.maxX).toBeCloseTo(0.5);
    expect(aabb.minZ).toBeCloseTo(-1);
    expect(aabb.maxZ).toBeCloseTo(1);
  });

  it('detects collision when player circle overlaps AABB', () => {
    const aabbs = buildFurnitureAABBs([baseItem]);
    const collided = checkPlayerCollision({ x: 0.8, z: 0 }, 0.4, 1.6, aabbs);

    expect(collided).toBe(true);
  });

  it('does not detect collision when outside AABB', () => {
    const aabbs = buildFurnitureAABBs([baseItem]);
    const collided = checkPlayerCollision({ x: 2.2, z: 0 }, 0.2, 1.6, aabbs);

    expect(collided).toBe(false);
  });

  it('ignores collision when there is no Y overlap', () => {
    const elevated = {
      ...baseItem,
      id: 'shelf-1',
      position: { x: 0, y: 2.5, z: 0 },
      height: 0.3,
    };
    const aabbs = buildFurnitureAABBs([elevated]);
    const collided = checkPlayerCollision({ x: 0, z: 0 }, 0.4, 1.6, aabbs);

    expect(collided).toBe(false);
  });

  it('uses full desired move when valid', () => {
    const isInsideRoom = vi.fn(() => true);
    const next = slideMove(
      { x: 0, z: 0 },
      { x: 1, z: 1 },
      0.3,
      1.6,
      [],
      isInsideRoom
    );

    expect(next).toEqual({ x: 1, z: 1 });
  });

  it('falls back to X-axis slide when full move collides', () => {
    const blocking = buildFurnitureAABBs([{ ...baseItem, position: { x: 1, y: 0, z: 1 } }]);
    const isInsideRoom = vi.fn(() => true);

    const next = slideMove(
      { x: 0, z: 0 },
      { x: 1, z: 1 },
      0.35,
      1.6,
      blocking,
      isInsideRoom
    );

    expect(next).toEqual({ x: 1, z: 0 });
  });

  it('falls back to Z-axis slide when X slide is invalid', () => {
    const blocking = buildFurnitureAABBs([
      { ...baseItem, id: 'block-full', position: { x: 1.6, y: 0, z: 1 } },
      { ...baseItem, id: 'block-x', position: { x: 1, y: 0, z: 0 } },
    ]);
    const isInsideRoom = vi.fn(() => true);

    const next = slideMove(
      { x: 0, z: 0 },
      { x: 1, z: 1 },
      0.35,
      1.6,
      blocking,
      isInsideRoom
    );

    expect(next).toEqual({ x: 0, z: 1 });
  });

  it('stays in place when no movement option is valid', () => {
    const blocking = buildFurnitureAABBs([
      { ...baseItem, id: 'block-full', position: { x: 1, y: 0, z: 1 } },
      { ...baseItem, id: 'block-x', position: { x: 1, y: 0, z: 0 } },
      { ...baseItem, id: 'block-z', position: { x: 0, y: 0, z: 1 } },
    ]);
    const isInsideRoom = vi.fn(() => true);

    const next = slideMove(
      { x: 0, z: 0 },
      { x: 1, z: 1 },
      0.35,
      1.6,
      blocking,
      isInsideRoom
    );

    expect(next).toEqual({ x: 0, z: 0 });
  });
});
