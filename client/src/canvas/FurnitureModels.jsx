import { useMemo } from 'react';
import * as THREE from 'three';

// ─── Procedural Texture Generator ──────────────────────────────
const textureCache = {};
const getProceduralTexture = (type) => {
    if (typeof document === 'undefined') return null; // Safety for SSR
    if (textureCache[type]) return textureCache[type];

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#808080'; // Neutral bump/roughness base
    ctx.fillRect(0, 0, 512, 512);

    if (type === 'wood_bump') {
        // Wood grain
        const imgData = ctx.getImageData(0, 0, 512, 512);
        const data = imgData.data;
        for (let y = 0; y < 512; y++) {
            for (let x = 0; x < 512; x++) {
                const noise = Math.random() * 15;
                const grain = Math.sin(x * 0.05 + Math.sin(y * 0.02) * 15) * 15 + noise;
                const v = Math.max(0, Math.min(255, 128 + grain));
                const i = (y * 512 + x) * 4;
                data[i] = data[i + 1] = data[i + 2] = v;
                data[i + 3] = 255;
            }
        }
        ctx.putImageData(imgData, 0, 0);
    } else if (type === 'leather_bump') {
        // Leather cellular noise approximation
        for (let y = 0; y < 512; y += 4) {
            for (let x = 0; x < 512; x += 4) {
                const v = Math.floor(128 + (Math.random() * 60 - 30));
                ctx.fillStyle = `rgb(${v},${v},${v})`;
                ctx.fillRect(x, y, 4, 4);
            }
        }
    } else if (type === 'fabric_bump') {
        // Fabric crosshatch weave
        ctx.strokeStyle = '#606060';
        ctx.lineWidth = 2;
        for (let i = 0; i < 512; i += 4) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
        }
    } else if (type === 'metal_roughness') {
        // Brushed metal
        ctx.fillStyle = '#606060';
        ctx.fillRect(0, 0, 512, 512);
        ctx.fillStyle = '#A0A0A0';
        for (let i = 0; i < 1500; i++) {
            ctx.fillRect(Math.random() * 512, Math.random() * 512, Math.random() * 50 + 20, 1);
        }
    } else if (type === 'concrete_bump') {
        // Concrete porous noise
        for (let i = 0; i < 30000; i++) {
            const v = Math.random() > 0.5 ? 90 : 170;
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
        }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    
    if (type === 'wood_bump') texture.repeat.set(1, 3);
    if (type === 'fabric_bump') texture.repeat.set(10, 10);
    if (type === 'leather_bump') texture.repeat.set(4, 4);

    textureCache[type] = texture;
    return texture;
};

// ─── Material PBR properties based on material type ──────────
const getMaterialProps = (material, color) => {
    const base = { color };

    switch (material) {
        case 'wood':
            return { ...base, metalness: 0.1, roughness: 0.6, clearcoat: 0.2, bumpMap: getProceduralTexture('wood_bump'), bumpScale: 0.005 };
        case 'metal':
            return { ...base, metalness: 0.9, roughness: 0.2, roughnessMap: getProceduralTexture('metal_roughness') };
        case 'glass':
            return { ...base, metalness: 0.1, roughness: 0.05, transmission: 0.9, transparent: true, opacity: 1, ior: 1.5, thickness: 0.5 };
        case 'fabric':
            return { ...base, metalness: 0, roughness: 1.0, sheen: 1.0, sheenRoughness: 0.5, sheenColor: '#ffffff', bumpMap: getProceduralTexture('fabric_bump'), bumpScale: 0.01 };
        case 'leather':
            return { ...base, metalness: 0.1, roughness: 0.5, clearcoat: 0.1, bumpMap: getProceduralTexture('leather_bump'), bumpScale: 0.015 };
        case 'marble':
            return { ...base, metalness: 0.1, roughness: 0.1, clearcoat: 1.0, clearcoatRoughness: 0.1 };
        case 'plastic':
            return { ...base, metalness: 0.0, roughness: 0.2, clearcoat: 0.5 };
        case 'concrete':
            return { ...base, metalness: 0, roughness: 0.9, bumpMap: getProceduralTexture('concrete_bump'), bumpScale: 0.02 };
        default:
            return { ...base, metalness: 0.05, roughness: 0.7 };
    }
};

// Helper: darker shade for accents
const darken = (hex, amt = 40) => {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
    const n = parseInt(c, 16);
    const r = Math.max(0, (n >> 16) - amt);
    const g = Math.max(0, ((n >> 8) & 0xFF) - amt);
    const b = Math.max(0, (n & 0xFF) - amt);
    return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, '0')}`;
};

const lighten = (hex, amt = 40) => {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
    const n = parseInt(c, 16);
    const r = Math.min(255, (n >> 16) + amt);
    const g = Math.min(255, ((n >> 8) & 0xFF) + amt);
    const b = Math.min(255, (n & 0xFF) + amt);
    return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, '0')}`;
};

// ─── Table models ────────────────────────────────────────────
const DiningTable = ({ w, h, d, matProps, legColor }) => {
    const topH = 0.06;
    const legW = 0.08;
    const legH = h - topH;
    const inset = 0.12;
    return (
        <group>
            {/* Tabletop */}
            <mesh position={[0, h - topH / 2, 0]} castShadow>
                <boxGeometry args={[w, topH, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Four legs */}
            {[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx, sz], i) => (
                <mesh key={i} position={[sx * (w/2 - inset), legH/2, sz * (d/2 - inset)]} castShadow>
                    <boxGeometry args={[legW, legH, legW]} />
                    <meshPhysicalMaterial {...getMaterialProps(matProps._mat, legColor)} />
                </mesh>
            ))}
        </group>
    );
};

const CoffeeTable = ({ w, h, d, matProps, legColor }) => {
    const topH = 0.05;
    const shelfH = 0.03;
    const legW = 0.06;
    const legH = h - topH;
    const inset = 0.1;
    return (
        <group>
            <mesh position={[0, h - topH / 2, 0]} castShadow>
                <boxGeometry args={[w, topH, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Lower shelf */}
            <mesh position={[0, h * 0.3, 0]} castShadow>
                <boxGeometry args={[w * 0.85, shelfH, d * 0.85]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx, sz], i) => (
                <mesh key={i} position={[sx * (w/2 - inset), legH/2, sz * (d/2 - inset)]} castShadow>
                    <boxGeometry args={[legW, legH, legW]} />
                    <meshPhysicalMaterial {...getMaterialProps(matProps._mat, legColor)} />
                </mesh>
            ))}
        </group>
    );
};

const RoundTable = ({ w, h, matProps, legColor }) => {
    const topH = 0.06;
    const legH = h - topH;
    return (
        <group>
            <mesh position={[0, h - topH / 2, 0]} castShadow>
                <cylinderGeometry args={[w / 2, w / 2, topH, 32]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Center pedestal leg */}
            <mesh position={[0, legH / 2, 0]} castShadow>
                <cylinderGeometry args={[0.06, 0.1, legH, 16]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, legColor)} />
            </mesh>
            {/* Base */}
            <mesh position={[0, 0.03, 0]} castShadow>
                <cylinderGeometry args={[w * 0.35, w * 0.35, 0.05, 32]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, legColor)} />
            </mesh>
        </group>
    );
};

const SideTable = ({ w, h, matProps, legColor }) => {
    const topH = 0.04;
    const legH = h - topH;
    return (
        <group>
            <mesh position={[0, h - topH / 2, 0]} castShadow>
                <cylinderGeometry args={[w / 2, w / 2, topH, 24]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            <mesh position={[0, legH / 2, 0]} castShadow>
                <cylinderGeometry args={[0.04, 0.08, legH, 12]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, legColor)} />
            </mesh>
            <mesh position={[0, 0.025, 0]} castShadow>
                <cylinderGeometry args={[w * 0.3, w * 0.3, 0.04, 24]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, legColor)} />
            </mesh>
        </group>
    );
};

// ─── Chair models ────────────────────────────────────────────
const DiningChair = ({ w, h, d, matProps, legColor }) => {
    const seatH = 0.06;
    const seatY = h * 0.45;
    const backH = h - seatY - seatH;
    const legW = 0.05;
    const inset = 0.06;
    return (
        <group>
            {/* Seat */}
            <mesh position={[0, seatY + seatH / 2, 0]} castShadow>
                <boxGeometry args={[w, seatH, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Backrest */}
            <mesh position={[0, seatY + seatH + backH / 2, -d / 2 + 0.03]} castShadow>
                <boxGeometry args={[w - 0.04, backH, 0.05]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Four legs */}
            {[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx, sz], i) => (
                <mesh key={i} position={[sx * (w/2 - inset), seatY / 2, sz * (d/2 - inset)]} castShadow>
                    <boxGeometry args={[legW, seatY, legW]} />
                    <meshPhysicalMaterial {...getMaterialProps(matProps._mat, legColor)} />
                </mesh>
            ))}
        </group>
    );
};

const OfficeChair = ({ w, h, d, matProps, legColor }) => {
    const seatH = 0.08;
    const seatY = h * 0.42;
    const backH = h - seatY - seatH;
    return (
        <group>
            {/* Seat — slightly rounded */}
            <mesh position={[0, seatY + seatH / 2, 0]} castShadow>
                <boxGeometry args={[w, seatH, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Backrest — curved look */}
            <mesh position={[0, seatY + seatH + backH / 2, -d / 2 + 0.04]} castShadow>
                <boxGeometry args={[w * 0.9, backH, 0.06]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Center pole */}
            <mesh position={[0, seatY / 2, 0]} castShadow>
                <cylinderGeometry args={[0.04, 0.04, seatY, 12]} />
                <meshPhysicalMaterial {...getMaterialProps('metal', '#444')} />
            </mesh>
            {/* Star base — 5 legs */}
            {[0, 1, 2, 3, 4].map((i) => {
                const angle = (i * Math.PI * 2) / 5;
                const r = w * 0.45;
                return (
                    <mesh key={i} position={[Math.cos(angle) * r / 2, 0.03, Math.sin(angle) * r / 2]}
                        rotation={[0, -angle, Math.PI / 2]} castShadow>
                        <cylinderGeometry args={[0.02, 0.02, r, 8]} />
                        <meshPhysicalMaterial {...getMaterialProps('metal', '#555')} />
                    </mesh>
                );
            })}
            {/* Wheels */}
            {[0, 1, 2, 3, 4].map((i) => {
                const angle = (i * Math.PI * 2) / 5;
                const r = w * 0.45;
                return (
                    <mesh key={`w${i}`} position={[Math.cos(angle) * r, 0.03, Math.sin(angle) * r]} castShadow>
                        <sphereGeometry args={[0.03, 12, 12]} />
                        <meshPhysicalMaterial {...getMaterialProps('plastic', '#222')} />
                    </mesh>
                );
            })}
        </group>
    );
};

const Armchair = ({ w, h, d, matProps }) => {
    const seatH = 0.12;
    const seatY = h * 0.35;
    const backH = h - seatY - seatH;
    const armH = backH * 0.5;
    const armW = 0.1;
    return (
        <group>
            {/* Seat cushion */}
            <mesh position={[0, seatY + seatH / 2, 0.03]} castShadow>
                <boxGeometry args={[w - armW * 2, seatH, d - 0.1]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Back cushion */}
            <mesh position={[0, seatY + seatH + backH / 2, -d / 2 + 0.08]} castShadow>
                <boxGeometry args={[w - armW * 2 - 0.04, backH, 0.12]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Left arm */}
            <mesh position={[-w / 2 + armW / 2, seatY + seatH + armH / 2, 0]} castShadow>
                <boxGeometry args={[armW, armH, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Right arm */}
            <mesh position={[w / 2 - armW / 2, seatY + seatH + armH / 2, 0]} castShadow>
                <boxGeometry args={[armW, armH, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Base */}
            <mesh position={[0, seatY / 2, 0]} castShadow>
                <boxGeometry args={[w, seatY, d]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, darken(matProps.color, 25))} />
            </mesh>
        </group>
    );
};

// ─── Sofa models ─────────────────────────────────────────────
const ModernSofa = ({ w, h, d, matProps }) => {
    const baseH = h * 0.35;
    const cushH = h * 0.25;
    const backH = h * 0.4;
    const armW = 0.12;
    return (
        <group>
            {/* Base frame */}
            <mesh position={[0, baseH / 2, 0]} castShadow>
                <boxGeometry args={[w, baseH, d]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, darken(matProps.color, 20))} />
            </mesh>
            {/* Seat cushions (2) */}
            {[-1, 1].map((sx, i) => (
                <mesh key={i} position={[sx * w * 0.23, baseH + cushH / 2, 0.05]} castShadow>
                    <boxGeometry args={[w * 0.44, cushH, d * 0.85]} />
                    <meshPhysicalMaterial {...matProps} />
                </mesh>
            ))}
            {/* Back cushions (2) */}
            {[-1, 1].map((sx, i) => (
                <mesh key={`b${i}`} position={[sx * w * 0.23, baseH + cushH + backH / 2, -d / 2 + 0.12]} castShadow>
                    <boxGeometry args={[w * 0.43, backH, 0.18]} />
                    <meshPhysicalMaterial {...matProps} />
                </mesh>
            ))}
            {/* Left arm */}
            <mesh position={[-w / 2 + armW / 2, baseH + cushH / 2, 0]} castShadow>
                <boxGeometry args={[armW, cushH + backH * 0.5, d]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, darken(matProps.color, 15))} />
            </mesh>
            {/* Right arm */}
            <mesh position={[w / 2 - armW / 2, baseH + cushH / 2, 0]} castShadow>
                <boxGeometry args={[armW, cushH + backH * 0.5, d]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, darken(matProps.color, 15))} />
            </mesh>
        </group>
    );
};

const LShapedSofa = ({ w, h, d, matProps }) => {
    const baseH = h * 0.35;
    const cushH = h * 0.25;
    const backH = h * 0.4;
    const mainW = w * 0.65;
    const sideD = d * 0.55;
    return (
        <group>
            {/* Main section base */}
            <mesh position={[-w / 2 + mainW / 2, baseH / 2, d / 2 - sideD / 2]} castShadow>
                <boxGeometry args={[mainW, baseH, sideD]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, darken(matProps.color, 20))} />
            </mesh>
            {/* Main seat cushion */}
            <mesh position={[-w / 2 + mainW / 2, baseH + cushH / 2, d / 2 - sideD / 2]} castShadow>
                <boxGeometry args={[mainW - 0.1, cushH, sideD - 0.1]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Main back */}
            <mesh position={[-w / 2 + mainW / 2, baseH + cushH + backH / 2, d / 2 - sideD + 0.08]} castShadow>
                <boxGeometry args={[mainW - 0.05, backH, 0.14]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* L extension base */}
            <mesh position={[w / 2 - (w - mainW) / 2, baseH / 2, 0]} castShadow>
                <boxGeometry args={[w - mainW + 0.1, baseH, d]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, darken(matProps.color, 20))} />
            </mesh>
            {/* L extension cushion */}
            <mesh position={[w / 2 - (w - mainW) / 2, baseH + cushH / 2, 0]} castShadow>
                <boxGeometry args={[w - mainW, cushH, d - 0.1]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* L back */}
            <mesh position={[w / 2 - 0.08, baseH + cushH + backH / 2, 0]} castShadow>
                <boxGeometry args={[0.14, backH, d - 0.05]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
        </group>
    );
};

const Loveseat = ({ w, h, d, matProps }) => {
    const baseH = h * 0.35;
    const cushH = h * 0.28;
    const backH = h * 0.37;
    const armW = 0.1;
    return (
        <group>
            <mesh position={[0, baseH / 2, 0]} castShadow>
                <boxGeometry args={[w, baseH, d]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, darken(matProps.color, 20))} />
            </mesh>
            {/* Single wide cushion */}
            <mesh position={[0, baseH + cushH / 2, 0.03]} castShadow>
                <boxGeometry args={[w - armW * 2 - 0.04, cushH, d * 0.85]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Back */}
            <mesh position={[0, baseH + cushH + backH / 2, -d / 2 + 0.1]} castShadow>
                <boxGeometry args={[w - armW * 2 - 0.06, backH, 0.15]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Arms */}
            {[-1, 1].map((sx, i) => (
                <mesh key={i} position={[sx * (w / 2 - armW / 2), baseH + cushH * 0.6, 0]} castShadow>
                    <boxGeometry args={[armW, cushH + backH * 0.4, d]} />
                    <meshPhysicalMaterial {...getMaterialProps(matProps._mat, darken(matProps.color, 15))} />
                </mesh>
            ))}
        </group>
    );
};

// ─── Lighting models ─────────────────────────────────────────
const FloorLamp = ({ w, h, matProps }) => {
    return (
        <group>
            {/* Base */}
            <mesh position={[0, 0.02, 0]} castShadow>
                <cylinderGeometry args={[w * 0.4, w * 0.45, 0.04, 24]} />
                <meshPhysicalMaterial {...getMaterialProps('metal', '#555')} />
            </mesh>
            {/* Pole */}
            <mesh position={[0, h * 0.5, 0]} castShadow>
                <cylinderGeometry args={[0.02, 0.02, h * 0.85, 12]} />
                <meshPhysicalMaterial {...getMaterialProps('metal', '#666')} />
            </mesh>
            {/* Shade (top) */}
            <mesh position={[0, h * 0.88, 0]} castShadow>
                <cylinderGeometry args={[w * 0.15, w * 0.45, h * 0.2, 24, 1, true]} />
                <meshPhysicalMaterial {...matProps} side={THREE.DoubleSide} />
            </mesh>
            {/* Light glow */}
            <pointLight position={[0, h * 0.85, 0]} intensity={0.5} color="#FFF8DC" distance={4} />
        </group>
    );
};

const TableLamp = ({ w, h, matProps }) => {
    return (
        <group>
            <mesh position={[0, 0.02, 0]} castShadow>
                <cylinderGeometry args={[w * 0.3, w * 0.35, 0.03, 20]} />
                <meshPhysicalMaterial {...getMaterialProps('metal', '#888')} />
            </mesh>
            <mesh position={[0, h * 0.35, 0]} castShadow>
                <cylinderGeometry args={[0.015, 0.015, h * 0.55, 8]} />
                <meshPhysicalMaterial {...getMaterialProps('metal', '#999')} />
            </mesh>
            {/* Shade */}
            <mesh position={[0, h * 0.72, 0]} castShadow>
                <cylinderGeometry args={[w * 0.12, w * 0.4, h * 0.35, 20, 1, true]} />
                <meshPhysicalMaterial {...matProps} side={THREE.DoubleSide} />
            </mesh>
            <pointLight position={[0, h * 0.65, 0]} intensity={0.3} color="#FFF8DC" distance={3} />
        </group>
    );
};

const PendantLight = ({ w, h, matProps }) => {
    return (
        <group>
            {/* Cord */}
            <mesh position={[0, h * 0.7, 0]}>
                <cylinderGeometry args={[0.005, 0.005, h * 0.4, 6]} />
                <meshPhysicalMaterial color="#333" />
            </mesh>
            {/* Shade — globe */}
            <mesh position={[0, h * 0.35, 0]} castShadow>
                <sphereGeometry args={[w / 2, 24, 24]} />
                <meshPhysicalMaterial {...matProps} transparent opacity={0.6} />
            </mesh>
            <pointLight position={[0, h * 0.35, 0]} intensity={0.6} color="#FFF8DC" distance={5} />
        </group>
    );
};

// ─── Storage models ──────────────────────────────────────────
const Bookshelf = ({ w, h, d, matProps }) => {
    const shelfCount = 4;
    const shelfH = 0.03;
    const sideW = 0.04;
    return (
        <group>
            {/* Left side panel */}
            <mesh position={[-w / 2 + sideW / 2, h / 2, 0]} castShadow>
                <boxGeometry args={[sideW, h, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Right side panel */}
            <mesh position={[w / 2 - sideW / 2, h / 2, 0]} castShadow>
                <boxGeometry args={[sideW, h, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Back panel */}
            <mesh position={[0, h / 2, -d / 2 + 0.015]} castShadow>
                <boxGeometry args={[w - sideW * 2, h, 0.02]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, darken(matProps.color, 15))} />
            </mesh>
            {/* Shelves */}
            {Array.from({ length: shelfCount + 1 }).map((_, i) => (
                <mesh key={i} position={[0, (i * h) / shelfCount, 0]} castShadow>
                    <boxGeometry args={[w - sideW * 2, shelfH, d]} />
                    <meshPhysicalMaterial {...matProps} />
                </mesh>
            ))}
        </group>
    );
};

const TVUnit = ({ w, h, d, matProps }) => {
    const topH = 0.04;
    const drawerH = h * 0.4;
    return (
        <group>
            {/* Top surface */}
            <mesh position={[0, h - topH / 2, 0]} castShadow>
                <boxGeometry args={[w, topH, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Main body */}
            <mesh position={[0, (h - topH) / 2, 0]} castShadow>
                <boxGeometry args={[w, h - topH, d - 0.02]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, darken(matProps.color, 10))} />
            </mesh>
            {/* Drawer lines */}
            {[-1, 0, 1].map((sx, i) => (
                <mesh key={i} position={[sx * w * 0.3, h * 0.35, d / 2 + 0.001]} castShadow>
                    <boxGeometry args={[w * 0.28, drawerH, 0.005]} />
                    <meshPhysicalMaterial {...getMaterialProps(matProps._mat, lighten(matProps.color, 15))} />
                </mesh>
            ))}
            {/* Small legs */}
            {[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx, sz], i) => (
                <mesh key={`l${i}`} position={[sx * (w/2 - 0.08), 0.04, sz * (d/2 - 0.06)]} castShadow>
                    <boxGeometry args={[0.04, 0.08, 0.04]} />
                    <meshPhysicalMaterial {...getMaterialProps('metal', '#444')} />
                </mesh>
            ))}
        </group>
    );
};

const Cabinet = ({ w, h, d, matProps }) => {
    const topH = 0.04;
    return (
        <group>
            {/* Main body */}
            <mesh position={[0, h / 2, 0]} castShadow>
                <boxGeometry args={[w, h, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Door lines */}
            {[-1, 1].map((sx, i) => (
                <mesh key={i} position={[sx * w * 0.24, h / 2, d / 2 + 0.002]} castShadow>
                    <boxGeometry args={[w * 0.46, h - 0.08, 0.005]} />
                    <meshPhysicalMaterial {...getMaterialProps(matProps._mat, lighten(matProps.color, 10))} />
                </mesh>
            ))}
            {/* Door handles */}
            {[-1, 1].map((sx, i) => (
                <mesh key={`h${i}`} position={[sx * 0.06, h * 0.5, d / 2 + 0.02]} castShadow>
                    <boxGeometry args={[0.02, 0.1, 0.02]} />
                    <meshPhysicalMaterial {...getMaterialProps('metal', '#aaa')} />
                </mesh>
            ))}
        </group>
    );
};

// ─── Decor models ────────────────────────────────────────────
const AreaRug = ({ w, d, matProps }) => {
    return (
        <group>
            <mesh position={[0, 0.01, 0]} receiveShadow>
                <boxGeometry args={[w, 0.02, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Border */}
            <mesh position={[0, 0.015, 0]} receiveShadow>
                <boxGeometry args={[w - 0.15, 0.005, d - 0.15]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, darken(matProps.color, 30))} />
            </mesh>
        </group>
    );
};

const LargeFloorPlant = ({ w, h, matProps }) => {
    const potH = h * 0.3;
    const plantH = h * 0.7;
    return (
        <group>
            {/* Pot */}
            <mesh position={[0, potH / 2, 0]} castShadow>
                <cylinderGeometry args={[w * 0.25, w * 0.2, potH, 20]} />
                <meshPhysicalMaterial {...getMaterialProps('concrete', '#555555')} />
            </mesh>
            {/* Soil */}
            <mesh position={[0, potH - 0.01, 0]}>
                <cylinderGeometry args={[w * 0.24, w * 0.24, 0.02, 20]} />
                <meshPhysicalMaterial color="#3a2718" roughness={1} />
            </mesh>
            {/* Stem */}
            <mesh position={[0, potH + plantH * 0.2, 0]}>
                <cylinderGeometry args={[0.02, 0.03, plantH * 0.5, 8]} />
                <meshPhysicalMaterial color="#2E8B57" roughness={0.8} />
            </mesh>
            {/* Large Leaves */}
            {[
                [0, potH + plantH * 0.5, 0, w * 0.4],
                [-w * 0.2, potH + plantH * 0.35, w * 0.15, w * 0.3],
                [w * 0.15, potH + plantH * 0.6, -w * 0.1, w * 0.35],
                [0, potH + plantH * 0.75, w * 0.1, w * 0.25],
            ].map(([x, y, z, r], i) => (
                <mesh key={i} position={[x, y, z]} castShadow>
                    <sphereGeometry args={[r, 24, 24]} />
                    <meshPhysicalMaterial color="#228B22" roughness={0.7} />
                </mesh>
            ))}
        </group>
    );
};

const CactusTree = ({ w, h, matProps }) => {
    const potH = h * 0.2;
    const bodyH = h * 0.7;
    return (
        <group>
            <mesh position={[0, potH / 2, 0]} castShadow>
                <cylinderGeometry args={[w * 0.35, w * 0.3, potH, 20]} />
                <meshPhysicalMaterial color="#D2B48C" roughness={0.9} />
            </mesh>
            <mesh position={[0, potH - 0.01, 0]}>
                <cylinderGeometry args={[w * 0.34, w * 0.34, 0.02, 20]} />
                <meshPhysicalMaterial color="#8B4513" roughness={1} />
            </mesh>
            {/* Main Body */}
            <mesh position={[0, potH + bodyH / 2, 0]} castShadow>
                <capsuleGeometry args={[w * 0.15, bodyH - w * 0.3, 12, 16]} />
                <meshPhysicalMaterial color="#3CB371" roughness={0.8} />
            </mesh>
            {/* Left Arm */}
            <mesh position={[-w * 0.18, potH + bodyH * 0.4, 0]} rotation={[0, 0, Math.PI / 4]} castShadow>
                <capsuleGeometry args={[w * 0.08, bodyH * 0.2, 12, 12]} />
                <meshPhysicalMaterial color="#3CB371" roughness={0.8} />
            </mesh>
            {/* Right Arm */}
            <mesh position={[w * 0.2, potH + bodyH * 0.6, 0]} rotation={[0, 0, -Math.PI / 3]} castShadow>
                <capsuleGeometry args={[w * 0.09, bodyH * 0.25, 12, 12]} />
                <meshPhysicalMaterial color="#3CB371" roughness={0.8} />
            </mesh>
        </group>
    );
};

const DeskPlant = ({ w, h, matProps }) => {
    const potH = h * 0.4;
    return (
        <group>
            <mesh position={[0, potH / 2, 0]} castShadow>
                <cylinderGeometry args={[w * 0.3, w * 0.25, potH, 16]} />
                <meshPhysicalMaterial color="#F5F5DC" roughness={0.4} clearcoat={0.5} />
            </mesh>
            <mesh position={[0, potH + (h - potH) / 2, 0]} castShadow>
                <sphereGeometry args={[w * 0.4, 16, 16]} />
                <meshPhysicalMaterial color="#32CD32" roughness={0.8} />
            </mesh>
        </group>
    );
};

const WallPainting = ({ w, h, d, matProps }) => {
    return (
        <group>
            {/* Frame */}
            <mesh position={[0, h / 2, 0]} castShadow>
                <boxGeometry args={[w, h, d]} />
                <meshPhysicalMaterial {...getMaterialProps('wood', '#3E2723')} />
            </mesh>
            {/* Canvas */}
            <mesh position={[0, h / 2, d / 2 + 0.001]}>
                <planeGeometry args={[w * 0.85, h * 0.85]} />
                <meshPhysicalMaterial color="#FFFFFF" roughness={1} />
            </mesh>
            {/* Abstract Art Shapes */}
            <mesh position={[w * 0.1, h * 0.6, d / 2 + 0.002]}>
                <planeGeometry args={[w * 0.4, h * 0.3]} />
                <meshPhysicalMaterial color="#FF6F61" roughness={0.9} />
            </mesh>
            <mesh position={[-w * 0.15, h * 0.4, d / 2 + 0.002]}>
                <circleGeometry args={[w * 0.2, 32]} />
                <meshPhysicalMaterial color="#6B5B95" roughness={0.9} />
            </mesh>
        </group>
    );
};

const WallMirror = ({ w, h, d, matProps }) => {
    return (
        <group>
            {/* Frame */}
            <mesh position={[0, h / 2, 0]} castShadow>
                <boxGeometry args={[w, h, d]} />
                <meshPhysicalMaterial {...getMaterialProps('metal', '#D4AF37')} />
            </mesh>
            {/* Mirror Surface */}
            <mesh position={[0, h / 2, d / 2 + 0.001]}>
                <planeGeometry args={[w * 0.9, h * 0.9]} />
                <meshPhysicalMaterial color="#f0f0f0" metalness={1} roughness={0} />
            </mesh>
        </group>
    );
};

const FloorMirror = ({ w, h, d, matProps }) => {
    return (
        <group>
            {/* Stand/Frame */}
            <mesh position={[0, h / 2, 0]} castShadow rotation={[Math.PI * 0.05, 0, 0]}>
                <boxGeometry args={[w, h, d]} />
                <meshPhysicalMaterial {...getMaterialProps('wood', '#8B4513')} />
                {/* Mirror Surface inside frame (attached as a child to match rotation) */}
                <mesh position={[0, 0, d / 2 + 0.002]}>
                    <planeGeometry args={[w * 0.85, h * 0.9]} />
                    <meshPhysicalMaterial color="#f0f0f0" metalness={1} roughness={0} />
                </mesh>
            </mesh>
        </group>
    );
};

const TableVase = ({ w, h, matProps }) => {
    return (
        <group>
            <mesh position={[0, h / 2, 0]} castShadow>
                <capsuleGeometry args={[w * 0.4, h - w * 0.8, 24, 24]} />
                <meshPhysicalMaterial {...getMaterialProps('marble', matProps.color)} />
            </mesh>
        </group>
    );
};

const PlantPot = ({ w, h, matProps }) => {
    const potH = h * 0.5;
    return (
        <group>
            <mesh position={[0, potH / 2, 0]} castShadow>
                <cylinderGeometry args={[w * 0.45, w * 0.35, potH, 20]} />
                <meshPhysicalMaterial color="#D2B48C" roughness={0.8} />
            </mesh>
            <mesh position={[0, potH, 0]}>
                <cylinderGeometry args={[w * 0.43, w * 0.43, 0.02, 20]} />
                <meshPhysicalMaterial color="#3a2718" roughness={1} />
            </mesh>
            <mesh position={[0, potH + (h - potH) / 2, 0]} castShadow>
                <sphereGeometry args={[w * 0.5, 12, 12]} />
                <meshPhysicalMaterial color="#228B22" roughness={0.9} />
            </mesh>
        </group>
    );
};

// ─── Bed models ──────────────────────────────────────────────
const BedModel = ({ w, h, d, matProps }) => {
    const frameH = h * 0.25;            // bed frame height
    const legH = h * 0.12;             // short legs
    const mattressH = h * 0.35;        // thick mattress
    const headboardH = h * 0.55;       // headboard above frame
    const headboardThick = 0.08;
    const pillowW = w * 0.35;
    const pillowH = 0.1;
    const pillowD = 0.2;
    const sheetDroop = 0.015;

    const woodColor = darken(matProps.color, 60);
    const mattressColor = matProps.color;
    const pillowColor = lighten(matProps.color, 30);

    return (
        <group>
            {/* ── Four legs ── */}
            {[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx, sz], i) => (
                <mesh key={`leg${i}`} position={[sx * (w/2 - 0.06), legH/2, sz * (d/2 - 0.06)]} castShadow>
                    <boxGeometry args={[0.08, legH, 0.08]} />
                    <meshPhysicalMaterial {...getMaterialProps('wood', woodColor)} />
                </mesh>
            ))}

            {/* ── Side rails (long) ── */}
            {[-1, 1].map((sx, i) => (
                <mesh key={`rail${i}`} position={[sx * (w/2 - 0.03), legH + frameH/2, 0]} castShadow>
                    <boxGeometry args={[0.06, frameH, d - 0.1]} />
                    <meshPhysicalMaterial {...getMaterialProps('wood', woodColor)} />
                </mesh>
            ))}

            {/* ── Cross slats ── */}
            {Array.from({ length: 5 }).map((_, i) => {
                const z = -d/2 + 0.15 + i * ((d - 0.3) / 4);
                return (
                    <mesh key={`slat${i}`} position={[0, legH + frameH * 0.3, z]} castShadow>
                        <boxGeometry args={[w - 0.14, 0.03, 0.08]} />
                        <meshPhysicalMaterial {...getMaterialProps('wood', lighten(woodColor, 15))} />
                    </mesh>
                );
            })}

            {/* ── Mattress ── */}
            <mesh position={[0, legH + frameH + mattressH/2, 0.02]} castShadow>
                <boxGeometry args={[w - 0.1, mattressH, d - 0.15]} />
                <meshPhysicalMaterial {...getMaterialProps('fabric', mattressColor)} />
            </mesh>

            {/* ── Mattress top quilting line ── */}
            <mesh position={[0, legH + frameH + mattressH + 0.005, 0.02]}>
                <boxGeometry args={[w - 0.14, 0.01, d - 0.2]} />
                <meshPhysicalMaterial {...getMaterialProps('fabric', lighten(mattressColor, 8))} />
            </mesh>

            {/* ── Bed sheet / duvet ── */}
            <mesh position={[0, legH + frameH + mattressH + 0.03, d * 0.1]} castShadow>
                <boxGeometry args={[w - 0.08, 0.05, d * 0.65]} />
                <meshPhysicalMaterial {...getMaterialProps('fabric', lighten(mattressColor, 20))} />
            </mesh>
            {/* Sheet droop at foot */}
            <mesh position={[0, legH + frameH + mattressH * 0.5, d/2 - 0.06]} castShadow>
                <boxGeometry args={[w - 0.08, mattressH + 0.06, 0.04]} />
                <meshPhysicalMaterial {...getMaterialProps('fabric', lighten(mattressColor, 20))} />
            </mesh>

            {/* ── Pillows ── */}
            {w > 1.2 ? (
                // Two pillows for double/queen
                [-1, 1].map((sx, i) => (
                    <mesh key={`pillow${i}`} position={[sx * (w * 0.22), legH + frameH + mattressH + pillowH/2 + 0.03, -d/2 + 0.25]} castShadow>
                        <boxGeometry args={[pillowW, pillowH, pillowD]} />
                        <meshPhysicalMaterial {...getMaterialProps('fabric', pillowColor)} />
                    </mesh>
                ))
            ) : (
                // One pillow for single
                <mesh position={[0, legH + frameH + mattressH + pillowH/2 + 0.03, -d/2 + 0.25]} castShadow>
                    <boxGeometry args={[pillowW * 1.4, pillowH, pillowD]} />
                    <meshPhysicalMaterial {...getMaterialProps('fabric', pillowColor)} />
                </mesh>
            )}

            {/* ── Headboard ── */}
            <mesh position={[0, legH + frameH + headboardH/2, -d/2 + headboardThick/2]} castShadow>
                <boxGeometry args={[w, headboardH, headboardThick]} />
                <meshPhysicalMaterial {...getMaterialProps('wood', woodColor)} />
            </mesh>
            {/* Headboard panel inset for detail */}
            <mesh position={[0, legH + frameH + headboardH * 0.55, -d/2 + headboardThick/2 + 0.002]}>
                <boxGeometry args={[w - 0.12, headboardH * 0.6, 0.005]} />
                <meshPhysicalMaterial {...getMaterialProps('wood', lighten(woodColor, 12))} />
            </mesh>

            {/* ── Footboard (shorter) ── */}
            <mesh position={[0, legH + frameH * 0.8, d/2 - 0.04]} castShadow>
                <boxGeometry args={[w, frameH * 1.4, 0.06]} />
                <meshPhysicalMaterial {...getMaterialProps('wood', woodColor)} />
            </mesh>
        </group>
    );
};

// ─── Wardrobe model ──────────────────────────────────────────
const WardrobeModel = ({ w, h, d, matProps }) => {
    const bodyW = 0.03;
    const doorGap = 0.01;
    const handleSize = 0.02;
    const baseH = 0.08;
    const topH = 0.04;
    const innerColor = lighten(matProps.color, 20);
    const trimColor = darken(matProps.color, 25);

    return (
        <group>
            {/* ── Base plinth ── */}
            <mesh position={[0, baseH/2, 0]} castShadow>
                <boxGeometry args={[w, baseH, d]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, trimColor)} />
            </mesh>

            {/* ── Main body (back + sides + top) ── */}
            {/* Back panel */}
            <mesh position={[0, h/2, -d/2 + bodyW/2]} castShadow>
                <boxGeometry args={[w, h - baseH, bodyW]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, darken(matProps.color, 10))} />
            </mesh>
            {/* Left side */}
            <mesh position={[-w/2 + bodyW/2, h/2, 0]} castShadow>
                <boxGeometry args={[bodyW, h - baseH, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Right side */}
            <mesh position={[w/2 - bodyW/2, h/2, 0]} castShadow>
                <boxGeometry args={[bodyW, h - baseH, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>
            {/* Top panel */}
            <mesh position={[0, h - topH/2, 0]} castShadow>
                <boxGeometry args={[w, topH, d]} />
                <meshPhysicalMaterial {...matProps} />
            </mesh>

            {/* ── Internal shelf (visible through slightly opened doors) ── */}
            <mesh position={[0, h * 0.55, -d/2 + bodyW + 0.01]}>
                <boxGeometry args={[w - bodyW * 2 - 0.02, 0.02, d - bodyW - 0.02]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, innerColor)} />
            </mesh>

            {/* ── Doors (two panels) ── */}
            {[-1, 1].map((sx, i) => {
                const doorW = (w - bodyW * 2 - doorGap) / 2;
                return (
                    <group key={`door${i}`}>
                        {/* Door panel */}
                        <mesh position={[sx * (doorW/2 + doorGap/2), h/2, d/2 - 0.015]} castShadow>
                            <boxGeometry args={[doorW, h - baseH - topH, 0.025]} />
                            <meshPhysicalMaterial {...matProps} />
                        </mesh>
                        {/* Door frame inset (decorative rectangle) */}
                        <mesh position={[sx * (doorW/2 + doorGap/2), h * 0.55, d/2 - 0.001]}>
                            <boxGeometry args={[doorW - 0.08, (h - baseH - topH) * 0.7, 0.005]} />
                            <meshPhysicalMaterial {...getMaterialProps(matProps._mat, lighten(matProps.color, 8))} />
                        </mesh>
                        {/* Handle */}
                        <mesh position={[sx * doorGap/2 + sx * 0.02, h * 0.5, d/2 + 0.005]} castShadow>
                            <boxGeometry args={[handleSize, 0.12, handleSize]} />
                            <meshPhysicalMaterial {...getMaterialProps('metal', '#aaa')} />
                        </mesh>
                    </group>
                );
            })}

            {/* ── Crown moulding (top trim) ── */}
            <mesh position={[0, h - topH + 0.005, d/2 - 0.02]} castShadow>
                <boxGeometry args={[w + 0.02, 0.03, 0.04]} />
                <meshPhysicalMaterial {...getMaterialProps(matProps._mat, trimColor)} />
            </mesh>
        </group>
    );
};

// ─── Architecture models ──────────────────────────────────────
const DoorModel = ({ w, h, d, matProps }) => {
    const frameW = 0.05;
    const doorW = w - frameW * 2;
    const doorH = h - frameW;
    return (
        <group>
            {/* Frame */}
            <mesh position={[-w / 2 + frameW / 2, h / 2, 0]} castShadow>
                <boxGeometry args={[frameW, h, d * 1.1]} />
                <meshPhysicalMaterial {...getMaterialProps('wood', darken(matProps.color, 40))} />
            </mesh>
            <mesh position={[w / 2 - frameW / 2, h / 2, 0]} castShadow>
                <boxGeometry args={[frameW, h, d * 1.1]} />
                <meshPhysicalMaterial {...getMaterialProps('wood', darken(matProps.color, 40))} />
            </mesh>
            <mesh position={[0, h - frameW / 2, 0]} castShadow>
                <boxGeometry args={[w, frameW, d * 1.1]} />
                <meshPhysicalMaterial {...getMaterialProps('wood', darken(matProps.color, 40))} />
            </mesh>
            {/* Door Leaf — slightly open (30 deg) */}
            <group position={[-w / 2 + frameW, frameW, 0]} rotation={[0, -Math.PI / 6, 0]}>
                <mesh position={[doorW / 2, doorH / 2, 0]} castShadow>
                    <boxGeometry args={[doorW, doorH, d * 0.8]} />
                    <meshPhysicalMaterial {...matProps} />
                </mesh>
                {/* Handle */}
                <mesh position={[doorW * 0.85, doorH * 0.5, d * 0.5]} castShadow>
                    <boxGeometry args={[0.03, 0.15, 0.03]} />
                    <meshPhysicalMaterial {...getMaterialProps('metal', '#aaa')} />
                </mesh>
            </group>
        </group>
    );
};

const WindowModel = ({ w, h, d, matProps, isTall = false }) => {
    const frameW = 0.06;
    const glassW = w - frameW * 2;
    const glassH = h - frameW * 2;
    return (
        <group>
            {/* Outer Frame */}
            <mesh position={[0, h / 2, 0]} castShadow>
                <boxGeometry args={[w, h, d]} />
                <meshPhysicalMaterial {...getMaterialProps('metal', '#eee')} />
            </mesh>
            {/* Glass Pane */}
            <mesh position={[0, h / 2, 0]}>
                <boxGeometry args={[glassW, glassH, 0.02]} />
                <meshPhysicalMaterial {...getMaterialProps('glass', '#ADD8E6')} />
            </mesh>
            {/* Cross bar (optional for look) */}
            <mesh position={[0, h / 2, 0]}>
                <boxGeometry args={[0.04, glassH, 0.03]} />
                <meshPhysicalMaterial {...getMaterialProps('metal', '#ddd')} />
            </mesh>
            {isTall && (
                <mesh position={[0, h / 2, 0]}>
                    <boxGeometry args={[glassW, 0.04, 0.03]} />
                    <meshPhysicalMaterial {...getMaterialProps('metal', '#ddd')} />
                </mesh>
            )}
            {/* Sill */}
            <mesh position={[0, frameW / 4, d / 2 + 0.02]} castShadow>
                <boxGeometry args={[w + 0.1, 0.04, 0.1]} />
                <meshPhysicalMaterial {...getMaterialProps('marble', '#fff')} />
            </mesh>
        </group>
    );
};

// ─── Main model selector ─────────────────────────────────────
const FurnitureModel = ({ item }) => {
    const w = item.width * item.scale;
    const h = item.height * item.scale;
    const d = item.depth * item.scale;
    const material = item.material || 'wood';
    const color = item.color || '#8B7355';
    const legColor = darken(color, 30);

    const matProps = useMemo(() => ({
        ...getMaterialProps(material, color),
        _mat: material,
    }), [material, color]);

    const name = item.name?.toLowerCase() || '';

    // Match furniture by name to detailed model
    if (name.includes('dining table')) return <DiningTable w={w} h={h} d={d} matProps={matProps} legColor={legColor} />;
    if (name.includes('coffee table')) return <CoffeeTable w={w} h={h} d={d} matProps={matProps} legColor={legColor} />;
    if (name.includes('round table')) return <RoundTable w={w} h={h} matProps={matProps} legColor={legColor} />;
    if (name.includes('side table')) return <SideTable w={w} h={h} matProps={matProps} legColor={legColor} />;
    if (name.includes('office chair')) return <OfficeChair w={w} h={h} d={d} matProps={matProps} legColor={legColor} />;
    if (name.includes('dining chair')) return <DiningChair w={w} h={h} d={d} matProps={matProps} legColor={legColor} />;
    if (name.includes('armchair')) return <Armchair w={w} h={h} d={d} matProps={matProps} />;
    if (name.includes('l-shaped sofa') || name.includes('l shaped sofa')) return <LShapedSofa w={w} h={h} d={d} matProps={matProps} />;
    if (name.includes('modern sofa')) return <ModernSofa w={w} h={h} d={d} matProps={matProps} />;
    if (name.includes('loveseat')) return <Loveseat w={w} h={h} d={d} matProps={matProps} />;
    if (name.includes('floor lamp')) return <FloorLamp w={w} h={h} matProps={matProps} />;
    if (name.includes('table lamp')) return <TableLamp w={w} h={h} matProps={matProps} />;
    if (name.includes('pendant')) return <PendantLight w={w} h={h} matProps={matProps} />;
    if (name.includes('bookshelf')) return <Bookshelf w={w} h={h} d={d} matProps={matProps} />;
    if (name.includes('tv unit') || name.includes('tv stand')) return <TVUnit w={w} h={h} d={d} matProps={matProps} />;
    if (name.includes('cabinet')) return <Cabinet w={w} h={h} d={d} matProps={matProps} />;
    // Beds
    if (name.includes('bed')) return <BedModel w={w} h={h} d={d} matProps={matProps} />;

    // Storage
    if (name.includes('wardrobe')) return <WardrobeModel w={w} h={h} d={d} matProps={matProps} />;

    if (name.includes('rug')) return <AreaRug w={w} d={d} matProps={matProps} />;
    if (name.includes('large floor plant')) return <LargeFloorPlant w={w} h={h} matProps={matProps} />;
    if (name.includes('desk plant')) return <DeskPlant w={w} h={h} matProps={matProps} />;
    if (name.includes('cactus')) return <CactusTree w={w} h={h} matProps={matProps} />;
    if (name.includes('painting')) return <WallPainting w={w} h={h} d={d} matProps={matProps} />;
    if (name.includes('wall mirror')) return <WallMirror w={w} h={h} d={d} matProps={matProps} />;
    if (name.includes('floor mirror')) return <FloorMirror w={w} h={h} d={d} matProps={matProps} />;
    if (name.includes('vase')) return <TableVase w={w} h={h} matProps={matProps} />;
    if (name.includes('plant')) return <PlantPot w={w} h={h} matProps={matProps} />;

    // Architecture
    if (name.includes('door')) return <DoorModel w={w} h={h} d={d} matProps={matProps} />;
    if (name.includes('tall window')) return <WindowModel w={w} h={h} d={d} matProps={matProps} isTall />;
    if (name.includes('window')) return <WindowModel w={w} h={h} d={d} matProps={matProps} />;

    // Fallback — basic box with material properties
    return (
        <mesh castShadow>
            <boxGeometry args={[w, h, d]} />
            <meshPhysicalMaterial {...matProps} />
        </mesh>
    );
};

export default FurnitureModel;
