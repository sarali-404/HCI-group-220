import { useRef, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, OrthographicCamera, PerspectiveCamera, Grid } from '@react-three/drei';
import * as THREE from 'three';

// ─── Single furniture mesh ───────────────────────────────────
const FurnitureMesh = ({ item, isSelected, onClick, onPointerDown, colliding }) => {
    const meshRef = useRef();

    const w = item.width * item.scale;
    const h = item.height * item.scale;
    const d = item.depth * item.scale;

    const geometry = useMemo(() => {
        if (item.shape === 'cylinder') return new THREE.CylinderGeometry(w / 2, w / 2, h, 32);
        if (item.shape === 'sphere') return new THREE.SphereGeometry(w / 2, 32, 32);
        return new THREE.BoxGeometry(w, h, d);
    }, [item.shape, w, h, d]);

    const color = colliding ? '#ff4444' : item.color;

    return (
        <group
            position={[item.position.x, h / 2, item.position.z]}
            rotation={[0, (item.rotation * Math.PI) / 180, 0]}
        >
            <mesh
                ref={meshRef}
                geometry={geometry}
                onClick={(e) => { e.stopPropagation(); onClick(); }}
                onPointerDown={(e) => { e.stopPropagation(); onPointerDown(e); }}
            >
                <meshStandardMaterial
                    color={color}
                    transparent={isSelected}
                    opacity={isSelected ? 0.9 : 1}
                />
            </mesh>
            {/* Selection outline */}
            {isSelected && (
                <mesh geometry={geometry}>
                    <meshBasicMaterial color="#B87A4B" wireframe />
                </mesh>
            )}
            {/* Collision warning label */}
            {colliding && (
                <mesh position={[0, h / 2 + 0.3, 0]}>
                    <planeGeometry args={[2, 0.3]} />
                    <meshBasicMaterial color="#ff0000" transparent opacity={0.7} />
                </mesh>
            )}
        </group>
    );
};

// ─── Room floor + walls ──────────────────────────────────────
const Room = ({ roomData, is3D }) => {
    const { length, width, height, wallColor, floorColor } = roomData;

    return (
        <group>
            {/* Floor */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
                <planeGeometry args={[length, width]} />
                <meshStandardMaterial color={floorColor} side={THREE.DoubleSide} />
            </mesh>

            {/* Floor border / outline */}
            <lineSegments position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <edgesGeometry args={[new THREE.PlaneGeometry(length, width)]} />
                <lineBasicMaterial color="#888888" />
            </lineSegments>

            {/* Walls (only in 3D mode) */}
            {is3D && (
                <>
                    {/* Back wall */}
                    <mesh position={[0, height / 2, -width / 2]}>
                        <planeGeometry args={[length, height]} />
                        <meshStandardMaterial color={wallColor} side={THREE.DoubleSide} transparent opacity={0.5} />
                    </mesh>
                    {/* Left wall */}
                    <mesh position={[-length / 2, height / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
                        <planeGeometry args={[width, height]} />
                        <meshStandardMaterial color={wallColor} side={THREE.DoubleSide} transparent opacity={0.5} />
                    </mesh>
                    {/* Right wall */}
                    <mesh position={[length / 2, height / 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
                        <planeGeometry args={[width, height]} />
                        <meshStandardMaterial color={wallColor} side={THREE.DoubleSide} transparent opacity={0.3} />
                    </mesh>
                </>
            )}
        </group>
    );
};

// ─── Drag logic using pointer events on the floor plane ──────
const DragPlane = ({ onDrag, onDragEnd, isDragging }) => {
    const planeRef = useRef();

    if (!isDragging) return null;

    return (
        <mesh
            ref={planeRef}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.01, 0]}
            onPointerMove={(e) => {
                e.stopPropagation();
                if (e.point) onDrag(e.point);
            }}
            onPointerUp={(e) => {
                e.stopPropagation();
                onDragEnd();
            }}
        >
            <planeGeometry args={[100, 100]} />
            <meshBasicMaterial visible={false} />
        </mesh>
    );
};

// ─── Main Canvas Component ───────────────────────────────────
const RoomCanvas = ({ roomData, furnitureItems, selectedId, onSelectItem, onUpdateItemPosition, is3D, collisions }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [dragId, setDragId] = useState(null);

    const handlePointerDown = (e, itemId) => {
        setIsDragging(true);
        setDragId(itemId);
        onSelectItem(itemId);
    };

    const handleDrag = (point) => {
        if (!isDragging || !dragId) return;
        onUpdateItemPosition(dragId, { x: point.x, z: point.z });
    };

    const handleDragEnd = () => {
        setIsDragging(false);
        setDragId(null);
    };

    const cameraDistance = Math.max(roomData.length, roomData.width) * 1.2;

    return (
        <Canvas
            shadows
            onPointerMissed={() => onSelectItem(null)}
            style={{ background: is3D ? '#1a1a1a' : '#111111' }}
        >
            {/* 2D camera (top-down orthographic) */}
            {!is3D && (
                <OrthographicCamera
                    makeDefault
                    position={[0, 20, 0]}
                    zoom={40}
                    near={0.1}
                    far={100}
                />
            )}

            {/* 3D camera (perspective, angled) */}
            {is3D && (
                <PerspectiveCamera
                    makeDefault
                    position={[cameraDistance, cameraDistance * 0.8, cameraDistance]}
                    fov={50}
                />
            )}

            {is3D && <OrbitControls makeDefault enablePan target={[0, 0, 0]} />}

            {/* Lighting */}
            <ambientLight intensity={0.5} />
            <directionalLight position={[5, 10, 5]} intensity={0.8} castShadow />
            <directionalLight position={[-5, 5, -5]} intensity={0.3} />

            {/* Room */}
            <Room roomData={roomData} is3D={is3D} />

            {/* Grid (2D mode only) */}
            {!is3D && (
                <Grid
                    position={[0, 0.005, 0]}
                    args={[roomData.length, roomData.width]}
                    cellSize={1}
                    cellColor="#333"
                    sectionSize={0}
                    infiniteGrid={false}
                    fadeDistance={50}
                />
            )}

            {/* Furniture items */}
            {furnitureItems.map((item) => (
                <FurnitureMesh
                    key={item.id}
                    item={item}
                    isSelected={selectedId === item.id}
                    colliding={collisions.has(item.id)}
                    onClick={() => onSelectItem(item.id)}
                    onPointerDown={(e) => handlePointerDown(e, item.id)}
                />
            ))}

            {/* Invisible drag plane */}
            <DragPlane
                isDragging={isDragging}
                onDrag={handleDrag}
                onDragEnd={handleDragEnd}
            />
        </Canvas>
    );
};

export default RoomCanvas;
