import Logo from './Logo';

const Footer = () => {
    return (
        <footer className="border-t border-gray-200 bg-white">
            <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
                <div className="max-w-md">
                    <Logo size="sm" />
                    <p className="mt-3 text-sm leading-relaxed text-gray-500">
                        AI powered interview preparation platform designed to improve communication skills, technical depth, and professional confidence.
                    </p>
                </div>
                <p className="text-sm text-gray-500">&copy; {new Date().getFullYear()} CareerMind AI</p>
            </div>
        </footer>
    );
};

export default Footer;
