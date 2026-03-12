import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getUserDesigns, deleteDesign } from '../services/api';
import { LuSearch, LuPlus, LuPencil, LuTrash2, LuLayoutDashboard, LuClock, LuBox } from 'react-icons/lu';

// ─── Mini Room Shape SVG (used as design card thumbnail) ─────
const RoomShapePreview = ({ roomData, darkMode }) => {
    if (!roomData) return null;
    const { length = 8, width = 6, shape = 'rectangle', wallColor = '#ffffff', floorColor = '#cccccc' } = roomData;

    const viewW = 200;
    const viewH = 150;
    const padding = 20;

    // Build SVG path based on shape
    const buildPath = () => {
        const scaleX = (viewW - padding * 2) / length;
        const scaleY = (viewH - padding * 2) / width;
        const scale = Math.min(scaleX, scaleY);
        const oX = viewW / 2;
        const oY = viewH / 2;

        const tx = (x) => oX + x * scale;
        const ty = (y) => oY - y * scale;

        switch (shape) {
            case 'l-shape': {
                const cutW = roomData.lCutWidth || length * 0.4;
                const cutH = roomData.lCutDepth || width * 0.4;
                const pts = [
                    [-length / 2, -width / 2], [length / 2, -width / 2],
                    [length / 2, width / 2 - cutH], [length / 2 - cutW, width / 2 - cutH],
                    [length / 2 - cutW, width / 2], [-length / 2, width / 2],
                ];
                return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${tx(p[0])},${ty(p[1])}`).join(' ') + ' Z';
            }
            case 't-shape': {
                const barLen = roomData.tBarLength || length;
                const barW = roomData.tBarWidth || width * 0.3;
                const stemLen = roomData.tStemLength || length * 0.4;
                const stemW = roomData.tStemWidth || width * 0.7;
                const totalH = barW + stemW;
                const pts = [
                    [-barLen / 2, totalH / 2], [barLen / 2, totalH / 2],
                    [barLen / 2, totalH / 2 - barW], [stemLen / 2, totalH / 2 - barW],
                    [stemLen / 2, -totalH / 2], [-stemLen / 2, -totalH / 2],
                    [-stemLen / 2, totalH / 2 - barW], [-barLen / 2, totalH / 2 - barW],
                ];
                return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${tx(p[0])},${ty(p[1])}`).join(' ') + ' Z';
            }
            case 'square': {
                const side = Math.min(length, width);
                const pts = [
                    [-side / 2, -side / 2], [side / 2, -side / 2],
                    [side / 2, side / 2], [-side / 2, side / 2],
                ];
                return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${tx(p[0])},${ty(p[1])}`).join(' ') + ' Z';
            }
            default: {
                const pts = [
                    [-length / 2, -width / 2], [length / 2, -width / 2],
                    [length / 2, width / 2], [-length / 2, width / 2],
                ];
                return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${tx(p[0])},${ty(p[1])}`).join(' ') + ' Z';
            }
        }
    };

    // Draw small colored rectangles for furniture
    const renderFurniture = () => {
        const furniture = roomData._furniture || [];
        if (furniture.length === 0) return null;
        const scaleX = (viewW - padding * 2) / length;
        const scaleY = (viewH - padding * 2) / width;
        const scale = Math.min(scaleX, scaleY);
        const oX = viewW / 2;
        const oY = viewH / 2;

        return furniture.map((f, i) => (
            <rect
                key={i}
                x={oX + (f.position?.x || 0) * scale - (f.width * scale) / 2}
                y={oY - (f.position?.z || 0) * scale - (f.depth * scale) / 2}
                width={f.width * scale}
                height={f.depth * scale}
                fill={f.color || '#8B7355'}
                opacity={0.7}
                rx={1}
            />
        ));
    };

    return (
        <svg viewBox={`0 0 ${viewW} ${viewH}`} className="w-full h-full" preserveAspectRatio="xMidYMid meet">
            <defs>
                <pattern id={`grid-${shape}`} width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke={darkMode ? '#333' : '#ddd'} strokeWidth="0.5" />
                </pattern>
            </defs>
            <rect width={viewW} height={viewH} fill={darkMode ? '#1a1a1a' : '#eae6e0'} />
            <rect width={viewW} height={viewH} fill={`url(#grid-${shape})`} />
            <path d={buildPath()} fill={floorColor} stroke={darkMode ? '#666' : '#999'} strokeWidth="1.5" />
            {renderFurniture()}
        </svg>
    );
};

// ─── Delete Confirmation Modal ────────────────────────────────
const DeleteConfirmModal = ({ designName, darkMode, onConfirm, onCancel }) => {
    const bg = darkMode ? 'bg-[#2a2a2a]' : 'bg-white';
    const text = darkMode ? 'text-white' : 'text-[#2d2a26]';
    const subtext = darkMode ? 'text-gray-400' : 'text-[#9b9590]';

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className={`w-full max-w-sm rounded-2xl shadow-2xl p-6 ${bg} animate-[fadeIn_0.2s_ease-in-out]`}>
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
                        <LuTrash2 className="w-5 h-5 text-red-500" />
                    </div>
                    <div>
                        <h3 className={`text-lg font-bold ${text}`} style={{ fontFamily: "'Georgia', serif" }}>
                            Delete Design
                        </h3>
                        <p className={`text-xs ${subtext}`}>This action cannot be undone</p>
                    </div>
                </div>
                <p className={`text-sm mb-5 ${subtext}`}>
                    Are you sure you want to delete <span className={`font-semibold ${text}`}>"{designName}"</span>?
                </p>
                <div className="flex gap-3">
                    <button
                        onClick={onCancel}
                        className={`flex-1 py-2.5 rounded-lg border transition-colors cursor-pointer text-sm font-medium ${darkMode ? 'border-[#444] text-gray-400 hover:bg-[#333]' : 'border-[#d4cfc9] text-[#9b9590] hover:bg-[#f5f1eb]'
                            }`}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        className="flex-1 py-2.5 rounded-lg bg-red-500 hover:bg-red-600 text-white font-semibold transition cursor-pointer text-sm"
                    >
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
};

// ─── Profile Dropdown ────────────────────────────────────────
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
                <div className={`absolute right-0 top-12 w-64 rounded-xl shadow-xl border p-4 z-50 animate-[fadeIn_0.2s_ease-in-out] ${darkMode ? 'bg-[#2a2a2a] border-[#3a3a3a]' : 'bg-white border-[#e8e2da]'}`}>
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

// ─── Format date helper ──────────────────────────────────────
const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now - d;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHrs = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHrs < 24) return `${diffHrs} hr${diffHrs > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

// ═══════════════════════════════════════════════════════════════
const Dashboard = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { darkMode, toggleDarkMode } = useTheme();
    const [searchQuery, setSearchQuery] = useState('');
    const [designs, setDesigns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleteTarget, setDeleteTarget] = useState(null); // design to delete
    const [deleting, setDeleting] = useState(false);

    const userInitial = user?.email?.charAt(0)?.toUpperCase() || 'D';

    // ─── Fetch designs on mount ─────────────────────────────────
    useEffect(() => {
        const fetchDesigns = async () => {
            try {
                const { data } = await getUserDesigns();
                setDesigns(data.designs || []);
            } catch (err) {
                console.error('Failed to fetch designs:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchDesigns();
    }, []);

    // ─── Delete design ──────────────────────────────────────────
    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await deleteDesign(deleteTarget._id);
            setDesigns((prev) => prev.filter((d) => d._id !== deleteTarget._id));
            setDeleteTarget(null);
        } catch (err) {
            console.error('Delete failed:', err);
        } finally {
            setDeleting(false);
        }
    };

    // ─── Filter designs by search query ─────────────────────────
    const filteredDesigns = designs.filter((d) =>
        d.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // ─── Theme classes ──────────────────────────────────────────
    const bg = darkMode ? 'bg-[#1a1a1a]' : 'bg-[#f5f1eb]';
    const navBg = darkMode ? 'bg-[#222222] border-[#333]' : 'bg-white border-[#e8e2da]';
    const cardBg = darkMode ? 'bg-[#2a2a2a] border-[#3a3a3a]' : 'bg-white border-[#e8e2da]';
    const textPrimary = darkMode ? 'text-white' : 'text-[#2d2a26]';
    const textSecondary = darkMode ? 'text-gray-400' : 'text-[#9b9590]';
    const inputBg = darkMode
        ? 'bg-[#333] border-[#444] text-white placeholder-gray-500'
        : 'bg-[#f5f1eb] border-[#e0dbd4] text-[#2d2a26] placeholder-[#b0a89e]';

    return (
        <div className={`min-h-screen ${bg} transition-colors duration-300`}>
            {/* ─── Navbar ─────────────────────────────────────────── */}
            <nav className={`sticky top-0 z-50 ${navBg} border-b px-6 py-3 transition-colors duration-300`}>
                <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
                    <h1
                        className="text-2xl font-bold italic text-[#B87A4B]"
                        style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
                    >
                        Vizo
                    </h1>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={toggleDarkMode}
                            className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer ${darkMode
                                    ? 'bg-[#333] border-[#444] hover:bg-[#3a3a3a] text-yellow-300'
                                    : 'bg-[#f5f1eb] border-[#e0dbd4] hover:bg-[#ede9e3] text-[#6b6560]'
                                }`}
                            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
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

            {/* ─── Main Content ──────────────────────────────────── */}
            <main className="max-w-7xl mx-auto px-6 py-8">
                {/* Header row */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
                    <h2
                        className={`text-2xl font-bold ${textPrimary}`}
                        style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
                    >
                        Saved Designs
                    </h2>
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <LuSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#b0a89e]" />
                            <input
                                type="text"
                                placeholder="Search designs..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className={`pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#B87A4B]/30 focus:border-[#B87A4B]/50 transition-all w-56 ${inputBg}`}
                            />
                        </div>
                        <button
                            onClick={() => navigate('/editor')}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B87A4B] hover:bg-[#a56b3f] active:bg-[#9a6540] text-white text-sm font-semibold transition-all cursor-pointer shadow-sm whitespace-nowrap"
                        >
                            <LuPlus className="w-4 h-4" />
                            New Design
                        </button>
                    </div>
                </div>

                {/* Loading state */}
                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="w-8 h-8 border-3 border-[#B87A4B] border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : filteredDesigns.length > 0 ? (
                    /* Design Grid */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredDesigns.map((design) => (
                            <div
                                key={design._id}
                                className={`rounded-2xl border overflow-hidden hover:shadow-lg transition-all duration-300 group ${cardBg}`}
                            >
                                {/* Room Preview Thumbnail */}
                                <div
                                    className="relative h-44 overflow-hidden cursor-pointer"
                                    onClick={() => navigate(`/editor/${design._id}`)}
                                >
                                    <RoomShapePreview
                                        roomData={{
                                            ...design.roomData,
                                            _furniture: design.furniture || [],
                                        }}
                                        darkMode={darkMode}
                                    />
                                    {/* Shape badge */}
                                    <div className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg text-xs font-medium backdrop-blur-sm ${darkMode ? 'bg-black/50 text-gray-300' : 'bg-white/70 text-[#6b6560]'}`}>
                                        <div className="flex items-center gap-1.5">
                                            <LuLayoutDashboard className="w-3 h-3" />
                                            {design.roomData?.shape || 'rectangle'}
                                        </div>
                                    </div>
                                    {/* Furniture count badge */}
                                    {design.furniture?.length > 0 && (
                                        <div className={`absolute top-3 right-3 px-2.5 py-1 rounded-lg text-xs font-medium backdrop-blur-sm ${darkMode ? 'bg-black/50 text-gray-300' : 'bg-white/70 text-[#6b6560]'}`}>
                                            <div className="flex items-center gap-1">
                                                <LuBox className="w-3 h-3" />
                                                {design.furniture.length}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Card Footer */}
                                <div className="p-4 flex items-center justify-between">
                                    <div className="min-w-0 flex-1">
                                        <h3 className={`font-semibold truncate ${textPrimary}`}>
                                            {design.name}
                                        </h3>
                                        <p className={`text-xs mt-1 flex items-center gap-1 ${textSecondary}`}>
                                            <LuClock className="w-3 h-3" />
                                            {formatDate(design.updatedAt)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                        <button
                                            onClick={() => navigate(`/editor/${design._id}`)}
                                            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${darkMode
                                                    ? 'hover:bg-[#333] text-gray-400 hover:text-white'
                                                    : 'hover:bg-[#f5f1eb] text-[#b0a89e] hover:text-[#2d2a26]'
                                                }`}
                                            title="Edit design"
                                        >
                                            <LuPencil className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => setDeleteTarget(design)}
                                            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${darkMode
                                                    ? 'hover:bg-red-500/10 text-gray-400 hover:text-red-400'
                                                    : 'hover:bg-red-50 text-[#b0a89e] hover:text-red-500'
                                                }`}
                                            title="Delete design"
                                        >
                                            <LuTrash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : designs.length === 0 ? (
                    /* Empty state — no designs at all */
                    <div className="flex flex-col items-center justify-center py-20">
                        <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 ${darkMode ? 'bg-[#2a2a2a]' : 'bg-[#ede9e3]'}`}>
                            <LuLayoutDashboard className={`w-8 h-8 ${textSecondary}`} />
                        </div>
                        <p className={`text-lg font-medium ${textPrimary}`}>No designs yet</p>
                        <p className={`text-sm mt-1 mb-4 ${textSecondary}`}>
                            Create your first room design to get started
                        </p>
                        <button
                            onClick={() => navigate('/editor')}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B87A4B] hover:bg-[#a56b3f] text-white text-sm font-semibold transition cursor-pointer"
                        >
                            <LuPlus className="w-4 h-4" />
                            Create Design
                        </button>
                    </div>
                ) : (
                    /* No search results */
                    <div className="flex flex-col items-center justify-center py-20">
                        <LuSearch className={`w-12 h-12 mb-4 ${textSecondary}`} />
                        <p className={`text-lg font-medium ${textPrimary}`}>No designs found</p>
                        <p className={`text-sm mt-1 ${textSecondary}`}>Try a different search term</p>
                    </div>
                )}
            </main>

            {/* Delete Confirmation Modal */}
            {deleteTarget && (
                <DeleteConfirmModal
                    designName={deleteTarget.name}
                    darkMode={darkMode}
                    onConfirm={handleDelete}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}
        </div>
    );
};

export default Dashboard;
