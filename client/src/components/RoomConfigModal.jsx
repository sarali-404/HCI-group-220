import { useState, useEffect } from 'react';

const WALL_COLORS = [
    { name: 'White', value: '#ffffff' },
    { name: 'Cream', value: '#F5F5DC' },
    { name: 'Light Gray', value: '#C0C0C0' },
    { name: 'Sage', value: '#8FBC8F' },
    { name: 'Sky', value: '#ADD8E6' },
    { name: 'Blush', value: '#FFE4E1' },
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
                    wallColor, floorColor: '#cccccc',
                };
                break;
            case 'l-shape':
                config = {
                    length: Number(lMainLength), width: Number(lMainWidth), height: 3, shape,
                    lCutWidth: Number(lCutWidth), lCutDepth: Number(lCutDepth),
                    wallColor, floorColor: '#cccccc',
                };
                break;
            case 't-shape':
                config = {
                    length: Number(tBarLength), width: Number(tBarWidth) + Number(tStemWidth), height: 3, shape,
                    tBarLength: Number(tBarLength), tBarWidth: Number(tBarWidth),
                    tStemLength: Number(tStemLength), tStemWidth: Number(tStemWidth),
                    wallColor, floorColor: '#cccccc',
                };
                break;
            case 'rectangle':
            default:
                config = {
                    length: Number(length), width: Number(width), height: 3, shape,
                    wallColor, floorColor: '#cccccc',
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
