import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';

const MainEditor = () => {
    return (
        <div className="h-screen w-screen flex bg-gray-950 text-white">
            {/* Sidebar */}
            <aside className="w-64 border-r border-gray-800 bg-gray-900 p-4 flex flex-col">
                <h2 className="text-lg font-bold mb-4">🛋️ Furniture</h2>
                <p className="text-gray-500 text-sm">
                    Drag & drop furniture items here.
                </p>
                <div className="mt-auto pt-4 border-t border-gray-800">
                    <button className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold transition">
                        Save Design
                    </button>
                </div>
            </aside>

            {/* 3D Viewport */}
            <div className="flex-1 relative">
                <Canvas
                    camera={{ position: [10, 10, 10], fov: 50 }}
                    className="bg-gray-950"
                >
                    <ambientLight intensity={0.4} />
                    <directionalLight position={[5, 10, 5]} intensity={0.8} />
                    <OrbitControls makeDefault />
                    <Grid
                        infiniteGrid
                        cellSize={1}
                        sectionSize={5}
                        cellColor="#333"
                        sectionColor="#555"
                        fadeDistance={30}
                    />
                    {/* Room and furniture objects will be added here */}
                </Canvas>

                {/* Toolbar Overlay */}
                <div className="absolute top-4 left-4 flex gap-2">
                    {['2D', '3D'].map((mode) => (
                        <button
                            key={mode}
                            className="px-4 py-1.5 rounded-md bg-gray-800 border border-gray-700 text-sm hover:bg-gray-700 transition"
                        >
                            {mode}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default MainEditor;
