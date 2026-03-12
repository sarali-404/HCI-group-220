import { getItemIcon } from '../utils/furnitureIcons';
import { LuSave, LuTrash2, LuLayoutGrid } from 'react-icons/lu';

const MATERIALS = [
    {
        name: 'Wood', value: 'wood',
        bg: 'linear-gradient(135deg, #8B6914 0%, #A0784C 25%, #6B4F12 50%, #9C7A3C 75%, #7A5B1E 100%)',
    },
    {
        name: 'Metal', value: 'metal',
        bg: 'linear-gradient(135deg, #9CA3AF 0%, #D1D5DB 30%, #6B7280 50%, #CBD5E1 70%, #71797E 100%)',
    },
    {
        name: 'Fabric', value: 'fabric',
        bg: 'linear-gradient(135deg, #6B5B95 0%, #7E6DAE 30%, #5A4C82 60%, #8374B0 100%)',
        extra: 'background-size: 4px 4px',
    },
    {
        name: 'Leather', value: 'leather',
        bg: 'linear-gradient(135deg, #654321 0%, #7B5733 30%, #4E3419 55%, #6E4A28 80%, #593B1F 100%)',
    },
    {
        name: 'Glass', value: 'glass',
        bg: 'linear-gradient(135deg, rgba(168,216,234,0.6) 0%, rgba(255,255,255,0.8) 30%, rgba(168,216,234,0.4) 60%, rgba(240,248,255,0.7) 100%)',
    },
    {
        name: 'Marble', value: 'marble',
        bg: 'linear-gradient(135deg, #F5F5F5 0%, #E0E0E0 20%, #F8F8F8 40%, #D0D0D0 55%, #F0F0F0 70%, #E8E8E8 100%)',
    },
    {
        name: 'Plastic', value: 'plastic',
        bg: 'linear-gradient(135deg, #FF6F61 0%, #FF8A7D 40%, #E55A4F 70%, #FF7B6E 100%)',
    },
    {
        name: 'Concrete', value: 'concrete',
        bg: 'linear-gradient(135deg, #9E9E9E 0%, #ABABAB 25%, #8A8A8A 50%, #B0B0B0 75%, #929292 100%)',
    },
];

const TransformPanel = ({ selectedItem, onUpdate, onSave, saving, saveSuccess, darkMode, designName, onNameChange, onChangeRoomLayout, showCeiling, onToggleCeiling }) => {
    const bg = darkMode ? 'bg-[#1e1e1e]' : 'bg-white';
    const borderColor = darkMode ? 'border-[#333]' : 'border-[#e8e2da]';
    const text = darkMode ? 'text-white' : 'text-[#2d2a26]';
    const subtext = darkMode ? 'text-gray-400' : 'text-[#9b9590]';
    const sliderTrack = darkMode ? 'accent-[#B87A4B]' : 'accent-[#B87A4B]';
    const inputCls = darkMode
        ? 'bg-[#333] border-[#444] text-white'
        : 'bg-[#f5f1eb] border-[#e0dbd4] text-[#2d2a26]';

    return (
        <div className={`w-64 border-l ${borderColor} ${bg} flex flex-col h-full overflow-y-auto`}>
            <div className="p-4 space-y-5">
                {/* Design Name */}
                <div>
                    <label className={`block text-sm font-medium mb-1 ${subtext}`}>Design Name</label>
                    <input
                        type="text"
                        value={designName}
                        onChange={(e) => onNameChange(e.target.value)}
                        placeholder="Untitled Design"
                        className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[#B87A4B]/30 transition ${inputCls}`}
                    />
                </div>

                {/* Change Room Layout button */}
                <button
                    onClick={onChangeRoomLayout}
                    className={`w-full flex items-center justify-center gap-2 py-2.5 text-sm rounded-lg border transition cursor-pointer ${darkMode
                            ? 'border-[#444] text-gray-300 hover:bg-[#333] hover:text-white'
                            : 'border-[#d4cfc9] text-[#6b6560] hover:bg-[#f5f1eb] hover:text-[#2d2a26]'
                        }`}
                >
                    <LuLayoutGrid className="w-4 h-4" />
                    Change Room Layout
                </button>

                {/* Ceiling Toggle */}
                <div className="flex items-center justify-between">
                    <span className={`text-sm font-medium ${subtext}`}>Show Ceiling</span>
                    <button
                        onClick={onToggleCeiling}
                        className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                            showCeiling
                                ? 'bg-[#B87A4B]'
                                : darkMode ? 'bg-[#444]' : 'bg-[#d4cfc9]'
                        }`}
                    >
                        <span
                            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                                showCeiling ? 'translate-x-5' : 'translate-x-0'
                            }`}
                        />
                    </button>
                </div>

                <hr className={borderColor} />

                {/* Transform (only when item selected) */}
                {selectedItem ? (
                    <>
                        <h3 className={`text-lg font-bold ${text}`} style={{ fontFamily: "'Georgia', serif" }}>
                            Transform
                        </h3>
                        <p className={`text-xs ${subtext} -mt-3 flex items-center gap-1.5`}>{(() => { const Icon = getItemIcon(selectedItem.name); return <Icon className="w-3.5 h-3.5 text-[#B87A4B]" />; })()} {selectedItem.name}</p>

                        {/* Scale */}
                        <div>
                            <div className="flex justify-between mb-1">
                                <span className={`text-sm ${subtext}`}>Scale</span>
                                <span className={`text-sm ${text}`}>{selectedItem.scale.toFixed(1)}x</span>
                            </div>
                            <input
                                type="range"
                                min="0.3" max="3" step="0.1"
                                value={selectedItem.scale}
                                onChange={(e) => onUpdate({ scale: Number(e.target.value) })}
                                className={`w-full h-1.5 rounded-full cursor-pointer ${sliderTrack}`}
                            />
                        </div>

                        {/* Rotation */}
                        <div>
                            <div className="flex justify-between mb-1">
                                <span className={`text-sm ${subtext}`}>Rotation</span>
                                <span className={`text-sm ${text}`}>{Math.round(selectedItem.rotation)}°</span>
                            </div>
                            <input
                                type="range"
                                min="0" max="360" step="5"
                                value={selectedItem.rotation}
                                onChange={(e) => onUpdate({ rotation: Number(e.target.value) })}
                                className={`w-full h-1.5 rounded-full cursor-pointer ${sliderTrack}`}
                            />
                        </div>

                        {/* X Position */}
                        <div>
                            <div className="flex justify-between mb-1">
                                <span className={`text-sm ${subtext}`}>X Position</span>
                                <span className={`text-sm ${text}`}>{(selectedItem.position.x * 100 / 10).toFixed(0)}%</span>
                            </div>
                            <input
                                type="range"
                                min="-10" max="10" step="0.1"
                                value={selectedItem.position.x}
                                onChange={(e) => onUpdate({ position: { ...selectedItem.position, x: Number(e.target.value) } })}
                                className={`w-full h-1.5 rounded-full cursor-pointer ${sliderTrack}`}
                            />
                        </div>

                        {/* Y Position (Z in 3D) */}
                        <div>
                            <div className="flex justify-between mb-1">
                                <span className={`text-sm ${subtext}`}>Y Position</span>
                                <span className={`text-sm ${text}`}>{(selectedItem.position.z * 100 / 10).toFixed(0)}%</span>
                            </div>
                            <input
                                type="range"
                                min="-10" max="10" step="0.1"
                                value={selectedItem.position.z}
                                onChange={(e) => onUpdate({ position: { ...selectedItem.position, z: Number(e.target.value) } })}
                                className={`w-full h-1.5 rounded-full cursor-pointer ${sliderTrack}`}
                            />
                        </div>

                        {/* Height off floor (Y in 3D) */}
                        <div>
                            <div className="flex justify-between mb-1">
                                <span className={`text-sm ${subtext}`}>Height ↕ (off floor)</span>
                                <span className={`text-sm ${text}`}>{(selectedItem.position.y ?? 0).toFixed(2)}m</span>
                            </div>
                            <input
                                type="range"
                                min="0" max="3" step="0.05"
                                value={selectedItem.position.y ?? 0}
                                onChange={(e) => onUpdate({ position: { ...selectedItem.position, y: Number(e.target.value) } })}
                                className={`w-full h-1.5 rounded-full cursor-pointer ${sliderTrack}`}
                            />
                            <p className={`text-xs mt-0.5 ${subtext}`}>Lift for walls, shelves, table-top items</p>
                        </div>

                        {/* Color */}
                        <div>
                            <span className={`text-sm ${subtext}`}>Color</span>
                            <div className="flex items-center gap-2 mt-1">
                                <input
                                    type="color"
                                    value={selectedItem.color}
                                    onChange={(e) => onUpdate({ color: e.target.value })}
                                    className="w-10 h-10 rounded-lg cursor-pointer border-0"
                                />
                                <span className={`text-sm ${text} uppercase`}>{selectedItem.color}</span>
                            </div>
                        </div>

                        {/* Material Selection */}
                        <div>
                            <span className={`text-sm ${subtext}`}>Material</span>
                            <div className="grid grid-cols-4 gap-1.5 mt-2">
                                {MATERIALS.map((m) => {
                                    const isActive = selectedItem.material === m.value;
                                    return (
                                        <button
                                            key={m.value}
                                            onClick={() => onUpdate({ material: m.value })}
                                            title={m.name}
                                            className={`flex flex-col items-center gap-1 py-2 px-1 rounded-lg text-xs transition cursor-pointer ${isActive
                                                    ? 'bg-[#B87A4B]/15 text-[#B87A4B] ring-1 ring-[#B87A4B]'
                                                    : darkMode
                                                        ? 'hover:bg-[#333] text-gray-400'
                                                        : 'hover:bg-[#f5f1eb] text-[#9b9590]'
                                                }`}
                                        >
                                            <div
                                                className="w-7 h-7 rounded-md border border-gray-300/50 shadow-sm"
                                                style={{ background: m.bg }}
                                            />
                                            <span className="truncate w-full text-center" style={{ fontSize: '10px' }}>{m.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Delete selected */}
                        <button
                            onClick={() => onUpdate({ _delete: true })}
                            className="w-full py-2 text-sm rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors cursor-pointer flex items-center justify-center gap-2"
                        >
                            <LuTrash2 className="w-3.5 h-3.5" />
                            Remove Furniture
                        </button>
                    </>
                ) : (
                    <div className={`text-center py-8 ${subtext}`}>
                        <p className="text-sm">Select a furniture item on the canvas to transform it</p>
                    </div>
                )}
            </div>

            {/* Save button at bottom */}
            <div className="mt-auto p-4 border-t border-inherit space-y-2">
                {/* Save success message */}
                {saveSuccess && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-green-500/10 text-green-500 text-sm font-medium animate-[fadeIn_0.3s_ease-in-out]">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Design saved successfully!
                    </div>
                )}
                <button
                    onClick={onSave}
                    disabled={saving}
                    className="w-full py-3 rounded-lg bg-[#B87A4B] hover:bg-[#a56b3f] text-white font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {saving ? (
                        <>
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Saving...
                        </>
                    ) : (
                        <>
                            <LuSave className="w-4 h-4" />
                            Save Design
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

export default TransformPanel;
