import { useState, useEffect } from 'react';
import { getFurniture } from '../services/api';
import { CATEGORY_ICONS, getItemIcon } from '../utils/furnitureIcons';
import { LuSearch, LuPlus, LuChevronDown, LuPackage, LuX, LuGripVertical } from 'react-icons/lu';

const FurnitureCatalog = ({ onAddFurniture, darkMode }) => {
    const [furniture, setFurniture] = useState({});
    const [expandedCategory, setExpandedCategory] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    const bg = darkMode ? 'bg-[#1e1e1e]' : 'bg-white';
    const borderColor = darkMode ? 'border-[#333]' : 'border-[#e8e2da]';
    const text = darkMode ? 'text-white' : 'text-[#2d2a26]';
    const subtext = darkMode ? 'text-gray-400' : 'text-[#9b9590]';
    const hoverBg = darkMode ? 'hover:bg-[#2a2a2a]' : 'hover:bg-[#f5f1eb]';
    const catBg = darkMode ? 'bg-[#252525]' : 'bg-[#faf8f5]';
    const inputBg = darkMode ? 'bg-[#2a2a2a] border-[#3a3a3a] text-white placeholder-gray-500' : 'bg-[#f5f1eb] border-[#e0dbd4] text-[#2d2a26] placeholder-[#b5b0a9]';

    useEffect(() => {
        const fetchFurniture = async () => {
            try {
                const { data } = await getFurniture();
                setFurniture(data.furniture);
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

    // Filter furniture by search query
    const filteredFurniture = searchQuery.trim()
        ? Object.entries(furniture).reduce((acc, [category, items]) => {
            const filtered = items.filter((item) =>
                item.name.toLowerCase().includes(searchQuery.toLowerCase())
            );
            if (filtered.length > 0) acc[category] = filtered;
            return acc;
        }, {})
        : furniture;

    // When searching, expand all matching categories
    const isExpanded = (category) =>
        searchQuery.trim() ? true : expandedCategory === category;

    // Search result counts
    const totalFilteredItems = Object.values(filteredFurniture).reduce((sum, items) => sum + items.length, 0);
    const totalFilteredCategories = Object.keys(filteredFurniture).length;

    // Drag handler for catalog items
    const handleDragStart = (e, item) => {
        e.dataTransfer.setData('application/json', JSON.stringify(item));
        e.dataTransfer.effectAllowed = 'copy';
    };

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

            {/* Search Bar */}
            <div className="px-3 pb-1">
                <div className="relative">
                    <LuSearch className={`absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${subtext}`} />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search furniture..."
                        className={`w-full pl-8 pr-8 py-2 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#B87A4B]/30 transition ${inputBg}`}
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className={`absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 flex items-center justify-center rounded-full transition cursor-pointer ${darkMode ? 'text-gray-400 hover:text-white hover:bg-[#444]' : 'text-[#9b9590] hover:text-[#2d2a26] hover:bg-[#e0dbd4]'}`}
                            title="Clear search"
                        >
                            <LuX className="w-3 h-3" />
                        </button>
                    )}
                </div>
                {/* Search result count */}
                {searchQuery.trim() && (
                    <p className={`text-[11px] mt-1 px-1 ${subtext}`}>
                        {totalFilteredItems} item{totalFilteredItems !== 1 ? 's' : ''} in {totalFilteredCategories} categor{totalFilteredCategories !== 1 ? 'ies' : 'y'}
                    </p>
                )}
            </div>

            <div className={`flex-1 overflow-y-auto px-2 pb-4 mt-1 ${darkMode ? 'catalog-scroll-dark' : 'catalog-scroll-light'}`}>
                {Object.keys(filteredFurniture).length === 0 ? (
                    <div className={`text-center py-8 ${subtext}`}>
                        <LuSearch className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <p className="text-sm">No furniture found</p>
                    </div>
                ) : (
                    Object.entries(filteredFurniture).map(([category, items]) => {
                        const CategoryIcon = CATEGORY_ICONS[category] || LuPackage;
                        return (
                            <div key={category} className="mb-1">
                                {/* Category Header */}
                                <button
                                    onClick={() =>
                                        setExpandedCategory(expandedCategory === category ? null : category)
                                    }
                                    aria-expanded={isExpanded(category)}
                                    className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition cursor-pointer ${catBg} ${text} ${hoverBg}`}
                                >
                                    <CategoryIcon className="w-4 h-4 text-[#B87A4B]" />
                                    <span className="flex-1 text-left">{category}</span>
                                    <span className="text-[10px] rounded-full px-1.5 py-0.5 font-normal bg-[#B87A4B]/15 text-[#B87A4B]">{items.length}</span>
                                    <LuChevronDown
                                        className={`w-4 h-4 transition-transform ${isExpanded(category) ? 'rotate-180' : ''}`}
                                    />
                                </button>

                                {/* Items */}
                                {isExpanded(category) && (
                                    <div className="mt-1 space-y-0.5 animate-[fadeIn_0.2s_ease-in-out]">
                                        {items.map((item) => {
                                            const ItemIcon = getItemIcon(item.name);
                                            return (
                                                <div
                                                    key={item._id}
                                                    draggable
                                                    onDragStart={(e) => handleDragStart(e, item)}
                                                    className={`flex items-center gap-2 pl-3 pr-2 py-2.5 rounded-lg transition ${hoverBg} group cursor-grab active:cursor-grabbing`}
                                                    title={`${item.name} — ${item.defaultWidth}m × ${item.defaultDepth}m × ${item.defaultHeight}m`}
                                                >
                                                    <LuGripVertical className={`w-3 h-3 flex-shrink-0 opacity-0 group-hover:opacity-50 transition ${subtext}`} />
                                                    <div className={`w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0 ${darkMode ? 'bg-[#333]' : 'bg-[#f0ece6]'}`}>
                                                        <ItemIcon className="w-4 h-4 text-[#B87A4B]" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className={`text-sm font-medium truncate ${text}`}>{item.name}</p>
                                                        <p className={`text-[10px] ${subtext}`}>{item.defaultWidth}×{item.defaultDepth}×{item.defaultHeight}m</p>
                                                        {item.price > 0 && <p className={`text-xs mt-0.5 font-semibold text-[#B87A4B]`}>LKR {item.price.toLocaleString()}</p>}
                                                    </div>
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); onAddFurniture(item); }}
                                                        className="w-7 h-7 rounded-md bg-[#B87A4B]/10 text-[#B87A4B] hover:bg-[#B87A4B] hover:text-white flex items-center justify-center transition cursor-pointer flex-shrink-0"
                                                        title={`Add ${item.name}`}
                                                    >
                                                        <LuPlus className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default FurnitureCatalog;
