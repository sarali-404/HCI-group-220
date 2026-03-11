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
