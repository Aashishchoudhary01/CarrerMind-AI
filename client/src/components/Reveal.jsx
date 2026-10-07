import { useEffect, useRef, useState } from 'react';

const Reveal = ({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) => {
    const ref = useRef(null);
    const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined');

    useEffect(() => {
        if (visible) return undefined;
        const el = ref.current;
        if (!el) return undefined;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [visible]);

    return (
        <Tag
            ref={ref}
            className={`reveal${visible ? ' is-visible' : ''} ${className}`.trim()}
            style={delay ? { '--reveal-delay': `${delay}ms` } : undefined}
            {...rest}
        >
            {children}
        </Tag>
    );
};

export default Reveal;
