/**
 * First-person collision utilities for walkthrough mode.
 * Provides AABB-based furniture collision and room boundary checks.
 */

/**
 * Build axis-aligned bounding boxes for all furniture items.
 * Returns array of { minX, maxX, minZ, maxZ } for each item.
 * Accounts for position, scale, and rotation bounding.
 */
export const buildFurnitureAABBs = (furnitureItems) => {
    return furnitureItems.map((item) => {
        const w = (item.width * item.scale) / 2;
        const d = (item.depth * item.scale) / 2;
        const h = item.height * item.scale;
        const yBase = item.position.y || 0;

        // For rotated items, use the bounding circle radius
        // (max of half-width and half-depth) to be safe
        const rad = (item.rotation * Math.PI) / 180;
        const cosR = Math.abs(Math.cos(rad));
        const sinR = Math.abs(Math.sin(rad));

        // Rotated half-extents
        const halfX = w * cosR + d * sinR;
        const halfZ = w * sinR + d * cosR;

        return {
            id: item.id,
            minX: item.position.x - halfX,
            maxX: item.position.x + halfX,
            minZ: item.position.z - halfZ,
            maxZ: item.position.z + halfZ,
            minY: yBase,
            maxY: yBase + h,
        };
    });
};

/**
 * Check if a circle (player body) at (x, z) with given radius
 * collides with any furniture AABB. Only checks items at body height.
 *
 * @param {{ x: number, z: number }} position - Player position
 * @param {number} radius - Player body radius
 * @param {number} eyeHeight - Camera Y (used to check Y overlap)
 * @param {Array} aabbs - From buildFurnitureAABBs
 * @returns {boolean} true if collision detected
 */
export const checkPlayerCollision = (position, radius, eyeHeight, aabbs) => {
    // Player body spans from floor (0) to eyeHeight (1.6m)
    const playerMinY = 0;
    const playerMaxY = eyeHeight;

    for (const box of aabbs) {
        // Check Y overlap first
        if (playerMinY >= box.maxY || playerMaxY <= box.minY) continue;

        // Find closest point on AABB to the circle center
        const closestX = Math.max(box.minX, Math.min(position.x, box.maxX));
        const closestZ = Math.max(box.minZ, Math.min(position.z, box.maxZ));

        const dx = position.x - closestX;
        const dz = position.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
            return true;
        }
    }
    return false;
};

/**
 * Attempt to slide the player along obstacles instead of stopping dead.
 * Tries movement on each axis independently if the combined move fails.
 *
 * @param {{ x: number, z: number }} currentPos
 * @param {{ x: number, z: number }} desiredPos
 * @param {number} radius
 * @param {number} eyeHeight
 * @param {Array} aabbs
 * @param {Function} isInsideRoom - (x, z) => boolean
 * @returns {{ x: number, z: number }} The best valid position
 */
export const slideMove = (currentPos, desiredPos, radius, eyeHeight, aabbs, isInsideRoom) => {
    // Try the full move first
    if (
        isInsideRoom(desiredPos.x, desiredPos.z, radius) &&
        !checkPlayerCollision(desiredPos, radius, eyeHeight, aabbs)
    ) {
        return desiredPos;
    }

    // Try sliding along X axis only
    const slideX = { x: desiredPos.x, z: currentPos.z };
    if (
        isInsideRoom(slideX.x, slideX.z, radius) &&
        !checkPlayerCollision(slideX, radius, eyeHeight, aabbs)
    ) {
        return slideX;
    }

    // Try sliding along Z axis only
    const slideZ = { x: currentPos.x, z: desiredPos.z };
    if (
        isInsideRoom(slideZ.x, slideZ.z, radius) &&
        !checkPlayerCollision(slideZ, radius, eyeHeight, aabbs)
    ) {
        return slideZ;
    }

    // Can't move at all — stay put
    return currentPos;
};
