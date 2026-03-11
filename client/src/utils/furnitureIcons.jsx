import {
    LuTable, LuCoffee, LuCircle, LuSquare,
    LuArmchair, LuSofa, LuHeart,
    LuLamp, LuLampDesk, LuSparkles,
    LuBookOpen, LuTv, LuArchive,
    LuRectangleHorizontal, LuFlower2, LuPackage,
} from 'react-icons/lu';

// Category → icon component
export const CATEGORY_ICONS = {
    Tables: LuTable,
    Chairs: LuArmchair,
    Sofas: LuSofa,
    Lighting: LuLampDesk,
    Storage: LuBookOpen,
    Decor: LuFlower2,
};

// Item name → icon component
const ITEM_ICONS = {
    'Dining Table': LuTable,
    'Coffee Table': LuCoffee,
    'Round Table': LuCircle,
    'Side Table': LuSquare,
    'Office Chair': LuArmchair,
    'Dining Chair': LuArmchair,
    'Armchair': LuSofa,
    'Modern Sofa': LuSofa,
    'L-Shaped Sofa': LuSofa,
    'Loveseat': LuHeart,
    'Floor Lamp': LuLamp,
    'Table Lamp': LuLampDesk,
    'Pendant Light': LuSparkles,
    'Bookshelf': LuBookOpen,
    'TV Unit': LuTv,
    'Cabinet': LuArchive,
    'Area Rug': LuRectangleHorizontal,
    'Plant Pot': LuFlower2,
};

// Get icon component for a furniture item by name
export const getItemIcon = (name) => ITEM_ICONS[name] || LuPackage;
