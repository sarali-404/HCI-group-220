import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { loginUser, registerUser } from '../services/api';

const Login = () => {
    const navigate = useNavigate();
    const { login, isAuthenticated } = useAuth();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [mode, setMode] = useState('login'); // 'login' | 'register'
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [shake, setShake] = useState(false);

    // If already authenticated, redirect
    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    const triggerShake = () => {
        setShake(true);
        setTimeout(() => setShake(false), 500);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Client-side validation
        if (!email.trim() || !password.trim()) {
            setError('Please fill in all fields.');
            triggerShake();
            return;
        }

        if (mode === 'register' && password.trim().length < 6) {
            setError('Password must be at least 6 characters long.');
            triggerShake();
            return;
        }

        if (mode === 'register' && password !== confirmPassword) {
            setError('Passwords do not match.');
            triggerShake();
            return;
        }

        setLoading(true);

        try {
            const { data } = mode === 'register'
                ? await registerUser(email, password)
                : await loginUser(email, password);

            if (data.success) {
                login(data.user, data.token);
                navigate('/dashboard', { replace: true });
            }
        } catch (err) {
            const message =
                err.response?.data?.message || 'Something went wrong. Please try again.';
            setError(message);
            triggerShake();
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex">
            {/* ─── Left: Image ──────────────────────────────────── */}
            <div className="hidden lg:block lg:w-1/2 h-screen relative overflow-hidden bg-[#d5cec3]">
                {/* IMAGE PLACEHOLDER — replace src with your image */}
                <img
                    src="/login-bg.jpg"
                    alt="Interior design showcase"
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                        e.target.style.display = 'none';
                    }}
                />
                {/* Fallback gradient if image fails */}
                <div className="absolute inset-0 bg-gradient-to-br from-[#c9b99a]/40 via-[#d5cec3] to-[#b8a98e]/30 -z-10" />
            </div>

            {/* ─── Right: Login Form ────────────────────────────── */}
            <div className="w-full lg:w-1/2 flex items-center justify-center bg-[#ede9e3] px-6 py-12">
                <div
                    className={`w-full max-w-md transition-transform ${shake ? 'animate-[shake_0.5s_ease-in-out]' : ''
                        }`}
                >
                    {/* Brand */}
                    <div className="text-center mb-12">
                        <h1 className="text-5xl font-bold italic text-[#B87A4B]" style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}>
                            Vizo
                        </h1>
                        <p className="text-[#B87A4B]/70 italic mt-1 text-sm tracking-wide">
                            Interior Design Platform
                        </p>
                    </div>

                    {/* Error Alert */}
                    {error && (
                        <div className="mb-7 flex items-center gap-3 px-4 py-3 rounded-lg bg-red-50 border border-red-200 animate-[fadeIn_0.3s_ease-in-out]">
                            <svg
                                className="w-5 h-5 text-red-500 shrink-0"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                            </svg>
                            <span className="text-red-600 text-sm">{error}</span>
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Email */}
                        <div>
                            <label
                                htmlFor="email"
                                className="block text-sm font-medium text-[#3d3a36] mb-1.5"
                            >
                                Email Address
                            </label>
                            <input
                                id="email"
                                type="email"
                                autoFocus
                                autoComplete="email"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    if (error) setError('');
                                }}
                                disabled={loading}
                                placeholder="designer@example.com"
                                className="w-full px-4 py-3.5 rounded-lg bg-white border border-[#d4cfc9] text-[#3d3a36] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#B87A4B]/30 focus:border-[#B87A4B]/50 transition-all duration-200 disabled:opacity-50"
                            />
                        </div>

                        {/* Password */}
                        <div>
                            <label
                                htmlFor="password"
                                className="block text-sm font-medium text-[#3d3a36] mb-1.5"
                            >
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        if (error) setError('');
                                    }}
                                    disabled={loading}
                                    placeholder="••••••••"
                                    className="w-full px-4 py-3.5 rounded-lg bg-white border border-[#d4cfc9] text-[#3d3a36] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#B87A4B]/30 focus:border-[#B87A4B]/50 transition-all duration-200 disabled:opacity-50 pr-12"
                                />
                                {/* Show / Hide toggle */}
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#b0a89e] hover:text-[#3d3a36] transition-colors cursor-pointer"
                                    tabIndex={-1}
                                >
                                    {showPassword ? (
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                                        </svg>
                                    ) : (
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                        </svg>
                                    )}
                                </button>
                            </div>

                            {/* Forgot Password link */}
                            {mode === 'login' && (
                                <div className="flex justify-end mt-1.5">
                                    <button
                                        type="button"
                                        className="text-sm text-[#B87A4B] hover:text-[#9a6540] transition-colors cursor-pointer"
                                        onClick={() => {
                                            /* TODO: navigate to forgot-password */
                                        }}
                                    >
                                        Forgot Password?
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Re-enter Password (register mode) */}
                        {mode === 'register' && (
                            <div>
                                <label
                                    htmlFor="confirmPassword"
                                    className="block text-sm font-medium text-[#3d3a36] mb-1.5"
                                >
                                    Re-enter Password
                                </label>
                                <input
                                    id="confirmPassword"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    value={confirmPassword}
                                    onChange={(e) => {
                                        setConfirmPassword(e.target.value);
                                        if (error) setError('');
                                    }}
                                    disabled={loading}
                                    placeholder="••••••••"
                                    className="w-full px-4 py-3.5 rounded-lg bg-white border border-[#d4cfc9] text-[#3d3a36] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#B87A4B]/30 focus:border-[#B87A4B]/50 transition-all duration-200 disabled:opacity-50"
                                />
                            </div>
                        )}

                        {/* Actions */}
                        <div className={`space-y-3 ${mode === 'register' ? 'pt-7' : 'pt-5'}`}>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3.5 rounded-lg bg-[#B87A4B] hover:bg-[#a56b3f] active:bg-[#9a6540] text-white font-semibold transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
                            >
                                {loading ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        {mode === 'register' ? 'Creating account...' : 'Logging in...'}
                                    </>
                                ) : (
                                    mode === 'register' ? 'Create Designer Account' : 'Login'
                                )}
                            </button>

                            <button
                                type="button"
                                disabled={loading}
                                onClick={() => {
                                    setMode((prev) => (prev === 'login' ? 'register' : 'login'));
                                    setError('');
                                }}
                                className="w-full py-3.5 rounded-lg border-2 border-[#B87A4B] text-[#B87A4B] font-semibold transition-all duration-200 cursor-pointer hover:bg-[#B87A4B]/5 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {mode === 'login' ? 'Create a New Account' : 'Back to Login'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;
