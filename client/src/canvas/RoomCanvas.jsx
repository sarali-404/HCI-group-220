import { useRef, useMemo, useState, forwardRef, useImperativeHandle } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, OrthographicCamera, PerspectiveCamera, Grid, Text, Line } from '@react-three/drei';
import * as THREE from 'three';
import FurnitureModel from './FurnitureModels';
import FirstPersonControls from './FirstPersonControls';
import { buildRoomShape, getWallSegments } from '../utils/roomUtils';

// Wall segments are now imported from roomUtils

// ─── Single furniture mesh ───────────────────────────────────
const FurnitureMesh = ({ item, isSelected, onClick, onPointerDown, colliding, is3D, isWalkMode, darkMode }) => {
    const w = item.width * item.scale;
    const h = item.height * item.scale;
    const d = item.depth * item.scale;
    const name = item.name?.toLowerCase() || '';

    const color = colliding ? '#ff4444' : item.color;
    const displayItem = colliding ? { ...item, color } : item;

    // Bounding box for selection wireframe
    const boundingGeo = useMemo(() => new THREE.BoxGeometry(w, h, d), [w, h, d]);

    return (
        <group
            position={[item.position.x, item.position.y ?? 0, item.position.z]}
            rotation={[0, (item.rotation * Math.PI) / 180, 0]}
        >
            {/* Interactive hit area (invisible) — disabled in walk mode */}
            <mesh
                position={[0, h / 2, 0]}
                onClick={isWalkMode ? undefined : (e) => { e.stopPropagation(); onClick(); }}
                onPointerDown={isWalkMode ? undefined : (e) => { e.stopPropagation(); onPointerDown(e); }}
            >
                <boxGeometry args={[w, h, d]} />
                <meshBasicMaterial visible={false} />
            </mesh>

            {/* Detailed 3D model (or 2D representation) */}
            {is3D ? (
                <FurnitureModel item={displayItem} />
            ) : (
                <group>
                    {/* Basic box footprint */}
                    {item.category !== 'Architecture' && (
                        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                            <planeGeometry args={[w, d]} />
                            <meshBasicMaterial color={color} transparent opacity={0.4} />
                        </mesh>
                    )}
                    
                    {/* Furniture Dimensions (2D Blueprint) */}
                    {item.category !== 'Architecture' && (
                        <Text
                            position={[0, 0.02, 0]}
                            rotation={[-Math.PI / 2, 0, 0]}
                            fontSize={Math.max(0.1, Math.min(w, d) * 0.25)}
                            color={darkMode ? "#aaaaaa" : "#333333"}
                            anchorX="center"
                            anchorY="middle"
                        >
                            {`${w.toFixed(2)}m x ${d.toFixed(2)}m`}
                        </Text>
                    )}
                    
                    {/* Architectural 2D symbols */}
                    {item.category === 'Architecture' && (
                        <group>
                            {name.includes('door') && (
                                <group>
                                    {/* Door leaf (open) */}
                                    <mesh position={[-w / 2, 0.02, d / 2]} rotation={[-Math.PI / 2, -Math.PI / 4, 0]}>
                                        <planeGeometry args={[w, 0.05]} />
                                        <meshBasicMaterial color="#B87A4B" />
                                    </mesh>
                                    {/* Swing Arc */}
                                    <mesh position={[-w / 2, 0.015, d / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                                        <ringGeometry args={[w - 0.02, w, 32, 1, 0, Math.PI / 4]} />
                                        <meshBasicMaterial color="#B87A4B" transparent opacity={0.3} />
                                    </mesh>
                                </group>
                            )}
                            {name.includes('window') && (
                                <group>
                                    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                                        <planeGeometry args={[w, d * 0.3]} />
                                        <meshBasicMaterial color="#ADD8E6" />
                                    </mesh>
                                    <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                                        <planeGeometry args={[w, 0.02]} />
                                        <meshBasicMaterial color="#fff" />
                                    </mesh>
                                </group>
                            )}
                        </group>
                    )}
                </group>
            )}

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

// ─── Procedural floor texture generator ──────────────────────
const generateFloorTexture = (material, color, size = 512) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Base color fill
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);

    switch (material) {
        case 'tiles': {
            const tileSize = size / 8;
            // Draw tile grid lines
            ctx.strokeStyle = 'rgba(0,0,0,0.15)';
            ctx.lineWidth = 2;
            for (let x = 0; x <= size; x += tileSize) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, size);
                ctx.stroke();
            }
            for (let y = 0; y <= size; y += tileSize) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(size, y);
                ctx.stroke();
            }
            // Subtle highlight on each tile
            for (let x = 0; x < size; x += tileSize) {
                for (let y = 0; y < size; y += tileSize) {
                    const brightness = Math.random() * 15 - 7;
                    ctx.fillStyle = `rgba(${brightness > 0 ? 255 : 0},${brightness > 0 ? 255 : 0},${brightness > 0 ? 255 : 0},${Math.abs(brightness) / 100})`;
                    ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
                }
            }
            break;
        }
        case 'wood': {
            // Wood plank lines
            const plankWidth = size / 6;
            for (let x = 0; x < size; x += plankWidth) {
                // Plank edge
                ctx.strokeStyle = 'rgba(0,0,0,0.2)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, size);
                ctx.stroke();
                // Wood grain lines within plank
                ctx.strokeStyle = 'rgba(0,0,0,0.06)';
                ctx.lineWidth = 0.8;
                for (let g = 0; g < 8; g++) {
                    const gx = x + Math.random() * plankWidth;
                    ctx.beginPath();
                    ctx.moveTo(gx, 0);
                    ctx.lineTo(gx + (Math.random() - 0.5) * 10, size);
                    ctx.stroke();
                }
                // Slight color variation per plank
                const v = Math.random() * 20 - 10;
                ctx.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 200 : 0},${0},${Math.abs(v) / 200})`;
                ctx.fillRect(x + 1, 0, plankWidth - 2, size);
            }
            break;
        }
        case 'marble': {
            // Marble veins
            for (let i = 0; i < 15; i++) {
                ctx.strokeStyle = `rgba(150,140,130,${0.1 + Math.random() * 0.15})`;
                ctx.lineWidth = 0.5 + Math.random() * 2;
                ctx.beginPath();
                let px = Math.random() * size;
                let py = Math.random() * size;
                ctx.moveTo(px, py);
                for (let j = 0; j < 8; j++) {
                    px += (Math.random() - 0.5) * 120;
                    py += (Math.random() - 0.5) * 120;
                    ctx.quadraticCurveTo(
                        px + (Math.random() - 0.5) * 60,
                        py + (Math.random() - 0.5) * 60,
                        px, py
                    );
                }
                ctx.stroke();
            }
            break;
        }
        case 'carpet': {
            // Carpet noise texture
            for (let x = 0; x < size; x += 2) {
                for (let y = 0; y < size; y += 2) {
                    const noise = Math.random() * 25 - 12;
                    ctx.fillStyle = `rgba(${noise > 0 ? 255 : 0},${noise > 0 ? 255 : 0},${noise > 0 ? 255 : 0},${Math.abs(noise) / 100})`;
                    ctx.fillRect(x, y, 2, 2);
                }
            }
            break;
        }
        case 'concrete': {
            // Concrete speckle
            for (let i = 0; i < 3000; i++) {
                const x = Math.random() * size;
                const y = Math.random() * size;
                const r = Math.random() * 2;
                ctx.fillStyle = `rgba(${Math.random() > 0.5 ? 180 : 80},${Math.random() > 0.5 ? 180 : 80},${Math.random() > 0.5 ? 180 : 80},${0.05 + Math.random() * 0.08})`;
                ctx.beginPath();
                ctx.arc(x, y, r, 0, Math.PI * 2);
                ctx.fill();
            }
            break;
        }
        case 'cement':
        default: {
            // Subtle cement surface noise
            for (let i = 0; i < 2000; i++) {
                const x = Math.random() * size;
                const y = Math.random() * size;
                ctx.fillStyle = `rgba(${Math.random() > 0.5 ? 200 : 100},${Math.random() > 0.5 ? 190 : 100},${Math.random() > 0.5 ? 180 : 100},${0.03 + Math.random() * 0.05})`;
                ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
            }
            break;
        }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    return texture;
};

// ─── Room floor + walls (supports all shapes) ────────────────
const Room = ({ roomData, is3D, isWalkMode, showCeiling, darkMode }) => {
    const { height, wallColor, floorColor, floorMaterial } = roomData;

    const roomShape = useMemo(() => buildRoomShape(roomData), [roomData]);
    const floorGeometry = useMemo(() => new THREE.ShapeGeometry(roomShape), [roomShape]);
    const edgesGeometry = useMemo(() => new THREE.EdgesGeometry(floorGeometry), [floorGeometry]);
    const wallSegments = useMemo(() => getWallSegments(roomShape), [roomShape]);

    // Generate procedural floor texture based on material type
    const floorTexture = useMemo(
        () => generateFloorTexture(floorMaterial || 'cement', floorColor || '#cccccc'),
        [floorMaterial, floorColor]
    );

    // Material roughness / metalness per floor type
    const floorMatProps = useMemo(() => {
        switch (floorMaterial) {
            case 'tiles':   return { roughness: 0.3, metalness: 0.05 };
            case 'wood':    return { roughness: 0.6, metalness: 0.0 };
            case 'marble':  return { roughness: 0.15, metalness: 0.05 };
            case 'carpet':  return { roughness: 0.95, metalness: 0.0 };
            case 'concrete': return { roughness: 0.85, metalness: 0.0 };
            case 'cement':
            default:        return { roughness: 0.75, metalness: 0.0 };
        }
    }, [floorMaterial]);

    return (
        <group>
            {/* Floor — ShapeGeometry lies in XY, rotate to XZ plane */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, is3D ? 0 : -0.01, 0]} receiveShadow={is3D}>
                <primitive attach="geometry" object={floorGeometry} />
                {is3D ? (
                    <meshStandardMaterial
                        map={floorTexture}
                        color={floorColor}
                        side={THREE.DoubleSide}
                        roughness={floorMatProps.roughness}
                        metalness={floorMatProps.metalness}
                    />
                ) : (
                    <meshBasicMaterial color={darkMode ? "#111111" : "#ffffff"} side={THREE.DoubleSide} />
                )}
            </mesh>

            {/* Floor border / outline */}
            <lineSegments position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <primitive attach="geometry" object={edgesGeometry} />
                <lineBasicMaterial color={is3D ? "#888888" : (darkMode ? "#ffffff" : "#000000")} linewidth={is3D ? 1 : 2} />
            </lineSegments>

            {/* Room Dimensions (2D Blueprint) */}
            {!is3D && wallSegments.map((seg, i) => {
                const [a, b] = seg;
                const ax = a.x, az = -a.y;
                const bx = b.x, bz = -b.y;
                
                const cx = (ax + bx) / 2;
                const cz = (az + bz) / 2;
                const length = Math.sqrt((bx - ax) ** 2 + (bz - az) ** 2);
                const angle = Math.atan2(bz - az, bx - ax);

                // Calculate a normal vector that always points AWAY from the room's center (0,0)
                // The vector from center to the midpoint of the wall segment is (cx, cz)
                let nx = Math.cos(angle - Math.PI / 2);
                let nz = Math.sin(angle - Math.PI / 2);
                
                // If dot product with (cx, cz) is negative, flip the normal
                if (nx * cx + nz * cz < 0) {
                    nx = -nx;
                    nz = -nz;
                }

                const textOffset = 1.2;
                const lineOffset = 0.9;
                
                const textX = cx + nx * textOffset;
                const textZ = cz + nz * textOffset;

                const linePA = [ax + nx * lineOffset, 0.02, az + nz * lineOffset];
                const linePB = [bx + nx * lineOffset, 0.02, bz + nz * lineOffset];

                // small ticks at the ends
                const tickA1 = [ax + nx * (lineOffset - 0.1), 0.02, az + nz * (lineOffset - 0.1)];
                const tickA2 = [ax + nx * (lineOffset + 0.1), 0.02, az + nz * (lineOffset + 0.1)];
                const tickB1 = [bx + nx * (lineOffset - 0.1), 0.02, bz + nz * (lineOffset - 0.1)];
                const tickB2 = [bx + nx * (lineOffset + 0.1), 0.02, bz + nz * (lineOffset + 0.1)];

                // Calculate the text rotation so it aligns with the wall and reads upright
                let textRot = Math.atan2(nz, nx) + Math.PI / 2;
                // keep text upright
                if (textRot > Math.PI / 2 || textRot < -Math.PI / 2) {
                    textRot += Math.PI;
                }

                return (
                    <group key={`dim-${i}`}>
                        <Text
                            position={[textX, 0.02, textZ]}
                            rotation={[-Math.PI / 2, 0, textRot]}
                            fontSize={0.4}
                            color={darkMode ? "#aaaaaa" : "#333333"}
                            anchorX="center"
                            anchorY="middle"
                        >
                            {`${length.toFixed(2)}m`}
                        </Text>
                        <Line points={[linePA, linePB]} color={darkMode ? "#777777" : "#888888"} lineWidth={1} />
                        <Line points={[tickA1, tickA2]} color={darkMode ? "#777777" : "#888888"} lineWidth={1} />
                        <Line points={[tickB1, tickB2]} color={darkMode ? "#777777" : "#888888"} lineWidth={1} />
                    </group>
                );
            })}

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
                            opacity={isWalkMode ? 0.95 : 0.45}
                        />
                    </mesh>
                );
            })}

            {/* Ceiling (controlled by showCeiling toggle, always in walk mode) */}
            {(showCeiling || isWalkMode) && is3D && (
                <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, height, 0]}>
                    <primitive attach="geometry" object={floorGeometry} />
                    <meshStandardMaterial color={wallColor} side={THREE.DoubleSide} transparent opacity={isWalkMode ? 0.35 : 0.25} />
                </mesh>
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

// ─── Inner helper: gives parent access to the WebGL context ──
const CanvasCaptureHelper = ({ captureRef }) => {
    const { gl } = useThree();
    useImperativeHandle(captureRef, () => ({
        captureCanvas: () => gl.domElement,
    }));
    return null;
};

// ─── Main Canvas Component ───────────────────────────────────
const RoomCanvas = forwardRef(({ roomData, furnitureItems, selectedId, onSelectItem, onUpdateItemPosition, viewMode, collisions, darkMode, onExitWalk, onWalkLockChange, showCeiling, lightConfig }, ref) => {
    const is3D = viewMode !== '2d';
    const isWalkMode = viewMode === 'walk';

    const [isDragging, setIsDragging] = useState(false);
    const [dragId, setDragId] = useState(null);

    const handlePointerDown = (e, itemId) => {
        if (isWalkMode) return; // No dragging in walk mode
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
            onPointerMissed={isWalkMode ? undefined : () => onSelectItem(null)}
            style={{ background: is3D ? (darkMode ? '#1a1a1a' : '#d9d5cf') : (darkMode ? '#1a1a1a' : '#ffffff') }}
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

            {/* 3D camera (perspective, angled) — orbit mode only */}
            {is3D && !isWalkMode && (
                <PerspectiveCamera
                    makeDefault
                    position={[cameraDistance, cameraDistance * 0.8, cameraDistance]}
                    fov={50}
                />
            )}

            {/* Walk mode camera — spawns at room centre, eye height */}
            {isWalkMode && (
                <PerspectiveCamera
                    makeDefault
                    position={[0, 1.6, 0]}
                    fov={75}
                />
            )}

            {/* 2D mode controls (zoom and pan only) */}
            {!is3D && <OrbitControls makeDefault enablePan enableRotate={false} enabled={!isDragging} target={[0, 0, 0]} />}

            {/* 3D mode controls */}
            {is3D && !isWalkMode && <OrbitControls makeDefault enablePan enabled={!isDragging} target={[0, 0, 0]} />}

            {/* First-person controls (walk mode only) */}
            {isWalkMode && (
                <FirstPersonControls
                    roomData={roomData}
                    furnitureItems={furnitureItems}
                    onExit={onExitWalk}
                    onLockChange={onWalkLockChange}
                />
            )}

            {/* Lighting — configurable sunlight */}
            {is3D && (() => {
                const cfg = lightConfig || { direction: 45, elevation: 55, intensity: 1.0, color: '#ffffff', ambient: 0.5 };
                const dist = Math.max(roomData.length, roomData.width) * 1.5;
                const dirRad = (cfg.direction * Math.PI) / 180;
                const elevRad = (cfg.elevation * Math.PI) / 180;
                const sunX = dist * Math.sin(dirRad) * Math.cos(elevRad);
                const sunY = dist * Math.sin(elevRad);
                const sunZ = dist * Math.cos(dirRad) * Math.cos(elevRad);
                const ambInt = isWalkMode ? cfg.ambient * 1.3 : darkMode ? cfg.ambient * 0.7 : cfg.ambient;
                const sunInt = isWalkMode ? cfg.intensity * 1.1 : darkMode ? cfg.intensity * 0.8 : cfg.intensity;
                const shadowSize = Math.max(roomData.length, roomData.width) * 1.5;
                return (
                    <>
                        <ambientLight intensity={ambInt} color={cfg.color} />
                        <directionalLight
                            position={[sunX, sunY, sunZ]}
                            intensity={sunInt}
                            color={cfg.color}
                            castShadow
                            shadow-mapSize-width={2048}
                            shadow-mapSize-height={2048}
                            shadow-camera-left={-shadowSize}
                            shadow-camera-right={shadowSize}
                            shadow-camera-top={shadowSize}
                            shadow-camera-bottom={-shadowSize}
                            shadow-camera-near={0.5}
                            shadow-camera-far={dist * 3}
                            shadow-bias={-0.0005}
                        />
                        <directionalLight
                            position={[-sunX, sunY * 0.5, -sunZ]}
                            intensity={sunInt * 0.2}
                            color="#b0c4de"
                        />
                    </>
                );
            })()}

            {/* Room */}
            <Room roomData={roomData} is3D={is3D} isWalkMode={isWalkMode} showCeiling={showCeiling} darkMode={darkMode} />

            {/* Grid (2D mode only) */}
            {!is3D && (
                <Grid
                    position={[0, 0.005, 0]}
                    args={[roomData.length, roomData.width]}
                    cellSize={1}
                    cellThickness={0.9}
                    cellColor={darkMode ? '#5f5f5f' : '#b3ada5'}
                    sectionSize={5}
                    sectionThickness={1.6}
                    sectionColor={darkMode ? '#9a9a9a' : '#6f6a63'}
                    infiniteGrid={false}
                    fadeStrength={0}
                />
            )}

            {/* Furniture items */}
            {furnitureItems.map((item) => (
                <FurnitureMesh
                    key={item.id}
                    item={item}
                    isSelected={!isWalkMode && selectedId === item.id}
                    colliding={!isWalkMode && collisions.has(item.id)}
                    is3D={is3D}
                    isWalkMode={isWalkMode}
                    darkMode={darkMode}
                    onClick={() => onSelectItem(item.id)}
                    onPointerDown={(e) => handlePointerDown(e, item.id)}
                />
            ))}

            {/* Invisible drag plane (disabled in walk mode) */}
            {!isWalkMode && (
                <DragPlane
                    isDragging={isDragging}
                    onDrag={handleDrag}
                    onDragEnd={handleDragEnd}
                />
            )}
        </Canvas>
    );
});

export default RoomCanvas;
