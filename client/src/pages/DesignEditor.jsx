import { useState, useReducer, useCallback, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import RoomConfigModal from '../components/RoomConfigModal';
import FurnitureCatalog from '../components/FurnitureCatalog';
import TransformPanel from '../components/TransformPanel';
import RoomCanvas from '../canvas/RoomCanvas';
import { createDesign, updateDesign, getDesignById } from '../services/api';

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
            const bw = (b.width * b.scale) / 2;
            const bd = (b.depth * b.scale) / 2;

            const overlapX = Math.abs(a.position.x - b.position.x) < aw + bw;
            const overlapZ = Math.abs(a.position.z - b.position.z) < ad + bd;

            if (overlapX && overlapZ) {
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

// ═══════════════════════════════════════════════════════════════
//  MAIN EDITOR COMPONENT
// ═══════════════════════════════════════════════════════════════
const DesignEditor = () => {
    const navigate = useNavigate();
    const { id: designId } = useParams();
    const { user, logout } = useAuth();

    // ─── State ──────────────────────────────────────────────────
    const [darkMode, setDarkMode] = useState(true); // Editor defaults dark
    const [showRoomConfig, setShowRoomConfig] = useState(!designId); // Show modal for new designs
    const [roomData, setRoomData] = useState(null);
    const [furnitureItems, dispatch] = useReducer(furnitureReducer, []);
    const [selectedId, setSelectedId] = useState(null);
    const [is3D, setIs3D] = useState(false);
    const [designName, setDesignName] = useState('Untitled Design');
    const [saving, setSaving] = useState(false);
    const [savedDesignId, setSavedDesignId] = useState(designId || null);

    // Undo / Redo stacks
    const [history, setHistory] = useState([]);
    const [future, setFuture] = useState([]);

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
                    }));
                    dispatch({ type: 'LOAD', payload: items });
                } catch (err) {
                    console.error('Failed to load design:', err);
                    navigate('/dashboard');
                }
            };
            loadDesign();
        }
    }, [designId, navigate]);

    // ─── Collision detection ────────────────────────────────────
    const collisions = checkCollisions(furnitureItems);

    // ─── Snapshot for undo/redo ─────────────────────────────────
    const pushHistory = useCallback(() => {
        setHistory((prev) => [...prev, JSON.parse(JSON.stringify(furnitureItems))]);
        setFuture([]);
    }, [furnitureItems]);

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
            },
        });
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

    // ─── Drag-move item position ────────────────────────────────
    const handleUpdateItemPosition = (itemId, position) => {
        dispatch({ type: 'UPDATE_POSITION', payload: { id: itemId, position } });
    };

    // ─── Generate room from config ─────────────────────────────
    const handleGenerateRoom = (config) => {
        setRoomData(config);
        setShowRoomConfig(false);
    };

    // ─── Save design to MongoDB ─────────────────────────────────
    const handleSave = async () => {
        if (!roomData) return;
        setSaving(true);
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
        } catch (err) {
            console.error('Save failed:', err);
        } finally {
            setSaving(false);
        }
    };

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
                        <h1
                            className="text-2xl font-bold italic text-[#B87A4B]"
                            style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
                        >
                            Vizo
                        </h1>
                    </div>

                    {/* Right — theme toggle + profile */}
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setDarkMode(!darkMode)}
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
                {/* Left — Furniture Catalog */}
                <FurnitureCatalog onAddFurniture={handleAddFurniture} darkMode={darkMode} />

                {/* Center — Canvas + Toolbar */}
                <div className="flex-1 flex flex-col relative">
                    {/* Toolbar */}
                    <div className={`flex items-center justify-center gap-4 px-4 py-2 border-b ${toolbarBg}`}>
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

                        {/* 2D / 3D Toggle */}
                        <div className={`flex rounded-lg border overflow-hidden ${darkMode ? 'border-[#444]' : 'border-[#d4cfc9]'}`}>
                            <button
                                onClick={() => setIs3D(false)}
                                className={`px-4 py-1.5 text-sm font-medium transition cursor-pointer ${!is3D
                                        ? 'bg-[#B87A4B] text-white'
                                        : darkMode
                                            ? 'bg-[#333] text-gray-400 hover:text-white'
                                            : 'bg-white text-[#9b9590] hover:text-[#2d2a26]'
                                    }`}
                            >
                                2D View
                            </button>
                            <button
                                onClick={() => setIs3D(true)}
                                className={`px-4 py-1.5 text-sm font-medium transition cursor-pointer ${is3D
                                        ? 'bg-[#B87A4B] text-white'
                                        : darkMode
                                            ? 'bg-[#333] text-gray-400 hover:text-white'
                                            : 'bg-white text-[#9b9590] hover:text-[#2d2a26]'
                                    }`}
                            >
                                3D View
                            </button>
                        </div>
                    </div>

                    {/* Canvas */}
                    <div className="flex-1">
                        {roomData ? (
                            <RoomCanvas
                                roomData={roomData}
                                furnitureItems={furnitureItems}
                                selectedId={selectedId}
                                onSelectItem={setSelectedId}
                                onUpdateItemPosition={handleUpdateItemPosition}
                                is3D={is3D}
                                collisions={collisions}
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

                    {/* Collision warning banner */}
                    {collisions.size > 0 && (
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-red-500/90 text-white text-sm font-medium animate-[fadeIn_0.3s_ease-in-out] flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                            </svg>
                            Collision Warning: Furniture items are overlapping!
                        </div>
                    )}
                </div>

                {/* Right — Transform Panel */}
                <TransformPanel
                    selectedItem={selectedItem}
                    onUpdate={handleUpdateSelected}
                    onSave={handleSave}
                    saving={saving}
                    darkMode={darkMode}
                    designName={designName}
                    onNameChange={setDesignName}
                />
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
                />
            )}
        </div>
    );
};

export default DesignEditor;
