import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { FaArrowLeft, FaCheckCircle } from 'react-icons/fa';
import { serverUrl } from '../App';
import { setUserData } from '../redux/userSlice';
import Layout from '../components/Layout';
import { Toast, Spinner } from '../components/Toast';
import { useToast, getErrorMessage } from '../utils/toast';

const plans = [
    { 
        id: "free", 
        name: "Free", 
        price: 0, 
        credits: 100, 
        default: true, 
        badge: null,
        description: "Perfect for beginners starting interview preparation.",
        features: ["100 AI Interview Credits", "Basic Performance Report", "Voice Interview Access", "Limited History Tracking"]
    },
    { 
        id: "starter", 
        name: "Starter Pack", 
        price: 100, 
        credits: 150, 
        default: false, 
        badge: null,
        description: "Great for focused practice and skill improvement.",
        features: ["150 AI Interview Credits", "Detailed Feedback", "Performance Analytics", "Full Interview History"]
    },
    { 
        id: "pro", 
        name: "Pro Pack", 
        price: 500, 
        credits: 650, 
        default: false, 
        badge: "Best Value",
        description: "Best value for serious job preparation.",
        features: ["650 AI Interview Credits", "Advanced AI Feedback", "Skill Trend Analysis", "Priority AI Processing"]
    }
];

const Pricing = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { userData } = useSelector((state) => state.user);
    
    const [selectedPlan, setSelectedPlan] = useState("free");
    const [loadingPlan, setLoadingPlan] = useState(null);
    const { toast, showToast, hideToast } = useToast();
    const redirectTimer = useRef(null);

    useEffect(() => () => clearTimeout(redirectTimer.current), []);

    const handlePayment = async (plan) => {
        if (plan.price === 0) return;
        setLoadingPlan(plan.id);

        try {
            // 1. Create Order via backend
            const { data: order } = await axios.post(`${serverUrl}/api/payment/order`, {
                planId: plan.id,
                amount: plan.price,
                credits: plan.credits
            }, { withCredentials: true });

            // 2. Open Razorpay Checkout Modal
            const options = {
                key: import.meta.env.VITE_RAZORPAY_KEY_ID,
                amount: order.amount,
                currency: order.currency,
                name: "CareerMind AI",
                description: `${plan.name} - ${plan.credits} Credits`,
                order_id: order.id,
                handler: async (response) => {
                    try {
                        // 3. Verify Payment Signature via backend
                        const verifyRes = await axios.post(`${serverUrl}/api/payment/verify`, response, { withCredentials: true });
                        
                        // Update Redux state with new credits
                        dispatch(setUserData(verifyRes.data.user));
                        showToast("Payment successful. Credits have been added to your account.", "success");
                        redirectTimer.current = setTimeout(() => navigate("/"), 1800);
                    } catch (err) {
                        console.error("Verification failed", err);
                        showToast("Payment verification failed. If you were charged, please contact support.");
                    }
                },
                theme: { color: "#2563eb" }
            };

            const rzp = new window.Razorpay(options);
            rzp.on('payment.failed', function (response){
                console.error("Payment Failed:", response.error);
                showToast(response?.error?.description || "Payment failed. Please try again.");
            });
            rzp.open();

        } catch (error) {
            console.error("Failed to initialize payment", error);
            showToast(getErrorMessage(error, "Could not start the payment. Please try again."));
        } finally {
            setLoadingPlan(null);
        }
    };

    return (
        <Layout>
            <Toast toast={toast} onClose={hideToast} />

            <button type="button" onClick={() => navigate("/")} className="btn btn-ghost btn-sm -ml-3 mb-4">
                <FaArrowLeft size={12} aria-hidden="true" /> Back to home
            </button>

            <div className="mx-auto max-w-2xl text-center">
                <h1 className="text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">Choose Your Plan</h1>
                <p className="mt-3 text-lg text-gray-600">Flexible pricing to match your interview preparation goals.</p>
                {!userData && (
                    <div className="alert alert-info mt-6 text-left" role="status">
                        Sign in to purchase credits.
                    </div>
                )}
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {plans.map((plan) => {
                    const isSelected = selectedPlan === plan.id;
                    const isActive = isSelected && !plan.default;
                    return (
                        <div
                            key={plan.id}
                            onClick={() => !plan.default && setSelectedPlan(plan.id)}
                            className={`card relative flex flex-col p-6 transition-colors ${
                                isActive ? 'border-brand-600 ring-1 ring-brand-600' : plan.default ? '' : 'cursor-pointer hover:border-gray-300'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="text-lg font-semibold text-gray-900">{plan.name}</h2>
                                {plan.badge && <span className="badge badge-brand">{plan.badge}</span>}
                            </div>

                            <p className="mt-4 text-4xl font-semibold tracking-tight text-gray-900">₹{plan.price}</p>
                            <p className="mt-1 text-sm font-medium text-gray-700">{plan.credits} AI Interview Credits</p>
                            <p className="mt-3 text-sm leading-relaxed text-gray-600">{plan.description}</p>

                            <ul className="mt-6 flex-1 space-y-3 border-t border-gray-200 pt-6">
                                {plan.features.map((feature) => (
                                    <li key={feature} className="flex items-start gap-3 text-sm text-gray-700">
                                        <FaCheckCircle className="mt-0.5 shrink-0 text-brand-600" aria-hidden="true" />
                                        <span>{feature}</span>
                                    </li>
                                ))}
                            </ul>

                            {!plan.default ? (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (!isSelected) setSelectedPlan(plan.id);
                                        else handlePayment(plan);
                                    }}
                                    disabled={loadingPlan === plan.id || !userData}
                                    aria-pressed={isSelected}
                                    className={`btn btn-lg mt-8 w-full ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                                >
                                    {loadingPlan === plan.id ? (
                                        <><Spinner /> Processing...</>
                                    ) : isSelected ? "Proceed to Pay" : "Select Plan"}
                                </button>
                            ) : (
                                <button type="button" disabled className="btn btn-secondary btn-lg mt-8 w-full">
                                    Current Plan
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>
        </Layout>
    );
};

export default Pricing;