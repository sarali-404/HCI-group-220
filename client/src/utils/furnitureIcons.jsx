import {
    LuTable, LuCoffee, LuCircle,
    LuArmchair, LuSofa, LuHeart,
    LuLamp, LuLampDesk,
    LuBookOpen, LuTv,
    LuRectangleHorizontal, LuFlower2, LuPackage,
    LuImage, LuTreePine,
    LuDoorOpen, LuAppWindow,
    LuBed, LuSquare,
    LuShirt
} from 'react-icons/lu';

// Category → icon component
export const CATEGORY_ICONS = {
    Tables: LuTable,
    Chairs: LuArmchair,
    Sofas: LuSofa,
    Beds: LuBed,
    Lighting: LuLampDesk,
    Storage: LuBookOpen,
    Decor: LuFlower2,
    Architecture: LuDoorOpen,
};

// Item name → icon component
const ITEM_ICONS = {
    // Tables
    'Dining Table': LuTable,
    'Coffee Table': LuCoffee,
    'Round Table': LuCircle,

    // Chairs
    'Office Chair': LuArmchair,
    'Dining Chair': LuArmchair,
    'Armchair': LuSofa,

    // Sofas
    'Modern Sofa': LuSofa,
    'L-Shaped Sofa': LuSofa,
    'Loveseat': LuHeart,

    // Beds
    'Single Bed': LuBed,
    'Double Bed': LuBed,
    'Queen Bed': LuBed,

    // Lighting
    'Floor Lamp': LuLamp,
    'Table Lamp': LuLampDesk,

    // Storage
    'Bookshelf': LuBookOpen,
    'TV Unit': LuTv,
    'Wardrobe': LuShirt,

    // Decor
    'Plant Pot': LuFlower2,
    'Large Floor Plant': LuTreePine,
    'Area Rug': LuRectangleHorizontal,
    'Wall Painting': LuImage,
    'Wall Mirror': LuSquare,

    // Architecture
    'Standard Door': LuDoorOpen,
    'Double Door': LuDoorOpen,
    'Standard Window': LuAppWindow,
    'Tall Window': LuAppWindow,
};

// Get icon component for a furniture item by name
export const getItemIcon = (name) => ITEM_ICONS[name] || LuPackage;
