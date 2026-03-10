import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
    const { user, logout } = useAuth();

    return (
        <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
            {/* Top Bar */}
            <header className="flex items-center justify-between px-8 py-4 border-b border-gray-800/50">
                <h1 className="text-xl font-bold tracking-tight">
                    Room<span className="text-indigo-500">Planner</span> Pro
                </h1>
                <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-400">
                        {user?.name || 'Designer'}
                    </span>
                    <button
                        onClick={logout}
                        className="px-4 py-2 text-sm rounded-lg bg-gray-800 border border-gray-700 hover:bg-gray-700 transition-colors cursor-pointer"
                    >
                        Logout
                    </button>
                </div>
            </header>

            {/* Empty State */}
            <main className="flex-1 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
                        <svg className="w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">
                        Dashboard — Coming Soon
                    </h2>
                    <p className="text-gray-500 text-sm max-w-sm">
                        Your design workspace is being prepared. Check back soon for project management tools.
                    </p>
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
