import { useRef, useEffect, useMemo, useCallback } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { PointerLockControls } from '@react-three/drei';
import * as THREE from 'three';
import { buildFurnitureAABBs, slideMove } from '../utils/collisionUtils';
import { isPointInsideRoom } from '../utils/roomUtils';

// ─── Configuration ──────────────────────────────────────────
const EYE_HEIGHT = 1.6;       // metres — average human eye height
const MOVE_SPEED = 3.0;       // metres per second
const BODY_RADIUS = 0.3;      // metres — collision body radius
const SPRINT_MULTIPLIER = 1.8; // Shift key multiplier

/**
 * First-person walkthrough controls.
 *
 * Uses drei's PointerLockControls for mouse-look and
 * custom WASD movement with wall + furniture collision.
 *
 * Props:
 *   roomData         – room config (for boundary checking)
 *   furnitureItems   – current furniture array (for AABB collision)
 *   onExit           – callback when the user presses Escape (pointer unlock)
 */
const FirstPersonControls = ({ roomData, furnitureItems, onExit }) => {
    const controlsRef = useRef();
    const keysPressed = useRef({});
    const { camera } = useThree();
    const isLocked = useRef(false);

    // ── Build furniture AABBs (memoised, recalculate when furniture changes) ──
    const furnitureAABBs = useMemo(
        () => buildFurnitureAABBs(furnitureItems),
        [furnitureItems]
    );

    // ── Room boundary checker (curried with margin = BODY_RADIUS) ──
    const insideRoom = useCallback(
        (x, z, margin = BODY_RADIUS) => isPointInsideRoom(x, z, roomData, margin),
        [roomData]
    );

    // ── Set camera to room centre at eye height on mount ──
    useEffect(() => {
        camera.position.set(0, EYE_HEIGHT, 0);
        camera.rotation.set(0, 0, 0);
    }, [camera]);

    // ── Keyboard listeners ──
    useEffect(() => {
        const onKeyDown = (e) => {
            keysPressed.current[e.code] = true;
        };
        const onKeyUp = (e) => {
            keysPressed.current[e.code] = false;
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
        };
    }, []);

    // ── Lock pointer on mount (needs prior user gesture — the button click counts) ──
    useEffect(() => {
        const ctrl = controlsRef.current;
        if (!ctrl) return;

        const lockIt = () => {
            // Small delay so the canvas is ready
            setTimeout(() => {
                try {
                    ctrl.lock();
                } catch { /* already locked or not user-gesture */ }
            }, 100);
        };

        lockIt();

        const handleUnlock = () => {
            isLocked.current = false;
            // Fire the exit callback so DesignEditor switches back to 3D orbit
            onExit?.();
        };

        const handleLock = () => {
            isLocked.current = true;
        };

        ctrl.addEventListener('unlock', handleUnlock);
        ctrl.addEventListener('lock', handleLock);

        return () => {
            ctrl.removeEventListener('unlock', handleUnlock);
            ctrl.removeEventListener('lock', handleLock);
        };
    }, [onExit]);

    // ── Per-frame movement ──
    useFrame((_, delta) => {
        if (!isLocked.current) return;

        const keys = keysPressed.current;
        const speed = MOVE_SPEED * (keys['ShiftLeft'] || keys['ShiftRight'] ? SPRINT_MULTIPLIER : 1);

        // Direction vectors from camera
        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();

        const right = new THREE.Vector3();
        right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

        // Compute desired displacement
        let dx = 0, dz = 0;
        if (keys['KeyW'] || keys['ArrowUp']) { dx += forward.x; dz += forward.z; }
        if (keys['KeyS'] || keys['ArrowDown']) { dx -= forward.x; dz -= forward.z; }
        if (keys['KeyD'] || keys['ArrowRight']) { dx += right.x; dz += right.z; }
        if (keys['KeyA'] || keys['ArrowLeft']) { dx -= right.x; dz -= right.z; }

        if (dx === 0 && dz === 0) return;

        // Normalize diagonal movement
        const len = Math.sqrt(dx * dx + dz * dz);
        dx = (dx / len) * speed * delta;
        dz = (dz / len) * speed * delta;

        const currentPos = { x: camera.position.x, z: camera.position.z };
        const desiredPos = { x: currentPos.x + dx, z: currentPos.z + dz };

        // Slide-move with wall + furniture collision
        const finalPos = slideMove(
            currentPos,
            desiredPos,
            BODY_RADIUS,
            EYE_HEIGHT,
            furnitureAABBs,
            insideRoom
        );

        camera.position.x = finalPos.x;
        camera.position.z = finalPos.z;
        camera.position.y = EYE_HEIGHT; // lock Y
    });

    return <PointerLockControls ref={controlsRef} />;
};

export default FirstPersonControls;
