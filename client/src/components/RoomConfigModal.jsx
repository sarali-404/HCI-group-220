import { useState, useEffect } from 'react';

const WALL_COLORS = [
    { name: 'White', value: '#ffffff' },
    { name: 'Cream', value: '#F5F5DC' },
    { name: 'Light Gray', value: '#C0C0C0' },
    { name: 'Sage', value: '#8FBC8F' },
    { name: 'Sky', value: '#ADD8E6' },
    { name: 'Blush', value: '#FFE4E1' },
];

const FLOOR_MATERIALS = [
    {
        name: 'Cement', value: 'cement',
        color: '#B0A89A',
        bg: 'linear-gradient(135deg, #B0A89A 0%, #A39B8F 30%, #C2BAB0 60%, #9E978B 100%)',
    },
    {
        name: 'Tiles', value: 'tiles',
        color: '#D4C9BE',
        bg: 'repeating-conic-gradient(#E8DDD2 0% 25%, #C9BEB3 0% 50%) 0 0 / 20px 20px',
    },
    {
        name: 'Wood', value: 'wood',
        color: '#A0784C',
        bg: 'linear-gradient(90deg, #8B6914 0%, #A0784C 15%, #6B4F12 30%, #9C7A3C 45%, #7A5B1E 60%, #A0784C 75%, #8B6914 100%)',
    },
    {
        name: 'Marble', value: 'marble',
        color: '#F0ECE8',
        bg: 'linear-gradient(135deg, #F5F5F5 0%, #E0E0E0 20%, #F8F8F8 40%, #D0D0D0 55%, #F0F0F0 70%, #E8E8E8 100%)',
    },
    {
        name: 'Carpet', value: 'carpet',
        color: '#7B6B5D',
        bg: 'linear-gradient(135deg, #7B6B5D 0%, #8C7B6D 30%, #6B5B4D 60%, #8A7869 100%)',
    },
    {
        name: 'Concrete', value: 'concrete',
        color: '#9E9E9E',
        bg: 'linear-gradient(135deg, #9E9E9E 0%, #ABABAB 25%, #8A8A8A 50%, #B0B0B0 75%, #929292 100%)',
    },
];

const FLOOR_COLORS = [
    { name: 'Default', value: '#cccccc' },
    { name: 'Warm Gray', value: '#B0A89A' },
    { name: 'Light Oak', value: '#C4A86B' },
    { name: 'Walnut', value: '#6B4F12' },
    { name: 'Cream', value: '#F5F0E6' },
    { name: 'Slate', value: '#708090' },
];

const SHAPE_OPTIONS = [
    { value: 'rectangle', label: 'Rectangle', desc: 'Standard rectangular room' },
    { value: 'square', label: 'Square', desc: 'Equal-sided room' },
    { value: 'l-shape', label: 'L-Shape', desc: 'L-shaped corner room' },
    { value: 't-shape', label: 'T-Shape', desc: 'T-shaped room with alcove' },
];

const RoomConfigModal = ({ onGenerate, onClose, darkMode, initialData }) => {
    const [shape, setShape] = useState(initialData?.shape || 'rectangle');
    const [wallColor, setWallColor] = useState(initialData?.wallColor || '#ffffff');
    const [floorMaterial, setFloorMaterial] = useState(initialData?.floorMaterial || 'cement');
    const [floorColor, setFloorColor] = useState(initialData?.floorColor || '#cccccc');

    // Rectangle / default dims
    const [length, setLength] = useState(initialData?.length || 8);
    const [width, setWidth] = useState(initialData?.width || 6);
    // Square side
    const [side, setSide] = useState(initialData?.side || Math.min(initialData?.length || 6, initialData?.width || 6));
    // L-shape dims
    const [lMainLength, setLMainLength] = useState(initialData?.length || 8);
    const [lMainWidth, setLMainWidth] = useState(initialData?.width || 6);
    const [lCutWidth, setLCutWidth] = useState(initialData?.lCutWidth || 3);
    const [lCutDepth, setLCutDepth] = useState(initialData?.lCutDepth || 2.5);
    // T-shape dims
    const [tBarLength, setTBarLength] = useState(initialData?.length || 8);
    const [tBarWidth, setTBarWidth] = useState(initialData?.tBarWidth || 2);
    const [tStemLength, setTStemLength] = useState(initialData?.tStemLength || 3);
    const [tStemWidth, setTStemWidth] = useState(initialData?.tStemWidth || 4);

    const bg = darkMode ? 'bg-[#2a2a2a]' : 'bg-white';
    const text = darkMode ? 'text-white' : 'text-[#2d2a26]';
    const subtext = darkMode ? 'text-gray-400' : 'text-[#9b9590]';
    const inputCls = darkMode
        ? 'bg-[#333] border-[#444] text-white'
        : 'bg-white border-[#d4cfc9] text-[#2d2a26]';
    const shapeBtnCls = (active) => darkMode
        ? `border-2 rounded-xl p-3 cursor-pointer transition-all ${active ? 'border-[#B87A4B] bg-[#B87A4B]/10' : 'border-[#444] hover:border-[#666]'}`
        : `border-2 rounded-xl p-3 cursor-pointer transition-all ${active ? 'border-[#B87A4B] bg-[#B87A4B]/5' : 'border-[#d4cfc9] hover:border-[#b5b0a9]'}`;

    const handleSubmit = (e) => {
        e.preventDefault();
        let config;

        switch (shape) {
            case 'square':
                config = {
                    length: Number(side), width: Number(side), height: 3, shape,
                    wallColor, floorColor, floorMaterial,
                };
                break;
            case 'l-shape':
                config = {
                    length: Number(lMainLength), width: Number(lMainWidth), height: 3, shape,
                    lCutWidth: Number(lCutWidth), lCutDepth: Number(lCutDepth),
                    wallColor, floorColor, floorMaterial,
                };
                break;
            case 't-shape':
                config = {
                    length: Number(tBarLength), width: Number(tBarWidth) + Number(tStemWidth), height: 3, shape,
                    tBarLength: Number(tBarLength), tBarWidth: Number(tBarWidth),
                    tStemLength: Number(tStemLength), tStemWidth: Number(tStemWidth),
                    wallColor, floorColor, floorMaterial,
                };
                break;
            case 'rectangle':
            default:
                config = {
                    length: Number(length), width: Number(width), height: 3, shape,
                    wallColor, floorColor, floorMaterial,
                };
                break;
        }
        onGenerate(config);
    };

    const InputField = ({ label, value, onChange, min = 2, max = 20 }) => (
        <div>
            <label className={`block text-sm font-medium mb-1 ${subtext}`}>{label}</label>
            <input
                type="number"
                min={min} max={max} step="0.5"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#B87A4B]/30 focus:border-[#B87A4B]/50 transition ${inputCls}`}
            />
        </div>
    );

    const renderDimensionInputs = () => {
        switch (shape) {
            case 'square':
                return (
                    <div className="grid grid-cols-1 gap-4">
                        <InputField label="Side Length (m)" value={side} onChange={setSide} />
                    </div>
                );
            case 'l-shape':
                return (
                    <div className="space-y-3">
                        <p className={`text-xs ${subtext}`}>Main rectangle + cutout corner</p>
                        <div className="grid grid-cols-2 gap-4">
                            <InputField label="Total Length (m)" value={lMainLength} onChange={setLMainLength} />
                            <InputField label="Total Width (m)" value={lMainWidth} onChange={setLMainWidth} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <InputField label="Cut Width (m)" value={lCutWidth} onChange={setLCutWidth} min={1} max={10} />
                            <InputField label="Cut Depth (m)" value={lCutDepth} onChange={setLCutDepth} min={1} max={10} />
                        </div>
                    </div>
                );
            case 't-shape':
                return (
                    <div className="space-y-3">
                        <p className={`text-xs ${subtext}`}>Top bar + bottom stem</p>
                        <div className="grid grid-cols-2 gap-4">
                            <InputField label="Bar Length (m)" value={tBarLength} onChange={setTBarLength} />
                            <InputField label="Bar Width (m)" value={tBarWidth} onChange={setTBarWidth} min={1} max={10} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <InputField label="Stem Length (m)" value={tStemLength} onChange={setTStemLength} min={1} max={10} />
                            <InputField label="Stem Width (m)" value={tStemWidth} onChange={setTStemWidth} min={1} max={15} />
                        </div>
                    </div>
                );
            case 'rectangle':
            default:
                return (
                    <div className="grid grid-cols-2 gap-4">
                        <InputField label="Length (m)" value={length} onChange={setLength} />
                        <InputField label="Width (m)" value={width} onChange={setWidth} />
                    </div>
                );
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className={`w-full max-w-md rounded-2xl shadow-2xl p-6 ${bg} animate-[fadeIn_0.2s_ease-in-out] max-h-[90vh] overflow-y-auto`}>
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <h2 className={`text-xl font-bold ${text}`} style={{ fontFamily: "'Georgia', serif" }}>
                        Configure Room
                    </h2>
                    <button onClick={onClose} className={`${subtext} hover:${text} transition-colors cursor-pointer text-xl`}>
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* 1. Room Shape (first) */}
                    <div>
                        <label className={`block text-sm font-medium mb-2 ${subtext}`}>Room Shape</label>
                        <div className="grid grid-cols-2 gap-3">
                            {SHAPE_OPTIONS.map((s) => (
                                <button
                                    key={s.value}
                                    type="button"
                                    onClick={() => setShape(s.value)}
                                    className={shapeBtnCls(shape === s.value)}
                                >
                                    <p className={`text-sm font-semibold ${text}`}>{s.label}</p>
                                    <p className={`text-xs mt-0.5 ${subtext}`}>{s.desc}</p>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 2. Dynamic Dimensions */}
                    <div>
                        <label className={`block text-sm font-medium mb-2 ${subtext}`}>Dimensions</label>
                        {renderDimensionInputs()}
                    </div>

                    {/* 3. Wall Paint */}
                    <div>
                        <label className={`block text-sm font-medium mb-2 ${subtext}`}>Wall Paint</label>
                        <div className="flex gap-3">
                            {WALL_COLORS.map((c) => (
                                <button
                                    key={c.value}
                                    type="button"
                                    onClick={() => setWallColor(c.value)}
                                    title={c.name}
                                    className={`w-10 h-10 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer ${wallColor === c.value ? 'border-[#B87A4B] scale-110' : 'border-gray-300'
                                        }`}
                                    style={{ backgroundColor: c.value }}
                                />
                            ))}
                        </div>
                    </div>

                    {/* 4. Floor Material */}
                    <div>
                        <label className={`block text-sm font-medium mb-2 ${subtext}`}>Floor Material</label>
                        <div className="grid grid-cols-3 gap-2">
                            {FLOOR_MATERIALS.map((m) => {
                                const isActive = floorMaterial === m.value;
                                return (
                                    <button
                                        key={m.value}
                                        type="button"
                                        onClick={() => {
                                            setFloorMaterial(m.value);
                                            setFloorColor(m.color);
                                        }}
                                        className={`flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-xl border-2 text-xs transition cursor-pointer ${
                                            isActive
                                                ? 'border-[#B87A4B] bg-[#B87A4B]/10'
                                                : darkMode
                                                    ? 'border-[#444] hover:border-[#666]'
                                                    : 'border-[#d4cfc9] hover:border-[#b5b0a9]'
                                        }`}
                                    >
                                        <div
                                            className="w-10 h-10 rounded-lg border border-gray-300/40 shadow-sm"
                                            style={{ background: m.bg }}
                                        />
                                        <span className={`font-medium ${isActive ? 'text-[#B87A4B]' : text}`}>{m.name}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* 5. Floor Color Tint */}
                    <div>
                        <label className={`block text-sm font-medium mb-2 ${subtext}`}>Floor Color</label>
                        <div className="flex gap-3 items-center">
                            {FLOOR_COLORS.map((c) => (
                                <button
                                    key={c.value}
                                    type="button"
                                    onClick={() => setFloorColor(c.value)}
                                    title={c.name}
                                    className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer ${
                                        floorColor === c.value ? 'border-[#B87A4B] scale-110' : 'border-gray-300'
                                    }`}
                                    style={{ backgroundColor: c.value }}
                                />
                            ))}
                            <input
                                type="color"
                                value={floorColor}
                                onChange={(e) => setFloorColor(e.target.value)}
                                className="w-8 h-8 rounded-full cursor-pointer border-0"
                                title="Custom color"
                            />
                        </div>
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        className="w-full py-3.5 rounded-lg bg-[#B87A4B] hover:bg-[#a56b3f] text-white font-semibold transition cursor-pointer"
                    >
                        Generate Canvas
                    </button>
                </form>
            </div>
        </div>
    );
};

export default RoomConfigModal;
