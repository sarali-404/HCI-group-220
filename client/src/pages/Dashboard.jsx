import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// ─── Dummy design data ───────────────────────────────────────
const DUMMY_DESIGNS = [
    {
        id: 1,
        name: 'Smith Living Room',
        editedAt: 'March 8, 2026',
        thumbnail: '/room-living.png',
    },
    {
        id: 2,
        name: 'Johnson Bedroom',
        editedAt: 'March 6, 2026',
        thumbnail: '/room-bedroom.png',
    },
    {
        id: 3,
        name: 'Williams Dining Area',
        editedAt: 'March 4, 2026',
        thumbnail: '/room-dining.png',
    },
    {
        id: 4,
        name: 'Brown Home Office',
        editedAt: 'March 2, 2026',
        thumbnail: '/room-office.png',
    },
    {
        id: 5,
        name: 'Davis Kitchen',
        editedAt: 'February 28, 2026',
        thumbnail: '/room-kitchen.png',
    },
    {
        id: 6,
        name: 'Martinez Living Space',
        editedAt: 'February 25, 2026',
        thumbnail: '/room-plants.png',
    },
];

// ─── Profile Dropdown (click to toggle, click outside to close) ──
const ProfileDropdown = ({ userInitial, user, logout, darkMode, textPrimary, textSecondary }) => {
    const [open, setOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setOpen(false);
            }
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
                    className={`absolute right-0 top-12 w-64 rounded-xl shadow-xl border p-4 z-50 animate-[fadeIn_0.2s_ease-in-out] ${darkMode
                        ? 'bg-[#2a2a2a] border-[#3a3a3a]'
                        : 'bg-white border-[#e8e2da]'
                        }`}
                >
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-[#B87A4B] text-white font-semibold flex items-center justify-center text-sm shrink-0">
                            {userInitial}
                        </div>
                        <div className="min-w-0">
                            <p className={`text-sm font-medium truncate ${textPrimary}`}>
                                {user?.name || 'Designer'}
                            </p>
                            <p className={`text-xs truncate ${textSecondary}`}>
                                {user?.email || 'designer@vizo.com'}
                            </p>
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

const Dashboard = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState('');
    const [darkMode, setDarkMode] = useState(false);

    const userInitial = user?.email?.charAt(0)?.toUpperCase() || 'D';

    // Filter designs by search query
    const filteredDesigns = DUMMY_DESIGNS.filter((design) =>
        design.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Theme classes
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
                    {/* Brand */}
                    <h1
                        className="text-2xl font-bold italic text-[#B87A4B]"
                        style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
                    >
                        Vizo
                    </h1>

                    {/* Right side — theme toggle + profile */}
                    <div className="flex items-center gap-3">
                        {/* Dark / Light toggle */}
                        <button
                            onClick={() => setDarkMode(!darkMode)}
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

                        {/* Profile circle */}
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
                {/* Header row — Title + New Design button + Search */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
                    <h2
                        className={`text-2xl font-bold ${textPrimary}`}
                        style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
                    >
                        Saved Designs
                    </h2>

                    <div className="flex items-center gap-3">
                        {/* Search */}
                        <div className="relative">
                            <svg
                                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#b0a89e]"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                />
                            </svg>
                            <input
                                type="text"
                                placeholder="Search designs..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className={`pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#B87A4B]/30 focus:border-[#B87A4B]/50 transition-all w-56 ${inputBg}`}
                            />
                        </div>

                        {/* New Design */}
                        <button
                            onClick={() => navigate('/editor')}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B87A4B] hover:bg-[#a56b3f] active:bg-[#9a6540] text-white text-sm font-semibold transition-all cursor-pointer shadow-sm whitespace-nowrap"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            New Design
                        </button>
                    </div>
                </div>

                {/* Design Grid */}
                {filteredDesigns.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredDesigns.map((design) => (
                            <div
                                key={design.id}
                                className={`rounded-2xl border overflow-hidden hover:shadow-lg transition-all duration-300 group ${cardBg}`}
                            >
                                {/* Thumbnail */}
                                <div className="relative h-52 overflow-hidden">
                                    <img
                                        src={design.thumbnail}
                                        alt={design.name}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                </div>

                                {/* Card Footer */}
                                <div className="p-4 flex items-center justify-between">
                                    <div>
                                        <h3 className={`font-semibold ${textPrimary}`}>
                                            {design.name}
                                        </h3>
                                        <p className={`text-sm mt-0.5 ${textSecondary}`}>
                                            Edited {design.editedAt}
                                        </p>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-1.5">
                                        {/* Edit */}
                                        <button
                                            onClick={() => navigate(`/editor/${design.id}`)}
                                            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${darkMode
                                                ? 'hover:bg-[#333] text-gray-400 hover:text-white'
                                                : 'hover:bg-[#f5f1eb] text-[#b0a89e] hover:text-[#2d2a26]'
                                                }`}
                                            title="Edit design"
                                        >
                                            <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                        </button>
                                        {/* Delete */}
                                        <button
                                            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${darkMode
                                                ? 'hover:bg-red-500/10 text-gray-400 hover:text-red-400'
                                                : 'hover:bg-red-50 text-[#b0a89e] hover:text-red-500'
                                                }`}
                                            title="Delete design"
                                        >
                                            <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    /* Empty search state */
                    <div className="flex flex-col items-center justify-center py-20">
                        <svg className={`w-16 h-16 mb-4 ${textSecondary}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <p className={`text-lg font-medium ${textPrimary}`}>No designs found</p>
                        <p className={`text-sm mt-1 ${textSecondary}`}>
                            Try a different search term
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
};

export default Dashboard;
