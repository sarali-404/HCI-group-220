import React from 'react';
import { LuX, LuShoppingCart } from 'react-icons/lu';

const CostModal = ({ furnitureItems, darkMode, onClose }) => {
    const bg = darkMode ? 'bg-[#2a2a2a]' : 'bg-white';
    const border = darkMode ? 'border-[#3a3a3a]' : 'border-[#e8e2da]';
    const text = darkMode ? 'text-white' : 'text-[#2d2a26]';
    const subtext = darkMode ? 'text-gray-400' : 'text-[#9b9590]';
    const itemBg = darkMode ? 'bg-[#333]' : 'bg-[#faf8f5]';

    const total = furnitureItems.reduce((sum, item) => sum + (item.price || 0), 0);

    const groupedItems = furnitureItems.reduce((acc, item) => {
        const existing = acc.find(i => i.name === item.name);
        if (existing) {
            existing.count += 1;
            existing.totalPrice += (item.price || 0);
        } else {
            acc.push({
                name: item.name,
                price: item.price || 0,
                totalPrice: item.price || 0,
                count: 1
            });
        }
        return acc;
    }, []);

    return (
        <div className={`absolute top-14 right-0 w-80 rounded-xl shadow-2xl border ${bg} ${border} z-50 animate-[fadeIn_0.2s_ease-in-out]`}>
            <div className={`flex items-center justify-between p-4 border-b ${border}`}>
                <h3 className={`font-bold flex items-center gap-2 ${text}`}>
                    <LuShoppingCart className="w-5 h-5 text-[#B87A4B]"/>
                    Estimated Cost
                </h3>
                <button onClick={onClose} className={`p-1 rounded hover:bg-black/5 ${subtext}`}>
                    <LuX className="w-4 h-4" />
                </button>
            </div>
            
            <div className="max-h-64 overflow-y-auto p-2">
                {groupedItems.length === 0 ? (
                    <p className={`text-center py-6 text-sm ${subtext}`}>No furniture added yet.</p>
                ) : (
                    <div className="space-y-1">
                        {groupedItems.map((item, idx) => (
                            <div key={idx} className={`flex justify-between items-center p-2 rounded-lg ${itemBg}`}>
                                <span className={`text-sm truncate pr-2 ${text}`}>
                                    {item.name} {item.count > 1 ? <span className="text-[#B87A4B] ml-1">x {item.count}</span> : ''}
                                </span>
                                <span className={`text-sm font-medium whitespace-nowrap text-[#B87A4B]`}>
                                    {item.totalPrice ? `LKR ${item.totalPrice.toLocaleString()}` : 'Free'}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className={`p-4 border-t ${border} bg-black/5 rounded-b-xl`}>
                <div className="flex justify-between items-end mb-4">
                    <span className={`text-sm font-medium ${text}`}>Total</span>
                    <span className={`text-lg font-bold text-[#B87A4B]`}>LKR {total.toLocaleString()}</span>
                </div>
                <button 
                    disabled={total === 0}
                    className="w-full py-2.5 rounded-lg bg-[#B87A4B] text-white font-medium hover:bg-[#a56b3f] transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                    Proceed to Checkout
                </button>
            </div>
        </div>
    );
};

export default CostModal;
