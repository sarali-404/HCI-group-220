import { useState, useEffect } from 'react';
import { getFurniture } from '../services/api';

const CATEGORY_ICONS = {
    Tables: '🍽️',
    Chairs: '🪑',
    Sofas: '🛋️',
    Lighting: '💡',
    Storage: '📚',
    Decor: '🪴',
};

const FurnitureCatalog = ({ onAddFurniture, darkMode }) => {
    const [furniture, setFurniture] = useState({});
    const [expandedCategory, setExpandedCategory] = useState(null);
    const [loading, setLoading] = useState(true);

    const bg = darkMode ? 'bg-[#1e1e1e]' : 'bg-white';
    const borderColor = darkMode ? 'border-[#333]' : 'border-[#e8e2da]';
    const text = darkMode ? 'text-white' : 'text-[#2d2a26]';
    const subtext = darkMode ? 'text-gray-400' : 'text-[#9b9590]';
    const hoverBg = darkMode ? 'hover:bg-[#2a2a2a]' : 'hover:bg-[#f5f1eb]';
    const catBg = darkMode ? 'bg-[#252525]' : 'bg-[#faf8f5]';

    useEffect(() => {
        const fetchFurniture = async () => {
            try {
                const { data } = await getFurniture();
                setFurniture(data.furniture);
                // Expand first category by default
                const categories = Object.keys(data.furniture);
                if (categories.length > 0) setExpandedCategory(categories[0]);
            } catch (err) {
                console.error('Failed to fetch furniture:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchFurniture();
    }, []);

    if (loading) {
        return (
            <div className={`w-64 border-r ${borderColor} ${bg} p-4 flex items-center justify-center`}>
                <div className="w-6 h-6 border-2 border-[#B87A4B] border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className={`w-64 border-r ${borderColor} ${bg} flex flex-col h-full overflow-hidden`}>
            <h2
                className={`text-lg font-bold px-4 pt-4 pb-2 ${text}`}
                style={{ fontFamily: "'Georgia', serif" }}
            >
                Furniture Catalog
            </h2>

            <div className="flex-1 overflow-y-auto px-2 pb-4">
                {Object.entries(furniture).map(([category, items]) => (
                    <div key={category} className="mb-1">
                        {/* Category Header */}
                        <button
                            onClick={() =>
                                setExpandedCategory(expandedCategory === category ? null : category)
                            }
                            className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition cursor-pointer ${catBg} ${text} ${hoverBg}`}
                        >
                            <span>{CATEGORY_ICONS[category] || '📦'}</span>
                            <span className="flex-1 text-left">{category}</span>
                            <svg
                                className={`w-4 h-4 transition-transform ${expandedCategory === category ? 'rotate-180' : ''
                                    }`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>

                        {/* Items */}
                        {expandedCategory === category && (
                            <div className="mt-1 space-y-0.5 animate-[fadeIn_0.2s_ease-in-out]">
                                {items.map((item) => (
                                    <div
                                        key={item._id}
                                        className={`flex items-center gap-3 pl-4 pr-2 py-2.5 rounded-lg transition ${hoverBg} group`}
                                    >
                                        <span className="text-xl w-8 text-center">{item.icon}</span>
                                        <div className="flex-1 min-w-0">
                                            <p className={`text-sm font-medium truncate ${text}`}>{item.name}</p>
                                            <p className={`text-xs ${subtext}`}>${item.price.toFixed(2)}</p>
                                        </div>
                                        <button
                                            onClick={() => onAddFurniture(item)}
                                            className="w-7 h-7 rounded-md bg-[#B87A4B]/10 text-[#B87A4B] hover:bg-[#B87A4B] hover:text-white flex items-center justify-center transition cursor-pointer opacity-0 group-hover:opacity-100"
                                            title={`Add ${item.name}`}
                                        >
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                            </svg>
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default FurnitureCatalog;
