import { useRef, useMemo, useState, forwardRef, useImperativeHandle } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, OrthographicCamera, PerspectiveCamera, Grid } from '@react-three/drei';
import * as THREE from 'three';
import FurnitureModel from './FurnitureModels';

// ─── Build a THREE.Shape for the room floor ─────────────────
const buildRoomShape = (roomData) => {
    const { length, width, shape } = roomData;
    const s = new THREE.Shape();

    switch (shape) {
        case 'l-shape': {
            // L-shape: full rectangle with a rectangular cutout at top-right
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
            // T-shape: wide top bar + narrow center stem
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

// ─── Get wall segments (pairs of [start, end] points) ────────
const getWallSegments = (roomShape) => {
    const pts = roomShape.getPoints();
    const segments = [];
    for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        segments.push([a, b]);
    }
    return segments;
};

// ─── Single furniture mesh ───────────────────────────────────
const FurnitureMesh = ({ item, isSelected, onClick, onPointerDown, colliding }) => {
    const w = item.width * item.scale;
    const h = item.height * item.scale;
    const d = item.depth * item.scale;

    const color = colliding ? '#ff4444' : item.color;
    const displayItem = colliding ? { ...item, color } : item;

    // Bounding box for selection wireframe
    const boundingGeo = useMemo(() => new THREE.BoxGeometry(w, h, d), [w, h, d]);

    return (
        <group
            position={[item.position.x, item.position.y ?? 0, item.position.z]}
            rotation={[0, (item.rotation * Math.PI) / 180, 0]}
        >
            {/* Interactive hit area (invisible) */}
            <mesh
                position={[0, h / 2, 0]}
                onClick={(e) => { e.stopPropagation(); onClick(); }}
                onPointerDown={(e) => { e.stopPropagation(); onPointerDown(e); }}
            >
                <boxGeometry args={[w, h, d]} />
                <meshBasicMaterial visible={false} />
            </mesh>

            {/* Detailed 3D model */}
            <FurnitureModel item={displayItem} />

            {/* Selection outline */}
            {isSelected && (
                <mesh position={[0, h / 2, 0]}>
                    <primitive attach="geometry" object={boundingGeo} />
                    <meshBasicMaterial color="#B87A4B" wireframe />
                </mesh>
            )}
            {/* Collision warning */}
            {colliding && (
                <mesh position={[0, h + 0.3, 0]}>
                    <planeGeometry args={[2, 0.3]} />
                    <meshBasicMaterial color="#ff0000" transparent opacity={0.7} />
                </mesh>
            )}
        </group>
    );
};

// ─── Room floor + walls (supports all shapes) ────────────────
const Room = ({ roomData, is3D }) => {
    const { height, wallColor, floorColor } = roomData;

    const roomShape = useMemo(() => buildRoomShape(roomData), [roomData]);
    const floorGeometry = useMemo(() => new THREE.ShapeGeometry(roomShape), [roomShape]);
    const edgesGeometry = useMemo(() => new THREE.EdgesGeometry(floorGeometry), [floorGeometry]);
    const wallSegments = useMemo(() => getWallSegments(roomShape), [roomShape]);

    return (
        <group>
            {/* Floor — ShapeGeometry lies in XY, rotate to XZ plane */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
                <primitive attach="geometry" object={floorGeometry} />
                <meshStandardMaterial color={floorColor} side={THREE.DoubleSide} />
            </mesh>

            {/* Floor border / outline */}
            <lineSegments position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <primitive attach="geometry" object={edgesGeometry} />
                <lineBasicMaterial color="#888888" />
            </lineSegments>

            {/* Walls (only in 3D mode) — one wall plane per segment */}
            {is3D && wallSegments.map((seg, i) => {
                const [a, b] = seg;
                // Shape points are in XY; we map X→X, Y→Z for the 3D scene
                const ax = a.x, az = -a.y;
                const bx = b.x, bz = -b.y;

                const cx = (ax + bx) / 2;
                const cz = (az + bz) / 2;
                const segLength = Math.sqrt((bx - ax) ** 2 + (bz - az) ** 2);
                const angle = Math.atan2(bz - az, bx - ax);

                return (
                    <mesh
                        key={i}
                        position={[cx, height / 2, cz]}
                        rotation={[0, -angle, 0]}
                    >
                        <planeGeometry args={[segLength, height]} />
                        <meshStandardMaterial
                            color={wallColor}
                            side={THREE.DoubleSide}
                            transparent
                            opacity={0.45}
                        />
                    </mesh>
                );
            })}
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

// ─── Inner helper: gives parent access to the WebGL context ──
const CanvasCaptureHelper = ({ captureRef }) => {
    const { gl } = useThree();
    useImperativeHandle(captureRef, () => ({
        captureCanvas: () => gl.domElement,
    }));
    return null;
};

// ─── Main Canvas Component ───────────────────────────────────
const RoomCanvas = forwardRef(({ roomData, furnitureItems, selectedId, onSelectItem, onUpdateItemPosition, is3D, collisions, darkMode }, ref) => {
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
    const zoomLevel = Math.min(50, 500 / Math.max(roomData.length, roomData.width));

    return (
        <Canvas
            shadows
            gl={{ preserveDrawingBuffer: true }}
            onPointerMissed={() => onSelectItem(null)}
            style={{ background: is3D ? (darkMode ? '#1a1a1a' : '#d9d5cf') : (darkMode ? '#111111' : '#e8e4de') }}
        >
            <CanvasCaptureHelper captureRef={ref} />
            {/* 2D camera (top-down orthographic) */}
            {!is3D && (
                <OrthographicCamera
                    makeDefault
                    position={[0, 20, 0]}
                    rotation={[-Math.PI / 2, 0, 0]}
                    zoom={zoomLevel}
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
            <ambientLight intensity={darkMode ? 0.5 : 0.7} />
            <directionalLight position={[5, 10, 5]} intensity={darkMode ? 0.8 : 1.0} castShadow />
            <directionalLight position={[-5, 5, -5]} intensity={0.3} />

            {/* Room */}
            <Room roomData={roomData} is3D={is3D} />

            {/* Grid (2D mode only) */}
            {!is3D && (
                <Grid
                    position={[0, 0.005, 0]}
                    args={[roomData.length, roomData.width]}
                    cellSize={1}
                    cellColor={darkMode ? '#333' : '#bbb'}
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
});

export default RoomCanvas;
