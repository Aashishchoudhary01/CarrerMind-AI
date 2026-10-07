import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaExclamationCircle } from 'react-icons/fa';
import { serverUrl } from '../App';
import Layout from '../components/Layout';
import Report from './interview/Report';
import { Spinner } from '../components/Toast';
import { getErrorMessage } from '../utils/toast';

const ReportPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [report, setReport] = useState(null);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;
        const fetchReport = async () => {
            try {
                const result = await axios.get(`${serverUrl}/api/interview/report/${id}`, { withCredentials: true });
                if (!cancelled) {
                    setReport(result.data);
                    setError("");
                }
            } catch (err) {
                console.error("Failed to fetch report", err);
                if (!cancelled) setError(getErrorMessage(err, "Failed to load the report."));
            }
        };
        fetchReport();
        return () => { cancelled = true; };
    }, [id, reloadKey]);

    if (error) {
        return (
            <Layout maxWidth="max-w-xl">
                <div className="card p-8 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
                        <FaExclamationCircle size={20} aria-hidden="true" />
                    </div>
                    <h1 className="mt-4 text-base font-semibold text-gray-900">We couldn&apos;t load this report</h1>
                    <p className="mt-1 text-sm text-gray-600" role="alert">{error}</p>
                    <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
                        <button
                            type="button"
                            onClick={() => { setError(""); setReloadKey((k) => k + 1); }}
                            className="btn btn-primary"
                        >
                            Retry
                        </button>
                        <button type="button" onClick={() => navigate("/history")} className="btn btn-secondary">
                            Back to History
                        </button>
                    </div>
                </div>
            </Layout>
        );
    }

    if (!report) {
        return (
            <Layout>
                <div className="flex items-center justify-center gap-3 py-24 text-gray-600" role="status">
                    <Spinner className="h-5 w-5" />
                    <p>Loading Report...</p>
                </div>
            </Layout>
        );
    }

    return <Report report={report} />;
};

export default ReportPage;
