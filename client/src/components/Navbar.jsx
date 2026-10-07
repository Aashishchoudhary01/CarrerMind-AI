import { useState, useEffect, useRef } from 'react';
import { BsCoin } from 'react-icons/bs';
import { HiOutlineLogout } from 'react-icons/hi';
import { FaHistory } from 'react-icons/fa';
import { HiOutlineMenu, HiOutlineX } from 'react-icons/hi';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { serverUrl } from '../App';
import { setUserData } from '../redux/userSlice';
import AuthModal from './AuthModal';
import Logo from './Logo';

const NAV_ITEMS = [
    { label: 'Home', to: '/', match: (loc) => loc.pathname === '/' && !loc.hash },
    { label: 'Features', to: '/#features', match: (loc) => loc.pathname === '/' && loc.hash === '#features' },
    { label: 'Interview', to: '/interview', match: (loc) => loc.pathname.startsWith('/interview'), protected: true },
    { label: 'Resume Analyzer', to: '/resume-analyzer', match: (loc) => loc.pathname.startsWith('/resume-analyzer') },
    { label: 'Pricing', to: '/pricing', match: (loc) => loc.pathname.startsWith('/pricing') },
];

const Navbar = () => {
    const { userData } = useSelector((state) => state.user);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const [showCreditPopup, setShowCreditPopup] = useState(false);
    const [showUserPopup, setShowUserPopup] = useState(false);
    const [showAuth, setShowAuth] = useState(false);
    const [showMobileNav, setShowMobileNav] = useState(false);
    const actionsRef = useRef(null);

    const anyPopupOpen = showCreditPopup || showUserPopup;

    useEffect(() => {
        if (!showMobileNav) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') setShowMobileNav(false); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [showMobileNav]);

    // Close open menus on outside click or Escape.
    useEffect(() => {
        if (!anyPopupOpen) return;

        const closeAll = () => {
            setShowCreditPopup(false);
            setShowUserPopup(false);
        };
        const handlePointerDown = (e) => {
            if (actionsRef.current && !actionsRef.current.contains(e.target)) closeAll();
        };
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') closeAll();
        };

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [anyPopupOpen]);

    const handleLogout = async () => {
        try {
            await axios.get(`${serverUrl}/api/auth/logout`, { withCredentials: true });
            dispatch(setUserData(null));
            setShowCreditPopup(false);
            setShowUserPopup(false);
            navigate("/");
        } catch (error) {
            console.log("Logout Error:", error);
        }
    };

    const requireAuth = (callback) => {
        if (!userData) {
            setShowAuth(true);
            return;
        }
        callback();
    };

    // Interview requires an account (same behaviour as the landing-page buttons).
    const handleNavClick = (e, item) => {
        setShowMobileNav(false);
        if (item.protected && !userData) {
            e.preventDefault();
            setShowAuth(true);
        }
    };

    const renderNavLink = (item, mobile = false) => {
        const active = item.match(location);
        const base = mobile
            ? 'flex items-center justify-between rounded-lg px-3 py-2.5 text-base font-medium transition-colors'
            : 'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors';
        const tone = active
            ? 'bg-brand-50 text-brand-700'
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900';
        return (
            <Link
                key={item.label}
                to={item.to}
                onClick={(e) => handleNavClick(e, item)}
                aria-current={active ? 'page' : undefined}
                className={`${base} ${tone}`}
            >
                {item.label}
            </Link>
        );
    };

    return (
        <>
            {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}

            <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                    <Link to="/" aria-label="CareerMind AI home" className="rounded-lg">
                        <Logo />
                    </Link>

                    <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
                        {NAV_ITEMS.map((item) => renderNavLink(item))}
                    </nav>

                    <div className="relative flex items-center gap-2 sm:gap-3" ref={actionsRef}>
                        {userData ? (
                            <>
                                {/* Credits */}
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => requireAuth(() => {
                                            setShowCreditPopup(!showCreditPopup);
                                            setShowUserPopup(false);
                                        })}
                                        aria-haspopup="true"
                                        aria-expanded={showCreditPopup}
                                        aria-label={`${userData.credits} credits. Open credits menu`}
                                        className="btn btn-secondary btn-sm"
                                    >
                                        <BsCoin size={16} className="text-brand-600" aria-hidden="true" />
                                        <span className="tabular-nums">{userData.credits}</span>
                                        <span className="hidden text-gray-500 sm:inline">credits</span>
                                    </button>

                                    {showCreditPopup && (
                                        <div className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
                                            <p className="mb-4 text-sm text-gray-600">Need more credits to continue interviews?</p>
                                            <button
                                                type="button"
                                                onClick={() => { setShowCreditPopup(false); navigate("/pricing"); }}
                                                className="btn btn-primary w-full"
                                            >
                                                Buy More Credits
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* User menu */}
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => requireAuth(() => {
                                            setShowUserPopup(!showUserPopup);
                                            setShowCreditPopup(false);
                                        })}
                                        aria-haspopup="true"
                                        aria-expanded={showUserPopup}
                                        aria-label="Open account menu"
                                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
                                    >
                                        {userData.name?.slice(0, 1).toUpperCase() || "U"}
                                    </button>

                                    {showUserPopup && (
                                        <div className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
                                            <p className="truncate px-3 py-2 text-sm font-medium text-gray-900">
                                                {userData.name}
                                            </p>
                                            <div className="my-1 border-t border-gray-200" />
                                            <button
                                                type="button"
                                                onClick={() => { navigate("/history"); setShowUserPopup(false); }}
                                                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
                                            >
                                                <FaHistory size={14} className="text-gray-500" aria-hidden="true" /> Interview History
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleLogout}
                                                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                                            >
                                                <HiOutlineLogout size={16} aria-hidden="true" /> Logout
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <button type="button" onClick={() => setShowAuth(true)} className="btn btn-primary btn-sm">
                                Sign in
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => setShowMobileNav((v) => !v)}
                            aria-expanded={showMobileNav}
                            aria-controls="mobile-nav"
                            aria-label={showMobileNav ? 'Close menu' : 'Open menu'}
                            className="btn btn-secondary btn-icon btn-sm lg:hidden"
                        >
                            {showMobileNav ? <HiOutlineX size={18} aria-hidden="true" /> : <HiOutlineMenu size={18} aria-hidden="true" />}
                        </button>
                    </div>
                </div>

                {showMobileNav && (
                    <nav id="mobile-nav" aria-label="Main" className="animate-fade-in border-t border-gray-200 bg-white px-4 py-3 sm:px-6 lg:hidden">
                        <div className="mx-auto flex max-w-6xl flex-col gap-1">
                            {NAV_ITEMS.map((item) => renderNavLink(item, true))}
                        </div>
                    </nav>
                )}
            </header>
        </>
    );
};

export default Navbar;
