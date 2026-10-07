import { useState } from 'react';
import axios from 'axios';
import { FaFileUpload, FaFileAlt, FaCheckCircle, FaTimes } from 'react-icons/fa';
import { serverUrl } from '../../App';
import { useDispatch, useSelector } from 'react-redux';
import { setUserData } from '../../redux/userSlice';
import { Toast, Spinner } from '../../components/Toast';
import Layout from '../../components/Layout';
import { useToast, getErrorMessage } from '../../utils/toast';

const ALLOWED_RESUME_EXT = ['.pdf', '.docx'];
const MAX_RESUME_SIZE = 5 * 1024 * 1024;

const formatFileSize = (bytes) =>
    bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

const ResultSection = ({ title, children }) => (
    <div>
        <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</h4>
        <div className="mt-2">{children}</div>
    </div>
);

const Setup = ({ onStart }) => {
    const { userData } = useSelector((state) => state.user);
    const dispatch = useDispatch();

    const [role, setRole] = useState("");
    const [experience, setExperience] = useState("");
    const [mode, setMode] = useState("Technical");
    
    const [resumeFile, setResumeFile] = useState(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [analyzeDone, setAnalyzeDone] = useState(false);
    const [loading, setLoading] = useState(false);
    
    const [projects, setProjects] = useState([]);
    const [skills, setSkills] = useState([]);
    const [resumeText, setResumeText] = useState("");
    const [summary, setSummary] = useState("");
    const [strengths, setStrengths] = useState([]);
    const [weaknesses, setWeaknesses] = useState([]);
    const [resumeQuestions, setResumeQuestions] = useState([]);

    const { toast, showToast, hideToast } = useToast();

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;

        const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
        if (!ALLOWED_RESUME_EXT.includes(ext)) {
            showToast("Only PDF or DOCX resumes are supported.");
            return;
        }
        if (file.size > MAX_RESUME_SIZE) {
            showToast("Resume is too large. Maximum size is 5MB.");
            return;
        }
        setResumeFile(file);
    };

    const handleRemoveResume = () => {
        setResumeFile(null);
        setAnalyzeDone(false);
        setProjects([]);
        setSkills([]);
        setResumeText("");
        setSummary("");
        setStrengths([]);
        setWeaknesses([]);
        setResumeQuestions([]);
    };

    const handleUploadResume = async (e) => {
        e.stopPropagation();
        if (!resumeFile || analyzing) return;
        
        setAnalyzing(true);
        try {
            const formData = new FormData();
            formData.append("resume", resumeFile);

            const result = await axios.post(`${serverUrl}/api/interview/resume`, formData, {
                withCredentials: true,
                timeout: 90000
            });

            const data = result.data;
            setRole(data.role || role);
            setExperience(data.experience || experience);
            setProjects(data.projects || []);
            setSkills(data.skills || []);
            setSummary(data.summary || "");
            setStrengths(data.strengths || []);
            setWeaknesses(data.weaknesses || []);
            setResumeQuestions(data.questions || []);
            setResumeText(data.resumeText || "");

            setAnalyzeDone(true);
            showToast("Resume analyzed successfully.", "success");
        } catch (error) {
            console.error("Resume analysis failed:", error);
            showToast(getErrorMessage(error, "Failed to analyze resume."));
        } finally {
            setAnalyzing(false);
        }
    };

    const checkMicPermission = async () => {
        if (!navigator.mediaDevices?.getUserMedia) {
            showToast("Microphone is not supported in this browser. You can still type your answers.", "warning");
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach((track) => track.stop());
        } catch (error) {
            console.warn("Microphone permission:", error.name);
            showToast("Microphone access was denied. You can still type your answers.", "warning");
        }
    };

    const handleStart = async () => {
        if (loading) return;
        if (!userData) {
            showToast("Please sign in to start an interview.");
            return;
        }
        setLoading(true);
        try {
            await checkMicPermission();

            const result = await axios.post(`${serverUrl}/api/interview/generateQuestions`, {
                role, experience, mode, projects, skills, resumeText,
                summary, strengths, weaknesses, resumeQuestions
            }, { withCredentials: true, timeout: 90000 });

            const data = result.data;
            if (!data?.interviewId || !Array.isArray(data.questions) || data.questions.length === 0) {
                throw new Error("The server returned no interview questions.");
            }

            dispatch(setUserData({ ...userData, credits: data.creditLeft }));

            if (data.warning) {
                showToast(data.warning, "warning");
            }

            onStart(data);
        } catch (error) {
            console.error("Start interview failed:", error);
            showToast(getErrorMessage(error, "Failed to start the interview."));
        } finally {
            setLoading(false);
        }
    };

    const missingRequired = !role || !experience;

    return (
        <Layout maxWidth="max-w-2xl">
            <Toast toast={toast} onClose={hideToast} />

            <div className="mb-8">
                <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">Start Your AI Interview</h1>
                <p className="mt-2 text-gray-600">
                    Upload your resume to extract skills automatically, or manually set your role to begin.
                </p>
            </div>

            <div className="card divide-y divide-gray-200">
                {/* Interview details */}
                <section className="space-y-5 p-6" aria-labelledby="setup-heading">
                    <h2 id="setup-heading" className="text-base font-semibold text-gray-900">Interview Setup</h2>

                    <div>
                        <label htmlFor="role" className="label">Role</label>
                        <input
                            id="role"
                            type="text"
                            placeholder="e.g. Frontend Developer"
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            autoComplete="off"
                            className="input"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="experience" className="label">Experience</label>
                            <input
                                id="experience"
                                type="text"
                                placeholder="e.g. 2 years"
                                value={experience}
                                onChange={(e) => setExperience(e.target.value)}
                                autoComplete="off"
                                className="input"
                            />
                        </div>
                        <div>
                            <label htmlFor="mode" className="label">Interview type</label>
                            <select
                                id="mode"
                                value={mode}
                                onChange={(e) => setMode(e.target.value)}
                                className="input"
                            >
                                <option value="Technical">Technical</option>
                                <option value="HR">HR</option>
                            </select>
                        </div>
                    </div>
                </section>

                {/* Resume */}
                <section className="p-6" aria-labelledby="resume-heading">
                    <h2 id="resume-heading" className="text-base font-semibold text-gray-900">Resume</h2>
                    <p className="field-hint mb-4">
                        Optional. Upload a PDF or DOCX (max 5MB) to fill in your role and get questions tailored to your experience.
                    </p>

                    {!resumeFile && (
                        <label
                            htmlFor="resumeUpload"
                            className="flex cursor-pointer flex-col items-center rounded-lg border border-dashed border-gray-300 bg-gray-50 px-6 py-8 text-center transition-colors hover:border-brand-600 hover:bg-brand-50 focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/20"
                        >
                            <FaFileUpload className="text-2xl text-brand-600" aria-hidden="true" />
                            <span className="mt-3 text-sm font-medium text-gray-900">Click to upload resume</span>
                            <span className="mt-1 text-xs text-gray-500">PDF or DOCX, optional</span>
                            <input
                                id="resumeUpload"
                                type="file"
                                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                className="sr-only"
                                onChange={handleFileChange}
                            />
                        </label>
                    )}

                    {resumeFile && !analyzeDone && (
                        <div className="animate-fade-in">
                            <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-brand-600">
                                    <FaFileAlt aria-hidden="true" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-gray-900">{resumeFile.name}</p>
                                    <p className="text-xs text-gray-500">{formatFileSize(resumeFile.size)}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleRemoveResume}
                                    disabled={analyzing}
                                    className="btn btn-ghost btn-icon btn-sm"
                                    aria-label="Remove resume"
                                >
                                    <FaTimes size={14} />
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={handleUploadResume}
                                disabled={analyzing}
                                aria-busy={analyzing}
                                className="btn btn-secondary mt-3 w-full"
                            >
                                {analyzing ? <><Spinner /> Analyzing resume...</> : "Analyze Resume"}
                            </button>
                        </div>
                    )}

                    {analyzeDone && (
                        <div className="animate-fade-in space-y-5 rounded-lg border border-gray-200 bg-gray-50 p-5">
                            <div className="flex items-center justify-between gap-3">
                                <h3 className="text-sm font-semibold text-gray-900">Resume Analysis Result</h3>
                                <button type="button" onClick={handleRemoveResume} className="btn btn-ghost btn-sm -mr-2">
                                    Change resume
                                </button>
                            </div>
                            {summary && (
                                <ResultSection title="Summary">
                                    <p className="text-sm leading-relaxed text-gray-700">{summary}</p>
                                </ResultSection>
                            )}
                            {projects.length > 0 && (
                                <ResultSection title="Projects">
                                    <div className="flex flex-wrap gap-2">
                                        {projects.map((p, i) => <span key={i} className="badge badge-neutral bg-white">{p}</span>)}
                                    </div>
                                </ResultSection>
                            )}
                            {skills.length > 0 && (
                                <ResultSection title="Skills">
                                    <div className="flex flex-wrap gap-2">
                                        {skills.map((sk, i) => <span key={i} className="badge badge-neutral bg-white">{sk}</span>)}
                                    </div>
                                </ResultSection>
                            )}
                            {strengths.length > 0 && (
                                <ResultSection title="Strengths">
                                    <ul className="space-y-1.5 text-sm text-gray-700">
                                        {strengths.map((item, i) => (
                                            <li key={i} className="flex items-start gap-2">
                                                <FaCheckCircle className="mt-0.5 shrink-0 text-green-600" aria-hidden="true" />
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </ResultSection>
                            )}
                            {weaknesses.length > 0 && (
                                <ResultSection title="Weaknesses">
                                    <ul className="list-inside list-disc space-y-1 text-sm text-gray-700">
                                        {weaknesses.map((item, i) => <li key={i}>{item}</li>)}
                                    </ul>
                                </ResultSection>
                            )}
                            {resumeQuestions.length > 0 && (
                                <ResultSection title="Personalized questions">
                                    <ol className="list-inside list-decimal space-y-1 text-sm text-gray-700">
                                        {resumeQuestions.map((item, i) => <li key={i}>{item}</li>)}
                                    </ol>
                                </ResultSection>
                            )}
                        </div>
                    )}
                </section>

                {/* Primary action */}
                <div className="rounded-b-xl bg-gray-50 p-6">
                    <button
                        type="button"
                        disabled={missingRequired || loading}
                        onClick={handleStart}
                        aria-busy={loading}
                        className="btn btn-primary btn-lg w-full"
                    >
                        {loading ? <><Spinner className="h-5 w-5" /> Preparing your interview...</> : "Start Interview"}
                    </button>
                    {missingRequired && !loading && (
                        <p className="field-hint mt-3 text-center">Enter a role and experience to start.</p>
                    )}
                </div>
            </div>
        </Layout>
    );
};

export default Setup;