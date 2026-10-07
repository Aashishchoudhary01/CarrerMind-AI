import { FaCheckCircle, FaExclamationCircle, FaExclamationTriangle, FaInfoCircle, FaTimes } from 'react-icons/fa';

const STYLES = {
    error: { box: 'alert-danger', Icon: FaExclamationCircle, role: 'alert' },
    success: { box: 'alert-success', Icon: FaCheckCircle, role: 'status' },
    warning: { box: 'alert-warning', Icon: FaExclamationTriangle, role: 'status' },
    info: { box: 'alert-info', Icon: FaInfoCircle, role: 'status' },
};

export const Toast = ({ toast, onClose }) => {
    if (!toast) return null;
    const { box, Icon, role } = STYLES[toast.type] || STYLES.error;

    return (
        <div className="fixed left-1/2 top-4 z-[1000] w-[92vw] max-w-md -translate-x-1/2 animate-fade-in" role={role}>
            <div className={`alert items-center shadow-lg ${box}`}>
                <Icon className="shrink-0" aria-hidden="true" />
                <p className="flex-1 font-medium">{toast.message}</p>
                <button
                    type="button"
                    onClick={onClose}
                    className="-mr-1.5 shrink-0 rounded-md p-1.5 opacity-70 transition hover:opacity-100"
                    aria-label="Dismiss notification"
                >
                    <FaTimes size={12} />
                </button>
            </div>
        </div>
    );
};

export const Spinner = ({ className = 'w-4 h-4' }) => (
    <span
        className={`inline-block ${className} animate-spin rounded-full border-2 border-current border-t-transparent`}
        aria-hidden="true"
    />
);
