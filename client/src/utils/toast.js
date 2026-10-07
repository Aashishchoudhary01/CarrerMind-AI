import { useState, useCallback, useRef, useEffect } from 'react';

export const useToast = () => {
    const [toast, setToast] = useState(null);
    const timerRef = useRef(null);

    const hideToast = useCallback(() => setToast(null), []);

    const showToast = useCallback((message, type = 'error') => {
        clearTimeout(timerRef.current);
        setToast({ message, type });
        timerRef.current = setTimeout(() => setToast(null), 6000);
    }, []);

    useEffect(() => () => clearTimeout(timerRef.current), []);

    return { toast, showToast, hideToast };
};

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
    if (error?.response?.data?.message) return error.response.data.message;
    if (error?.code === 'ERR_NETWORK') return 'Cannot reach the server. Make sure the backend is running on the configured port.';
    if (error?.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
    return error?.message || fallback;
};
