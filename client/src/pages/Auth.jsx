import { FcGoogle } from 'react-icons/fc';
import { signInWithPopup } from 'firebase/auth';
import { auth, provider } from '../utils/firebase';
import axios from 'axios';
import { useDispatch } from 'react-redux';
import { setUserData } from '../redux/userSlice';
import { serverUrl } from '../App';
import { Toast } from '../components/Toast';
import Logo from '../components/Logo';
import { useToast, getErrorMessage } from '../utils/toast';

const Auth = ({ isModal = false }) => {
    const dispatch = useDispatch();
    const { toast, showToast, hideToast } = useToast();

    const handleGoogleAuth = async () => {
        if (!auth) {
            showToast("Google sign-in is not configured. Add the Firebase keys to client/.env and restart the client.");
            return;
        }
        try {
            const response = await signInWithPopup(auth, provider);
            const name = response.user.displayName;
            const email = response.user.email;

            const result = await axios.post(`${serverUrl}/api/auth/google`, 
                { name, email },
                { withCredentials: true }
            );

            dispatch(setUserData(result.data.user));
        } catch (error) {
            console.error("Google auth failed:", error);
            dispatch(setUserData(null));
            if (error?.code === 'auth/popup-closed-by-user' || error?.code === 'auth/cancelled-popup-request') return;
            if (error?.code?.startsWith('auth/')) {
                showToast("Google sign-in failed. Check the Firebase settings in client/.env.");
            } else {
                showToast(getErrorMessage(error, "Sign-in failed."));
            }
        }
    };

    const content = (
        <>
            <div className="flex justify-center">
                <Logo />
            </div>

            <h1 className="mt-6 text-center text-2xl font-semibold tracking-tight text-gray-900">
                Sign in to continue
            </h1>

            <p className="mt-2 text-center text-sm leading-relaxed text-gray-600">
                Sign in to start AI powered mock interviews, track your progress, and unlock detailed performance insights.
            </p>

            <button
                type="button"
                onClick={handleGoogleAuth}
                className="btn btn-secondary btn-lg mt-8 w-full"
            >
                <FcGoogle size={20} aria-hidden="true" />
                Continue with Google
            </button>
        </>
    );

    return (
        <>
            <Toast toast={toast} onClose={hideToast} />
            {isModal ? (
                // The modal supplies the card, so render content only.
                <div>{content}</div>
            ) : (
                <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
                    <div className="card w-full max-w-md p-8 sm:p-10">{content}</div>
                </div>
            )}
        </>
    );
};

export default Auth;