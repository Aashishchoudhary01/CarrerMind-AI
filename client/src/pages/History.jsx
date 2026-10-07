import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaChevronRight, FaExclamationCircle, FaHistory } from 'react-icons/fa';
import { serverUrl } from '../App';
import Layout from '../components/Layout';
import { getErrorMessage } from '../utils/toast';

const formatDate = (value) =>
    new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

const HistorySkeleton = () => (
    <div className="card divide-y divide-gray-200" role="status" aria-live="polite">
        <span className="sr-only">Loading your interviews...</span>
        {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-1/3" />
                    <div className="skeleton h-3 w-1/2" />
                </div>
                <div className="skeleton h-6 w-24" />
            </div>
        ))}
    </div>
);

const History = () => {
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);
    const navigate = useNavigate();

    useEffect(() => {
        let cancelled = false;
        const getMyInterviews = async () => {
            try {
                const result = await axios.get(`${serverUrl}/api/interview/getInterviews`, { withCredentials: true });
                if (!cancelled) {
                    setInterviews(Array.isArray(result.data) ? result.data : []);
                    setError("");
                }
            } catch (err) {
                console.error("Error fetching history", err);
                if (!cancelled) setError(getErrorMessage(err, "Failed to load interview history."));
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        getMyInterviews();
        return () => { cancelled = true; };
    }, [reloadKey]);

    return (
        <Layout maxWidth="max-w-4xl">
            <button type="button" onClick={() => navigate("/")} className="btn btn-ghost btn-sm -ml-3 mb-4">
                <FaArrowLeft size={12} aria-hidden="true" /> Back to home
            </button>

            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">Interview History</h1>
                    <p className="mt-1 text-gray-600">Track your past interviews and performance reports.</p>
                </div>
                {!loading && !error && interviews.length > 0 && (
                    <button type="button" onClick={() => navigate("/interview")} className="btn btn-primary">
                        New Interview
                    </button>
                )}
            </div>

            {loading ? (
                <HistorySkeleton />
            ) : error ? (
                <div className="card p-8 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
                        <FaExclamationCircle size={20} aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 text-base font-semibold text-gray-900">We couldn&apos;t load your interviews</h2>
                    <p className="mt-1 text-sm text-gray-600" role="alert">{error}</p>
                    <button
                        type="button"
                        onClick={() => { setError(""); setLoading(true); setReloadKey((k) => k + 1); }}
                        className="btn btn-secondary mt-5"
                    >
                        Try again
                    </button>
                </div>
            ) : interviews.length === 0 ? (
                <div className="card p-10 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                        <FaHistory size={18} aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 text-base font-semibold text-gray-900">No interviews yet</h2>
                    <p className="mx-auto mt-1 max-w-sm text-sm text-gray-600">
                        No interviews found. Start your first interview!
                    </p>
                    <button type="button" onClick={() => navigate("/interview")} className="btn btn-primary mt-5">
                        Start Interview
                    </button>
                </div>
            ) : (
                <ul className="card divide-y divide-gray-200 overflow-hidden">
                    {interviews.map((item, index) => (
                        <li key={item._id ?? index}>
                            <Link
                                to={`/report/${item._id}`}
                                className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-gray-50 focus-visible:-outline-offset-2"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium text-gray-900">{item.role}</p>
                                    <p className="mt-0.5 truncate text-sm text-gray-500">
                                        {item.experience} • {item.mode} • {formatDate(item.createdAt)}
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-3 sm:gap-5">
                                    <div className="text-right">
                                        <p className="font-semibold tabular-nums text-gray-900">{item.finalScore ?? 0} / 10</p>
                                        <p className="hidden text-xs text-gray-500 sm:block">Overall Score</p>
                                    </div>
                                    <span className={`badge ${item.status === 'Completed' ? 'badge-success' : 'badge-warning'}`}>
                                        {item.status}
                                    </span>
                                    <FaChevronRight size={12} className="hidden text-gray-400 sm:block" aria-hidden="true" />
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </Layout>
    );
};

export default History;
