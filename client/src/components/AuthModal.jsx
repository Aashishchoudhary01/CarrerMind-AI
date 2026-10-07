import { useEffect } from 'react';
import { FaTimes } from 'react-icons/fa';
import { useSelector } from 'react-redux';
import Auth from '../pages/Auth';

const AuthModal = ({ onClose }) => {
    const { userData } = useSelector((state) => state.user);

    useEffect(() => {
        if (userData) {
            onClose();
        }
    }, [userData, onClose]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-[999] flex items-center justify-center bg-gray-900/50 px-4"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Sign in to CareerMind AI"
                className="card relative w-full max-w-md p-8 shadow-xl"
            >
                <button
                    type="button"
                    onClick={onClose}
                    className="btn btn-ghost btn-icon btn-sm absolute right-3 top-3"
                    aria-label="Close sign in dialog"
                    autoFocus
                >
                    <FaTimes size={14} />
                </button>
                <Auth isModal={true} />
            </div>
        </div>
    );
};

export default AuthModal;
