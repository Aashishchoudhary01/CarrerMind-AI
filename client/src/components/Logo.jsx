import { BsRobot } from 'react-icons/bs';

const Logo = ({ size = 'md' }) => {
    const box = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
    const icon = size === 'sm' ? 14 : 16;
    const text = size === 'sm' ? 'text-base' : 'text-lg';

    return (
        <span className="inline-flex items-center gap-2.5">
            <span className={`${box} inline-flex items-center justify-center rounded-lg bg-brand-600 text-white`}>
                <BsRobot size={icon} aria-hidden="true" />
            </span>
            <span className={`${text} font-semibold tracking-tight text-gray-900`}>CareerMind AI</span>
        </span>
    );
};

export const LogoMark = ({ className = 'h-24 w-24', iconSize = 44 }) => (
    <span className={`${className} inline-flex items-center justify-center rounded-full bg-brand-600 text-white`}>
        <BsRobot size={iconSize} aria-hidden="true" />
    </span>
);

export default Logo;
