import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ScrollManager = () => {
    const { pathname, hash } = useLocation();

    useEffect(() => {
        if (hash) {
            const id = decodeURIComponent(hash.slice(1));
            // Wait a frame so the target page has rendered.
            const frame = requestAnimationFrame(() => {
                document.getElementById(id)?.scrollIntoView({ block: 'start' });
            });
            return () => cancelAnimationFrame(frame);
        }
        window.scrollTo(0, 0);
        return undefined;
    }, [pathname, hash]);

    return null;
};

export default ScrollManager;
