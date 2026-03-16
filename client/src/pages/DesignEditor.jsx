import { useState, useReducer, useCallback, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import RoomConfigModal from '../components/RoomConfigModal';
import FurnitureCatalog from '../components/FurnitureCatalog';
import TransformPanel from '../components/TransformPanel';
import RoomCanvas from '../canvas/RoomCanvas';
import { createDesign, updateDesign, getDesignById } from '../services/api';
import { exportPNG, exportPDF } from '../utils/exportDesign';
import { buildRoomShape, getWallSegments, getNearestPointOnSegment } from '../utils/roomUtils';
import { LuPlus, LuDownload, LuShoppingCart } from 'react-icons/lu';
import CostModal from '../components/CostModal';

// ─── Generate unique ID ──────────────────────────────────────
let _uid = 0;
const uid = () => `item_${++_uid}_${Date.now()}`;

// ─── Reducer for furniture state (enables undo/redo) ─────────
const furnitureReducer = (state, action) => {
    switch (action.type) {
        case 'ADD': {
            const item = action.payload;
            return [...state, { ...item, id: uid() }];
        }
        case 'UPDATE': {
            const { id, changes } = action.payload;
            return state.map((f) => (f.id === id ? { ...f, ...changes } : f));
        }
        case 'UPDATE_POSITION': {
            const { id, position } = action.payload;
            return state.map((f) =>
                f.id === id ? { ...f, position: { ...f.position, ...position } } : f
            );
        }
        case 'REMOVE':
            return state.filter((f) => f.id !== action.payload);
        case 'LOAD':
            return action.payload;
        default:
            return state;
    }
};

// ─── AABB collision detection ─────────────────────────────────
const checkCollisions = (items) => {
    const colliding = new Set();

    for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
            const a = items[i];
            const b = items[j];

            const aw = (a.width * a.scale) / 2;
            const ad = (a.depth * a.scale) / 2;
            const ah = (a.height * a.scale);
            const bw = (b.width * b.scale) / 2;
            const bd = (b.depth * b.scale) / 2;
            const bh = (b.height * b.scale);

            // XZ plane overlap (2D)
            const overlapX = Math.abs(a.position.x - b.position.x) < aw + bw;
            const overlapZ = Math.abs(a.position.z - b.position.z) < ad + bd;
            
            // Y axis overlap (Height)
            const ayMin = a.position.y || 0;
            const ayMax = ayMin + ah;
            const byMin = b.position.y || 0;
            const byMax = byMin + bh;
            const overlapY = ayMin < byMax && byMin < ayMax;

            if (overlapX && overlapZ && overlapY) {
                // Special check for Architectural items: 
                // Doors should flag if anything is roughly in front (swing area)
                // Windows should flag if anything is blocking the glass at their height.
                
                // Door swing area check (refined)
                if (a.category === 'Architecture' && a.name?.toLowerCase().includes('door')) {
                    const door = a;
                    const other = b;
                    // For doors, check a 0.8m "swing zone" in front of the door
                    // We approximate this by extending the door's depth in the collision check
                    const swingDepth = 0.8;
                    const overlapSwing = Math.abs(door.position.z - other.position.z) < (door.depth * door.scale + swingDepth) / 2 + (other.depth * other.scale) / 2;
                    if (overlapSwing && overlapX && overlapY) {
                        colliding.add(a.id);
                        colliding.add(b.id);
                    }
                } else if (b.category === 'Architecture' && b.name?.toLowerCase().includes('door')) {
                    const door = b;
                    const other = a;
                    const swingDepth = 0.8;
                    const overlapSwing = Math.abs(door.position.z - other.position.z) < (door.depth * door.scale + swingDepth) / 2 + (other.depth * other.scale) / 2;
                    if (overlapSwing && overlapX && overlapY) {
                        colliding.add(a.id);
                        colliding.add(b.id);
                    }
                }

                colliding.add(a.id);
                colliding.add(b.id);
            }
        }
    }

    return colliding;
};

// ─── Profile Dropdown (reused from Dashboard) ─────────────────
const ProfileDropdown = ({ userInitial, user, logout, darkMode, textPrimary, textSecondary }) => {
    const [open, setOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setOpen(!open)}
                className="w-10 h-10 rounded-full bg-[#B87A4B] text-white font-semibold flex items-center justify-center text-sm cursor-pointer hover:bg-[#a56b3f] transition-colors"
            >
                {userInitial}
            </button>
            {open && (
                <div
                    className={`absolute right-0 top-12 w-64 rounded-xl shadow-xl border p-4 z-50 animate-[fadeIn_0.2s_ease-in-out] ${darkMode ? 'bg-[#2a2a2a] border-[#3a3a3a]' : 'bg-white border-[#e8e2da]'
                        }`}
                >
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-[#B87A4B] text-white font-semibold flex items-center justify-center text-sm shrink-0">
                            {userInitial}
                        </div>
                        <div className="min-w-0">
                            <p className={`text-sm font-medium truncate ${textPrimary}`}>{user?.name || 'Designer'}</p>
                            <p className={`text-xs truncate ${textSecondary}`}>{user?.email || 'designer@vizo.com'}</p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="w-full py-2 text-sm rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors cursor-pointer"
                    >
                        Sign Out
                    </button>
                </div>
            )}
        </div>
    );
};

// ─── Export Modal ─────────────────────────────────────────────
const ExportModal = ({ darkMode, onClose, onExport, is3D }) => {
    const [format, setFormat] = useState('png');
    const [exporting, setExporting] = useState(false);
    const bg = darkMode ? 'bg-[#2a2a2a]' : 'bg-white';
    const text = darkMode ? 'text-white' : 'text-[#2d2a26]';
    const subtext = darkMode ? 'text-gray-400' : 'text-[#9b9590]';
    const optCls = (active) => `flex-1 py-2.5 rounded-lg text-sm font-medium border-2 transition cursor-pointer text-center ${
        active
            ? 'border-[#B87A4B] bg-[#B87A4B]/10 text-[#B87A4B]'
            : darkMode ? 'border-[#444] text-gray-400 hover:border-[#666]'
            : 'border-[#d4cfc9] text-[#9b9590] hover:border-[#b5b0a9]'
    }`;

    const doExport = async () => {
        setExporting(true);
        await new Promise(r => setTimeout(r, 100));
        onExport(format);
        setExporting(false);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className={`w-full max-w-sm rounded-2xl shadow-2xl p-6 ${bg}`}>
                <div className="flex items-center justify-between mb-5">
                    <h3 className={`text-lg font-bold ${text}`} style={{ fontFamily: "'Georgia', serif" }}>Export Design</h3>
                    <button onClick={onClose} className={`${subtext} text-xl cursor-pointer hover:opacity-70`}>✕</button>
                </div>
                <p className={`text-xs mb-2 ${subtext}`}>
                    Current view: <span className="font-semibold">{is3D ? '3D Perspective' : '2D Floor Plan'}</span>
                </p>
                <div className="flex gap-3 mb-5 mt-4">
                    {['png', 'pdf'].map((f) => (
                        <button key={f} onClick={() => setFormat(f)} className={optCls(format === f)}>
                            {f.toUpperCase()}
                        </button>
                    ))}
                </div>
                <button
                    onClick={doExport}
                    disabled={exporting}
                    className="w-full py-3 rounded-lg bg-[#B87A4B] hover:bg-[#a56b3f] text-white font-semibold transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    <LuDownload className="w-4 h-4" />
                    {exporting ? 'Exporting...' : `Download ${format.toUpperCase()}`}
                </button>
            </div>
        </div>
    );
};

// ─── Confirmation Modal ───────────────────────────────────────
const ConfirmNewDesignModal = ({ darkMode, onSaveAndNew, onDiscardAndNew, onCancel }) => {
    const bg = darkMode ? 'bg-[#2a2a2a]' : 'bg-white';
    const text = darkMode ? 'text-white' : 'text-[#2d2a26]';
    const subtext = darkMode ? 'text-gray-400' : 'text-[#9b9590]';
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className={`w-full max-w-sm rounded-2xl shadow-2xl p-6 ${bg} animate-[fadeIn_0.2s_ease-in-out]`}>
                <h3 className={`text-lg font-bold mb-2 ${text}`} style={{ fontFamily: "'Georgia', serif" }}>Create New Design</h3>
                <p className={`text-sm mb-5 ${subtext}`}>Do you want to save your current design before starting a new one?</p>
                <div className="space-y-2">
                    <button onClick={onSaveAndNew} className="w-full py-2.5 rounded-lg bg-[#B87A4B] hover:bg-[#a56b3f] text-white font-semibold transition cursor-pointer text-sm">Save & Create New</button>
                    <button onClick={onDiscardAndNew} className="w-full py-2.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors cursor-pointer text-sm font-medium">Discard & Create New</button>
                    <button onClick={onCancel} className={`w-full py-2.5 rounded-lg border transition-colors cursor-pointer text-sm font-medium ${darkMode ? 'border-[#444] text-gray-400 hover:bg-[#333]' : 'border-[#d4cfc9] text-[#9b9590] hover:bg-[#f5f1eb]'}`}>Cancel</button>
                </div>
            </div>
        </div>
    );
};

// ─── Delete Confirmation Modal ───────────────────────────────
const ConfirmDeleteModal = ({ darkMode, onConfirm, onCancel }) => {
    const bg = darkMode ? 'bg-[#2a2a2a]' : 'bg-white';
    const subtext = darkMode ? 'text-gray-400' : 'text-[#9b9590]';
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className={`w-full max-w-sm rounded-2xl shadow-2xl p-6 ${bg} animate-[fadeIn_0.2s_ease-in-out]`}>
                <h3 className={`text-lg font-bold mb-2 text-red-500`} style={{ fontFamily: "'Georgia', serif" }}>Delete Item?</h3>
                <p className={`text-sm mb-5 ${subtext}`}>Are you sure you want to remove this item from your design? This cannot be undone easily.</p>
                <div className="flex gap-3">
                    <button onClick={onCancel} className={`flex-1 py-2.5 rounded-lg border transition-colors cursor-pointer text-sm font-medium ${darkMode ? 'border-[#444] text-gray-400 hover:bg-[#333]' : 'border-[#d4cfc9] text-[#9b9590] hover:bg-[#f5f1eb]'}`}>Cancel</button>
                    <button onClick={onConfirm} className="flex-1 py-2.5 rounded-lg bg-red-500 hover:bg-red-600 text-white font-semibold transition cursor-pointer text-sm">Delete</button>
                </div>
            </div>
        </div>
    );
};

// ═══════════════════════════════════════════════════════════════
//  MAIN EDITOR COMPONENT
// ═══════════════════════════════════════════════════════════════
const DesignEditor = () => {
    const navigate = useNavigate();
    const { id: designId } = useParams();
    const { user, logout } = useAuth();

    // ─── State ──────────────────────────────────────────────────
    const { darkMode, toggleDarkMode } = useTheme();
    const [showRoomConfig, setShowRoomConfig] = useState(!designId); // Show modal for new designs
    const [roomData, setRoomData] = useState(null);
    const [furnitureItems, dispatch] = useReducer(furnitureReducer, []);
    const [selectedId, setSelectedId] = useState(null);
    const [is3D, setIs3D] = useState(false);
    // Walk mode state: 'idle' while not in walk mode
    const [viewMode, setViewMode] = useState('2d'); // '2d' | '3d' | 'walk'
    const [showWalkHud, setShowWalkHud] = useState(false);
    const [walkLocked, setWalkLocked] = useState(false);
    const [designName, setDesignName] = useState('Untitled Design');
    const [saving, setSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [savedDesignId, setSavedDesignId] = useState(designId || null);
    const [showNewDesignConfirm, setShowNewDesignConfirm] = useState(false);
    const [showExportModal, setShowExportModal] = useState(false);
    const [showCostModal, setShowCostModal] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [copiedItem, setCopiedItem] = useState(null);
    const [showCeiling, setShowCeiling] = useState(false);
    const [lightConfig, setLightConfig] = useState({
        direction: 45,      // degrees, 0 = North
        elevation: 55,      // degrees above horizon
        intensity: 1.0,
        color: '#ffffff',
        ambient: 0.5,
    });
    const canvasRef = useRef();

    // Toast notification for furniture add
    const [toast, setToast] = useState(null);
    const toastTimer = useRef(null);
    const showToast = (message) => {
        if (toastTimer.current) clearTimeout(toastTimer.current);
        setToast(message);
        toastTimer.current = setTimeout(() => setToast(null), 2000);
    };

    // Undo / Redo stacks
    const [history, setHistory] = useState([]);
    const [future, setFuture] = useState([]);

    // Snapshot for undo/redo
    const pushHistory = useCallback(() => {
        setHistory((prev) => [...prev, JSON.parse(JSON.stringify(furnitureItems))]);
        setFuture([]);
    }, [furnitureItems]);

    // ─── Auto-save (debounced 2s after any change) ──────────────
    const autoSaveTimer = useRef(null);
    const isInitialLoad = useRef(true);

    useEffect(() => {
        // Skip auto-save on initial load / before room is configured
        if (!roomData) return;
        if (isInitialLoad.current) {
            isInitialLoad.current = false;
            return;
        }

        if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
        autoSaveTimer.current = setTimeout(async () => {
            if (saving) return;
            setSaving(true);
            try {
                const payload = {
                    name: designName || 'Untitled Design',
                    roomData,
                    furniture: furnitureItems.map(({ id, ...rest }) => rest),
                };
                if (savedDesignId) {
                    await updateDesign(savedDesignId, payload);
                } else {
                    const { data } = await createDesign(payload);
                    setSavedDesignId(data.design._id);
                }
                setSaveSuccess(true);
                setTimeout(() => setSaveSuccess(false), 2000);
            } catch (err) {
                console.error('Auto-save failed:', err);
            } finally {
                setSaving(false);
            }
        }, 2000);

        return () => {
            if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [furnitureItems, roomData, designName]);

    // ─── Keyboard Shortcuts ─────────────────────────────────────
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || showDeleteConfirm) return;

            if (e.key.toLowerCase() === 'z' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                if (e.shiftKey) redo(); else undo();
                return;
            }

            if (e.key.toLowerCase() === 'y' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                redo();
                return;
            }

            if (e.key.toLowerCase() === 'c' && (e.metaKey || e.ctrlKey)) {
                if (selectedId) {
                    const item = furnitureItems.find(f => f.id === selectedId);
                    if (item) {
                        // eslint-disable-next-line no-unused-vars
                        const { id, ...rest } = item;
                        setCopiedItem(rest);
                        showToast(`✓ Copied ${item.name}`);
                    }
                }
                return;
            }

            if (e.key.toLowerCase() === 'v' && (e.metaKey || e.ctrlKey)) {
                if (copiedItem && roomData) {
                    pushHistory();
                    dispatch({
                        type: 'ADD',
                        payload: {
                            ...copiedItem,
                            position: { ...copiedItem.position, x: copiedItem.position.x + 0.5, z: copiedItem.position.z + 0.5 }
                        }
                    });
                    showToast(`✓ Pasted ${copiedItem.name}`);
                }
                return;
            }

            if ((e.key === 'Backspace' || e.key === 'Delete') && selectedId) {
                e.preventDefault();
                setShowDeleteConfirm(true);
                return;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedId, furnitureItems, copiedItem, roomData, showDeleteConfirm, pushHistory]);

    const userInitial = user?.email?.charAt(0)?.toUpperCase() || 'D';

    // ─── Load existing design ──────────────────────────────────
    useEffect(() => {
        if (designId) {
            const loadDesign = async () => {
                try {
                    const { data } = await getDesignById(designId);
                    const d = data.design;
                    setDesignName(d.name);
                    setRoomData(d.roomData);
                    // Rebuild furniture items with client IDs
                    const items = (d.furniture || []).map((f) => ({
                        id: uid(),
                        furnitureId: f.furnitureId,
                        name: f.name,
                        icon: f.icon,
                        shape: f.shape,
                        width: f.width,
                        depth: f.depth,
                        height: f.height,
                        position: f.position || { x: 0, y: 0, z: 0 },
                        rotation: f.rotation || 0,
                        scale: f.scale || 1,
                        color: f.color || '#8B7355',
                        material: f.material || 'wood',
                        category: f.category || 'Tables',
                        price: f.price || 0,
                    }));
                    dispatch({ type: 'LOAD', payload: items });
                } catch (err) {
                    console.error('Failed to load design:', err);
                    alert("Debug Error: " + err.message + "\nStack: " + err.stack);
                    navigate('/dashboard');
                }
            };
            loadDesign();
        }
    }, [designId, navigate]);

    // ─── Collision detection ────────────────────────────────────
    const collisions = checkCollisions(furnitureItems);

    const undo = () => {
        if (history.length === 0) return;
        const prev = history[history.length - 1];
        setFuture((f) => [JSON.parse(JSON.stringify(furnitureItems)), ...f]);
        setHistory((h) => h.slice(0, -1));
        dispatch({ type: 'LOAD', payload: prev });
        setSelectedId(null);
    };

    const redo = () => {
        if (future.length === 0) return;
        const next = future[0];
        setHistory((h) => [...h, JSON.parse(JSON.stringify(furnitureItems))]);
        setFuture((f) => f.slice(1));
        dispatch({ type: 'LOAD', payload: next });
        setSelectedId(null);
    };

    // ─── Add furniture from catalog ─────────────────────────────
    const handleAddFurniture = (catalogItem) => {
        if (!roomData) {
            setShowRoomConfig(true);
            return;
        }
        pushHistory();
        dispatch({
            type: 'ADD',
            payload: {
                furnitureId: catalogItem._id,
                name: catalogItem.name,
                icon: catalogItem.icon,
                shape: catalogItem.shape,
                width: catalogItem.defaultWidth,
                depth: catalogItem.defaultDepth,
                height: catalogItem.defaultHeight,
                position: { x: 0, y: 0, z: 0 },
                rotation: 0,
                scale: 1,
                color: catalogItem.color,
                material: 'wood',
                category: catalogItem.category,
                price: catalogItem.price || 0,
            },
        });
        showToast(`✓ ${catalogItem.name} added`);
    };

    // ─── Update selected item ──────────────────────────────────
    const handleUpdateSelected = (changes) => {
        if (!selectedId) return;
        if (changes._delete) {
            pushHistory();
            dispatch({ type: 'REMOVE', payload: selectedId });
            setSelectedId(null);
            return;
        }
        pushHistory();
        dispatch({ type: 'UPDATE', payload: { id: selectedId, changes } });
    };

    const handleDeleteConfirm = () => {
        if (!selectedId) return;
        pushHistory();
        dispatch({ type: 'REMOVE', payload: selectedId });
        setSelectedId(null);
        setShowDeleteConfirm(false);
        showToast('Item deleted');
    };

    // ─── Drag-move item position ────────────────────────────────
    const handleUpdateItemPosition = (itemId, position) => {
        let finalPos = { ...position };
        let finalRotation = null;

        const item = furnitureItems.find(f => f.id === itemId);
        if (item?.category === 'Architecture' && roomData) {
            // Wall Snapping Logic
            const roomShape = buildRoomShape(roomData);
            const wallSegments = getWallSegments(roomShape);
            
            let bestSnap = null;
            let minDistance = Infinity;

            // Map 3D scene Z back to 2D shape Y
            const p = { x: position.x, y: -position.z };

            wallSegments.forEach(([a, b]) => {
                const snap = getNearestPointOnSegment(p, a, b);
                if (snap.distance < minDistance) {
                    minDistance = snap.distance;
                    bestSnap = snap;
                }
            });

            // If within 0.8m of any wall, snap to it
            if (bestSnap && bestSnap.distance < 0.8) {
                finalPos.x = bestSnap.x;
                finalPos.z = -bestSnap.y;
                // Rotate to match wall angle (- because we flipped Z/Y)
                finalRotation = -(bestSnap.angle * 180) / Math.PI;
            }
        }

        dispatch({ type: 'UPDATE_POSITION', payload: { id: itemId, position: finalPos } });
        if (finalRotation !== null) {
            dispatch({ type: 'UPDATE', payload: { id: itemId, changes: { rotation: finalRotation } } });
        }
    };

    // ─── Generate room from config ─────────────────────────────
    const handleGenerateRoom = (config) => {
        setRoomData(config);
        setShowRoomConfig(false);
    };

    // ─── Change room layout (keep furniture) ────────────────────
    const handleChangeRoomLayout = () => {
        setShowRoomConfig(true);
    };

    // ─── Save design to MongoDB ─────────────────────────────────
    const handleSave = async () => {
        if (!roomData) return;
        setSaving(true);
        setSaveSuccess(false);
        try {
            const payload = {
                name: designName || 'Untitled Design',
                roomData,
                furniture: furnitureItems.map(({ id, ...rest }) => rest), // strip client-side id
            };

            if (savedDesignId) {
                await updateDesign(savedDesignId, payload);
            } else {
                const { data } = await createDesign(payload);
                setSavedDesignId(data.design._id);
            }
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 3000);
        } catch (err) {
            console.error('Save failed:', err);
        } finally {
            setSaving(false);
        }
    };

    // ─── New design flow ────────────────────────────────────────
    const handleNewDesignClick = () => {
        if (roomData && furnitureItems.length > 0) {
            setShowNewDesignConfirm(true);
        } else {
            startNewDesign();
        }
    };

    const startNewDesign = () => {
        setShowNewDesignConfirm(false);
        setRoomData(null);
        dispatch({ type: 'LOAD', payload: [] });
        setSelectedId(null);
        setDesignName('Untitled Design');
        setSavedDesignId(null);
        setHistory([]);
        setFuture([]);
        setSaveSuccess(false);
        setShowRoomConfig(true);
    };

    const handleSaveAndNew = async () => {
        await handleSave();
        startNewDesign();
    };

    const handleDiscardAndNew = () => {
        startNewDesign();
    };

    // ─── Export handler ─────────────────────────────────────────
    const handleExport = (format) => {
        const glCanvas = canvasRef.current?.captureCanvas();
        if (!glCanvas) {
            alert('Canvas not ready. Please wait for the 3D scene to load.');
            return;
        }
        const name = designName || 'room-design';
        if (format === 'pdf') {
            exportPDF(glCanvas, { designName: name, roomData, furnitureItems, is3D });
        } else {
            exportPNG(glCanvas, name);
        }
    };

    // ─── View mode helpers ────────────────────────────────
    const switchViewMode = (mode) => {
        setViewMode(mode);
        setIs3D(mode !== '2d');
        if (mode === 'walk') {
            setShowWalkHud(true);
            setWalkLocked(false);
            setSelectedId(null);
        } else {
            setShowWalkHud(false);
            setWalkLocked(false);
        }
    };

    const handleExitWalk = useCallback(() => {
        setViewMode('3d');
        setIs3D(true);
        setShowWalkHud(false);
        setWalkLocked(false);
    }, []);

    const handleWalkLockChange = useCallback((locked) => {
        setWalkLocked(locked);
    }, []);

    // ─── Theme classes ──────────────────────────────────────────
    const navBg = darkMode ? 'bg-[#222222] border-[#333]' : 'bg-white border-[#e8e2da]';
    const textPrimary = darkMode ? 'text-white' : 'text-[#2d2a26]';
    const textSecondary = darkMode ? 'text-gray-400' : 'text-[#9b9590]';
    const toolbarBg = darkMode ? 'bg-[#2a2a2a] border-[#3a3a3a]' : 'bg-white border-[#e8e2da]';

    const selectedItem = furnitureItems.find((f) => f.id === selectedId) || null;

    return (
        <div className={`h-screen flex flex-col ${darkMode ? 'bg-[#1a1a1a]' : 'bg-[#f5f1eb]'}`}>
            {/* ─── Navbar ─────────────────────────────────────────── */}
            <nav className={`${navBg} border-b px-6 py-3 transition-colors duration-300`}>
                <div className="flex items-center justify-between">
                    {/* Left — back + brand */}
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => navigate('/dashboard')}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer ${darkMode ? 'hover:bg-[#333] text-gray-400' : 'hover:bg-[#ede9e3] text-[#9b9590]'
                                }`}
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <button
                            onClick={() => navigate('/dashboard')}
                            className="text-2xl font-bold italic text-[#B87A4B] cursor-pointer hover:opacity-80 transition-opacity"
                            style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
                            title="Go to dashboard"
                        >
                            Vizo
                        </button>
                    </div>

                    {/* Right — new design btn + export + cost + theme toggle + profile */}
                    <div className="flex items-center gap-3">
                        {/* Cost Modal Trigger */}
                        <div className="relative">
                            <button
                                onClick={() => setShowCostModal(!showCostModal)}
                                title="Check Cost"
                                className={`px-4 h-10 rounded-full flex items-center gap-2 border border-[#B87A4B] font-medium transition-all cursor-pointer hover:bg-[#B87A4B] hover:text-white active:bg-[#a56b3f] active:text-white ${darkMode ? 'bg-[#2a2a2a] text-[#B87A4B]' : 'bg-white text-[#B87A4B]'}`}
                            >
                                <LuShoppingCart className="w-4 h-4" />
                                <span className="text-sm">Check Cost</span>
                            </button>
                            {showCostModal && (
                                <CostModal 
                                    furnitureItems={furnitureItems} 
                                    darkMode={darkMode} 
                                    onClose={() => setShowCostModal(false)} 
                                />
                            )}
                        </div>

                        {/* Create New Design Button */}
                        <button
                            onClick={handleNewDesignClick}
                            title="Create New Design"
                            className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all cursor-pointer ${darkMode
                                    ? 'bg-[#333] border-[#444] hover:bg-[#3a3a3a] text-[#B87A4B]'
                                    : 'bg-[#f5f1eb] border-[#e0dbd4] hover:bg-[#ede9e3] text-[#B87A4B]'
                                }`}
                        >
                            <LuPlus className="w-5 h-5" />
                        </button>

                        {/* Export Button */}
                        {roomData && (
                            <button
                                onClick={() => setShowExportModal(true)}
                                title="Export Design"
                                className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                                    darkMode
                                        ? 'bg-[#333] border-[#444] hover:bg-[#3a3a3a] text-green-400'
                                        : 'bg-[#f5f1eb] border-[#e0dbd4] hover:bg-[#ede9e3] text-green-600'
                                }`}
                            >
                                <LuDownload className="w-5 h-5" />
                            </button>
                        )}

                        <button
                            onClick={toggleDarkMode}
                            className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all cursor-pointer ${darkMode
                                    ? 'bg-[#333] border-[#444] hover:bg-[#3a3a3a] text-yellow-300'
                                    : 'bg-[#f5f1eb] border-[#e0dbd4] hover:bg-[#ede9e3] text-[#6b6560]'
                                }`}
                        >
                            {darkMode ? (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                            ) : (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                                </svg>
                            )}
                        </button>
                        <ProfileDropdown
                            userInitial={userInitial}
                            user={user}
                            logout={logout}
                            darkMode={darkMode}
                            textPrimary={textPrimary}
                            textSecondary={textSecondary}
                        />
                    </div>
                </div>
            </nav>

            {/* ─── Main Editor Area ──────────────────────────────── */}
            <div className="flex-1 flex overflow-hidden">
                {/* Left — Furniture Catalog (hidden in walk mode) */}
                {viewMode !== 'walk' && (
                    <FurnitureCatalog onAddFurniture={handleAddFurniture} darkMode={darkMode} />
                )}

                {/* Delete Confirmation Modal */}
                {showDeleteConfirm && (
                    <ConfirmDeleteModal darkMode={darkMode} onConfirm={handleDeleteConfirm} onCancel={() => setShowDeleteConfirm(false)} />
                )}

                {/* Center — Canvas + Toolbar */}
                <div className="flex-1 flex flex-col relative">
                    {/* Toolbar */}
                    <div className={`flex items-center justify-center gap-4 px-4 py-2 border-b ${toolbarBg} ${viewMode === 'walk' ? 'hidden' : ''}`}>
                        {/* Undo */}
                        <button
                            onClick={undo}
                            disabled={history.length === 0}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer disabled:opacity-30 ${darkMode ? 'hover:bg-[#333] text-gray-300' : 'hover:bg-[#ede9e3] text-[#6b6560]'
                                }`}
                            title="Undo"
                        >
                            <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a4 4 0 014 4v2M3 10l4-4M3 10l4 4" />
                            </svg>
                        </button>
                        {/* Redo */}
                        <button
                            onClick={redo}
                            disabled={future.length === 0}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer disabled:opacity-30 ${darkMode ? 'hover:bg-[#333] text-gray-300' : 'hover:bg-[#ede9e3] text-[#6b6560]'
                                }`}
                            title="Redo"
                        >
                            <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10H11a4 4 0 00-4 4v2m14-6l-4-4m4 4l-4 4" />
                            </svg>
                        </button>

                        {/* 2D / 3D / Walk Toggle */}
                        <div className={`flex rounded-lg border overflow-hidden ${darkMode ? 'border-[#444]' : 'border-[#d4cfc9]'}`}>
                            <button
                                onClick={() => switchViewMode('2d')}
                                className={`px-4 py-1.5 text-sm font-medium transition cursor-pointer ${
                                    viewMode === '2d'
                                        ? 'bg-[#B87A4B] text-white'
                                        : darkMode
                                            ? 'bg-[#333] text-gray-400 hover:text-white'
                                            : 'bg-white text-[#9b9590] hover:text-[#2d2a26]'
                                }`}
                            >
                                2D View
                            </button>
                            <button
                                onClick={() => switchViewMode('3d')}
                                className={`px-4 py-1.5 text-sm font-medium transition cursor-pointer ${
                                    viewMode === '3d'
                                        ? 'bg-[#B87A4B] text-white'
                                        : darkMode
                                            ? 'bg-[#333] text-gray-400 hover:text-white'
                                            : 'bg-white text-[#9b9590] hover:text-[#2d2a26]'
                                }`}
                            >
                                3D View
                            </button>
                            <button
                                onClick={() => switchViewMode('walk')}
                                title="First-person walkthrough"
                                className={`px-4 py-1.5 text-sm font-medium transition cursor-pointer flex items-center gap-1.5 ${
                                    viewMode === 'walk'
                                        ? 'bg-[#B87A4B] text-white'
                                        : darkMode
                                            ? 'bg-[#333] text-gray-400 hover:text-white'
                                            : 'bg-white text-[#9b9590] hover:text-[#2d2a26]'
                                }`}
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <circle cx="12" cy="4" r="2" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l3 8h3M11 7l-3 8H5m6-8v6l-2 5m2-5l2 5" />
                                </svg>
                                Walk
                            </button>
                        </div>
                    </div>

                    {/* Canvas */}
                    <div
                        className="flex-1"
                        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}
                        onDrop={(e) => {
                            e.preventDefault();
                            try {
                                const item = JSON.parse(e.dataTransfer.getData('application/json'));
                                if (item && item._id) handleAddFurniture(item);
                            } catch {}
                        }}
                    >
                        {roomData ? (
                            <RoomCanvas
                                ref={canvasRef}
                                roomData={roomData}
                                furnitureItems={furnitureItems}
                                selectedId={selectedId}
                                onSelectItem={setSelectedId}
                                onUpdateItemPosition={handleUpdateItemPosition}
                                viewMode={viewMode}
                                collisions={collisions}
                                darkMode={darkMode}
                                onExitWalk={handleExitWalk}
                                onWalkLockChange={handleWalkLockChange}
                                showCeiling={showCeiling}
                                lightConfig={lightConfig}
                            />
                        ) : (
                            <div className="h-full flex items-center justify-center">
                                <div className="text-center">
                                    <p className={`text-lg font-medium ${textPrimary}`}>
                                        Configure your room to start designing
                                    </p>
                                    <button
                                        onClick={() => setShowRoomConfig(true)}
                                        className="mt-4 px-6 py-3 rounded-xl bg-[#B87A4B] hover:bg-[#a56b3f] text-white font-semibold transition cursor-pointer"
                                    >
                                        Configure Room
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Collision warning banner (hidden in walk mode) */}
                    {viewMode !== 'walk' && collisions.size > 0 && (
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-red-500/90 text-white text-sm font-medium animate-[fadeIn_0.3s_ease-in-out] flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                            </svg>
                            Collision Warning: Furniture items are overlapping!
                        </div>
                    )}

                    {/* Toast notification */}
                    {toast && viewMode !== 'walk' && (
                        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-emerald-600/90 text-white text-sm font-medium animate-[fadeIn_0.2s_ease-in-out] z-20 pointer-events-none shadow-lg">
                            {toast}
                        </div>
                    )}

                    {/* ── Walk Mode HUD Overlay ─────────────────────── */}
                    {viewMode === 'walk' && showWalkHud && (
                        <>
                            {/* Crosshair (only when locked) */}
                            {walkLocked && (
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                                    <div className="w-1.5 h-1.5 rounded-full bg-white/70 ring-1 ring-black/30" />
                                </div>
                            )}

                            {/* Click-to-start prompt (shown before pointer lock) */}
                            {!walkLocked && (
                                <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                                    <div className="px-8 py-5 rounded-2xl bg-black/70 backdrop-blur-sm text-white text-center animate-[fadeIn_0.3s_ease-in-out]">
                                        <div className="text-3xl mb-2">🖱️</div>
                                        <p className="text-lg font-semibold mb-1">Click anywhere to start walking</p>
                                        <p className="text-sm text-white/60">Your cursor will be captured for looking around</p>
                                    </div>
                                </div>
                            )}

                            {/* Controls hint — bottom centre (only when locked) */}
                            {walkLocked && (
                                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
                                    <div className="px-5 py-3 rounded-xl bg-black/60 backdrop-blur-sm text-white text-sm font-medium flex items-center gap-3 animate-[fadeIn_0.3s_ease-in-out]">
                                        <span className="flex items-center gap-1">
                                            <kbd className="px-1.5 py-0.5 rounded bg-white/20 text-xs">W</kbd>
                                            <kbd className="px-1.5 py-0.5 rounded bg-white/20 text-xs">A</kbd>
                                            <kbd className="px-1.5 py-0.5 rounded bg-white/20 text-xs">S</kbd>
                                            <kbd className="px-1.5 py-0.5 rounded bg-white/20 text-xs">D</kbd>
                                            <span className="ml-1">Move</span>
                                        </span>
                                        <span className="text-white/40">|</span>
                                        <span>Mouse — Look around</span>
                                        <span className="text-white/40">|</span>
                                        <span>
                                            <kbd className="px-1.5 py-0.5 rounded bg-white/20 text-xs">Shift</kbd> Sprint
                                        </span>
                                        <span className="text-white/40">|</span>
                                        <span>
                                            <kbd className="px-1.5 py-0.5 rounded bg-white/20 text-xs">Esc</kbd> Exit
                                        </span>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Right — Transform Panel (hidden in walk mode) */}
                {viewMode !== 'walk' && (
                    <TransformPanel
                    selectedItem={selectedItem}
                    onUpdate={handleUpdateSelected}
                    onSave={handleSave}
                    saving={saving}
                    saveSuccess={saveSuccess}
                    darkMode={darkMode}
                    designName={designName}
                    onNameChange={setDesignName}
                    onChangeRoomLayout={handleChangeRoomLayout}
                    showCeiling={showCeiling}
                    onToggleCeiling={() => setShowCeiling((v) => !v)}
                    lightConfig={lightConfig}
                    onLightChange={setLightConfig}
                    is3D={is3D}
                />
                )}
            </div>

            {/* Room Config Modal */}
            {showRoomConfig && (
                <RoomConfigModal
                    onGenerate={handleGenerateRoom}
                    onClose={() => {
                        if (!roomData) navigate('/dashboard');
                        else setShowRoomConfig(false);
                    }}
                    darkMode={darkMode}
                    initialData={roomData}
                />
            )}

            {/* New Design Confirmation Modal */}
            {showNewDesignConfirm && (
                <ConfirmNewDesignModal
                    darkMode={darkMode}
                    onSaveAndNew={handleSaveAndNew}
                    onDiscardAndNew={handleDiscardAndNew}
                    onCancel={() => setShowNewDesignConfirm(false)}
                />
            )}

            {/* Export Modal */}
            {showExportModal && (
                <ExportModal
                    darkMode={darkMode}
                    is3D={is3D}
                    onClose={() => setShowExportModal(false)}
                    onExport={handleExport}
                />
            )}
        </div>
    );
};

export default DesignEditor;
