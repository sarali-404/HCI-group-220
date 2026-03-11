import * as THREE from 'three';

/**
 * Builds a THREE.Shape for the room floor based on type and dimensions.
 */
export const buildRoomShape = (roomData) => {
    const { length, width, shape } = roomData;
    const s = new THREE.Shape();

    switch (shape) {
        case 'l-shape': {
            const cutW = roomData.lCutWidth || length * 0.4;
            const cutH = roomData.lCutDepth || width * 0.4;
            s.moveTo(-length / 2, -width / 2);
            s.lineTo(length / 2, -width / 2);
            s.lineTo(length / 2, width / 2 - cutH);
            s.lineTo(length / 2 - cutW, width / 2 - cutH);
            s.lineTo(length / 2 - cutW, width / 2);
            s.lineTo(-length / 2, width / 2);
            s.closePath();
            break;
        }
        case 't-shape': {
            const barLen = roomData.tBarLength || length;
            const barW = roomData.tBarWidth || width * 0.3;
            const stemLen = roomData.tStemLength || length * 0.4;
            const stemW = roomData.tStemWidth || width * 0.7;
            const totalH = barW + stemW;
            s.moveTo(-barLen / 2, totalH / 2);
            s.lineTo(barLen / 2, totalH / 2);
            s.lineTo(barLen / 2, totalH / 2 - barW);
            s.lineTo(stemLen / 2, totalH / 2 - barW);
            s.lineTo(stemLen / 2, -totalH / 2);
            s.lineTo(-stemLen / 2, -totalH / 2);
            s.lineTo(-stemLen / 2, totalH / 2 - barW);
            s.lineTo(-barLen / 2, totalH / 2 - barW);
            s.closePath();
            break;
        }
        case 'square': {
            const side = Math.min(length, width);
            s.moveTo(-side / 2, -side / 2);
            s.lineTo(side / 2, -side / 2);
            s.lineTo(side / 2, side / 2);
            s.lineTo(-side / 2, side / 2);
            s.closePath();
            break;
        }
        case 'rectangle':
        default: {
            s.moveTo(-length / 2, -width / 2);
            s.lineTo(length / 2, -width / 2);
            s.lineTo(length / 2, width / 2);
            s.lineTo(-length / 2, width / 2);
            s.closePath();
            break;
        }
    }
    return s;
};

/**
 * Extracts wall segments as pairs of point objects {x, y}.
 */
export const getWallSegments = (roomShape) => {
    const pts = roomShape.getPoints();
    const segments = [];
    for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        segments.push([a, b]);
    }
    return segments;
};

/**
 * Finds the nearest point on a line segment [p1, p2] to a point [p].
 */
export const getNearestPointOnSegment = (p, p1, p2) => {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    if (dx === 0 && dy === 0) return { ...p1, distance: Math.hypot(p.x - p1.x, p.y - p1.y) };

    const t = ((p.x - p1.x) * dx + (p.y - p1.y) * dy) / (dx * dx + dy * dy);
    const clampedT = Math.max(0, Math.min(1, t));

    const nearest = {
        x: p1.x + clampedT * dx,
        y: p1.y + clampedT * dy
    };
    nearest.distance = Math.hypot(p.x - nearest.x, p.y - nearest.y);
    nearest.angle = Math.atan2(dy, dx);
    return nearest;
};

/**
 * Tests whether a point (in 3D scene coords: x, z) lies inside the room polygon.
 * Uses ray-casting (even-odd rule) on the 2D shape.
 *
 * Note: buildRoomShape creates shapes in XY where X→scene-X and Y→scene-(-Z).
 * So we map (sceneX, sceneZ) → shapePoint (sceneX, -sceneZ) before testing.
 *
 * @param {number} sceneX  – 3D scene X coordinate
 * @param {number} sceneZ  – 3D scene Z coordinate
 * @param {object} roomData – room config object
 * @param {number} [margin=0] – shrink the boundary inward by this amount (e.g. player radius)
 * @returns {boolean}
 */
export const isPointInsideRoom = (sceneX, sceneZ, roomData, margin = 0) => {
    const shape = buildRoomShape(roomData);
    const pts = shape.getPoints();

    // Convert scene coords to shape space
    const px = sceneX;
    const py = -sceneZ;

    // Ray-casting algorithm (even-odd)
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i].x, yi = pts[i].y;
        const xj = pts[j].x, yj = pts[j].y;

        const intersect =
            yi > py !== yj > py &&
            px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
        if (intersect) inside = !inside;
    }

    if (!inside) return false;

    // If margin > 0, also check distance to nearest wall
    if (margin > 0) {
        const segments = getWallSegments(shape);
        for (const [a, b] of segments) {
            const nearest = getNearestPointOnSegment({ x: px, y: py }, a, b);
            if (nearest.distance < margin) return false;
        }
    }

    return true;
};
