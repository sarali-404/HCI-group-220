const TransformPanel = ({ selectedItem, onUpdate, onSave, saving, darkMode, designName, onNameChange }) => {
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

                <hr className={borderColor} />

                {/* Transform (only when item selected) */}
                {selectedItem ? (
                    <>
                        <h3 className={`text-lg font-bold ${text}`} style={{ fontFamily: "'Georgia', serif" }}>
                            Transform
                        </h3>
                        <p className={`text-xs ${subtext} -mt-3`}>{selectedItem.icon} {selectedItem.name}</p>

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

                        {/* Delete selected */}
                        <button
                            onClick={() => onUpdate({ _delete: true })}
                            className="w-full py-2 text-sm rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors cursor-pointer"
                        >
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
            <div className="mt-auto p-4 border-t border-inherit">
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
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                            </svg>
                            Save Design
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

export default TransformPanel;
