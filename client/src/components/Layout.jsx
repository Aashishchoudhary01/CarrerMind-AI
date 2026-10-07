import Navbar from './Navbar';
import Footer from './Footer';

const Layout = ({ children, maxWidth = 'max-w-6xl', footer = false }) => {
    return (
        <div className="flex min-h-screen flex-col bg-gray-50">
            <a
                href="#main-content"
                className="sr-only rounded-lg bg-white px-4 py-2 text-sm font-medium text-gray-900 shadow-md focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[1001]"
            >
                Skip to main content
            </a>
            <Navbar />
            <main id="main-content" className={`mx-auto w-full flex-1 px-4 py-8 sm:px-6 sm:py-10 ${maxWidth}`}>
                {children}
            </main>
            {footer && <Footer />}
        </div>
    );
};

export default Layout;
