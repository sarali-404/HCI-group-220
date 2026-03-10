import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gray-950 text-white">
            {/* Header */}
            <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
                <h1 className="text-xl font-bold tracking-tight">
                    🛋️ RoomPlanner Pro — <span className="text-indigo-400">Admin</span>
                </h1>
                <button
                    onClick={() => navigate('/login')}
                    className="text-sm text-gray-400 hover:text-white transition"
                >
                    Logout
                </button>
            </header>

            {/* Dashboard Content */}
            <main className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {/* Stat Cards */}
                    {[
                        { label: 'Total Users', value: '—', icon: '👥' },
                        { label: 'Total Designs', value: '—', icon: '📐' },
                        { label: 'Active Sessions', value: '—', icon: '🟢' },
                    ].map((stat) => (
                        <div
                            key={stat.label}
                            className="p-6 rounded-xl bg-gray-900 border border-gray-800"
                        >
                            <div className="text-2xl mb-2">{stat.icon}</div>
                            <p className="text-gray-400 text-sm">{stat.label}</p>
                            <p className="text-3xl font-bold mt-1">{stat.value}</p>
                        </div>
                    ))}
                </div>

                {/* Users Table Placeholder */}
                <div className="rounded-xl bg-gray-900 border border-gray-800 p-6">
                    <h2 className="text-lg font-semibold mb-4">Registered Users</h2>
                    <p className="text-gray-500 text-sm">
                        User management table will be rendered here.
                    </p>
                </div>
            </main>
        </div>
    );
};

export default AdminDashboard;
