import { useState } from 'react';

const WALL_COLORS = [
    { name: 'White', value: '#ffffff' },
    { name: 'Cream', value: '#F5F5DC' },
    { name: 'Light Gray', value: '#C0C0C0' },
    { name: 'Sage', value: '#8FBC8F' },
    { name: 'Sky', value: '#ADD8E6' },
    { name: 'Blush', value: '#FFE4E1' },
];

const RoomConfigModal = ({ onGenerate, onClose, darkMode }) => {
    const [length, setLength] = useState(8);
    const [width, setWidth] = useState(6);
    const [shape, setShape] = useState('rectangle');
    const [wallColor, setWallColor] = useState('#ffffff');

    const bg = darkMode ? 'bg-[#2a2a2a]' : 'bg-white';
    const text = darkMode ? 'text-white' : 'text-[#2d2a26]';
    const subtext = darkMode ? 'text-gray-400' : 'text-[#9b9590]';
    const inputCls = darkMode
        ? 'bg-[#333] border-[#444] text-white'
        : 'bg-white border-[#d4cfc9] text-[#2d2a26]';

    const handleSubmit = (e) => {
        e.preventDefault();
        onGenerate({
            length: Number(length),
            width: Number(width),
            height: 3,
            shape,
            wallColor,
            floorColor: '#cccccc',
        });
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className={`w-full max-w-md rounded-2xl shadow-2xl p-6 ${bg} animate-[fadeIn_0.2s_ease-in-out]`}>
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <h2 className={`text-xl font-bold ${text}`} style={{ fontFamily: "'Georgia', serif" }}>
                        Configure Room Dimensions
                    </h2>
                    <button onClick={onClose} className={`${subtext} hover:${text} transition-colors cursor-pointer text-xl`}>
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Length / Width */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${subtext}`}>Length (m)</label>
                            <input
                                type="number"
                                min="2" max="20" step="0.5"
                                value={length}
                                onChange={(e) => setLength(e.target.value)}
                                className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#B87A4B]/30 focus:border-[#B87A4B]/50 transition ${inputCls}`}
                            />
                        </div>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${subtext}`}>Width (m)</label>
                            <input
                                type="number"
                                min="2" max="20" step="0.5"
                                value={width}
                                onChange={(e) => setWidth(e.target.value)}
                                className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#B87A4B]/30 focus:border-[#B87A4B]/50 transition ${inputCls}`}
                            />
                        </div>
                    </div>

                    {/* Room Shape */}
                    <div>
                        <label className={`block text-sm font-medium mb-1 ${subtext}`}>Room Shape</label>
                        <select
                            value={shape}
                            onChange={(e) => setShape(e.target.value)}
                            className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#B87A4B]/30 focus:border-[#B87A4B]/50 transition cursor-pointer ${inputCls}`}
                        >
                            <option value="rectangle">Rectangle</option>
                            <option value="square">Square</option>
                            <option value="l-shape">L-Shape</option>
                            <option value="t-shape">T-Shape</option>
                        </select>
                    </div>

                    {/* Wall Paint */}
                    <div>
                        <label className={`block text-sm font-medium mb-2 ${subtext}`}>Initial Wall Paint</label>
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
