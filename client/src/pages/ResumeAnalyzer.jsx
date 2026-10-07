import { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
    FaFileUpload, FaFileAlt, FaTimes, FaCheckCircle,
} from 'react-icons/fa';
import {
    BsShieldCheck, BsLayoutTextWindow, BsTags, BsBriefcase, BsFolder2Open,
    BsMortarboard, BsTrophy, BsPencilSquare, BsEyeglasses,
} from 'react-icons/bs';
import { serverUrl } from '../App';
import Layout from '../components/Layout';
import AuthModal from '../components/AuthModal';
import ScoreRing, { scoreTone } from '../components/ScoreRing';
import { Toast, Spinner } from '../components/Toast';
import { useToast, getErrorMessage } from '../utils/toast';

const ALLOWED_EXT = ['.pdf', '.docx'];
const MAX_SIZE = 5 * 1024 * 1024;

const CATEGORY_ICONS = {
    ats: BsShieldCheck,
    structure: BsLayoutTextWindow,
    skills: BsTags,
    experience: BsBriefcase,
    projects: BsFolder2Open,
    education: BsMortarboard,
    achievements: BsTrophy,
    content: BsPencilSquare,
    readability: BsEyeglasses,
};

const ANALYSIS_STEPS = [
    'Reading your resume',
    'Checking ATS compatibility',
    'Scoring each section',
    'Writing personalised feedback',
];

const formatFileSize = (bytes) =>
    bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

const bandLabel = (score) => (score >= 85 ? 'Excellent' : score >= 70 ? 'Good' : score >= 50 ? 'Fair' : 'Needs a rewrite');

/* ---------------------------------------------------------------- Upload */

const UploadPanel = ({ file, targetRole, setTargetRole, onFile, onClear, onAnalyze, disabled }) => {
    const [dragging, setDragging] = useState(false);

    const validate = (f) => {
        const ext = f.name.slice(f.name.lastIndexOf('.')).toLowerCase();
        if (!ALLOWED_EXT.includes(ext)) return 'Only PDF or DOCX resumes are supported.';
        if (f.size > MAX_SIZE) return 'Resume is too large. Maximum size is 5MB.';
        return null;
    };

    const handleFiles = (list) => {
        const f = list?.[0];
        if (!f) return;
        onFile(f, validate(f));
    };

    return (
        <div className="card mx-auto max-w-2xl p-6 sm:p-8">
            {!file ? (
                <label
                    htmlFor="resumeUpload"
                    onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files); }}
                    className={`flex cursor-pointer flex-col items-center rounded-xl border border-dashed px-6 py-12 text-center transition-colors focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/20 ${
                        dragging ? 'border-brand-600 bg-brand-50' : 'border-gray-300 bg-gray-50 hover:border-brand-600 hover:bg-brand-50'
                    }`}
                >
                    <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                        <FaFileUpload size={20} aria-hidden="true" />
                    </span>
                    <span className="mt-4 text-base font-medium text-gray-900">
                        {dragging ? 'Drop your resume here' : 'Drag & drop your resume, or click to browse'}
                    </span>
                    <span className="mt-1 text-sm text-gray-500">PDF or DOCX, up to 5 MB. Text-based files only.</span>
                    <input
                        id="resumeUpload"
                        type="file"
                        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        className="sr-only"
                        onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
                    />
                </label>
            ) : (
                <div className="animate-fade-in flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-brand-600">
                        <FaFileAlt aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-900">{file.name}</p>
                        <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                    </div>
                    <button type="button" onClick={onClear} disabled={disabled} className="btn btn-ghost btn-icon btn-sm" aria-label="Remove resume">
                        <FaTimes size={14} />
                    </button>
                </div>
            )}

            <div className="mt-5">
                <label htmlFor="targetRole" className="label">
                    Target role <span className="font-normal text-gray-500">(optional)</span>
                </label>
                <input
                    id="targetRole"
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    maxLength={80}
                    placeholder="e.g. Frontend Developer"
                    autoComplete="off"
                    className="input"
                />
                <p className="field-hint">Helps us check for the keywords recruiters expect for that role.</p>
            </div>

            <button type="button" onClick={onAnalyze} disabled={!file || disabled} className="btn btn-primary btn-lg btn-lift mt-6 w-full">
                Analyze Resume
            </button>
        </div>
    );
};

/* --------------------------------------------------------------- Loading */

const AnalyzingState = ({ fileName }) => {
    const [step, setStep] = useState(0);

    useEffect(() => {
        const id = setInterval(() => setStep((s) => Math.min(s + 1, ANALYSIS_STEPS.length - 1)), 3500);
        return () => clearInterval(id);
    }, []);

    return (
        <div className="card animate-fade-in mx-auto max-w-2xl p-6 sm:p-10" role="status" aria-live="polite">
            <div className="mx-auto flex max-w-sm flex-col items-center text-center">
                {/* Resume sheet with a scanning line */}
                <div className="relative h-28 w-24 overflow-hidden rounded-lg border border-gray-200 bg-white p-3 shadow-xs">
                    <div className="space-y-2">
                        <div className="skeleton h-2 w-2/3" />
                        <div className="skeleton h-1.5 w-full" />
                        <div className="skeleton h-1.5 w-5/6" />
                        <div className="skeleton h-1.5 w-full" />
                        <div className="skeleton h-1.5 w-1/2" />
                        <div className="skeleton h-1.5 w-4/5" />
                    </div>
                    <div className="scan-line absolute inset-x-0 top-2 h-0.5 bg-brand-600" aria-hidden="true" />
                </div>

                <h2 className="mt-6 text-lg font-semibold text-gray-900">Analyzing your resume</h2>
                <p className="mt-1 max-w-full truncate text-sm text-gray-500">{fileName}</p>

                <ul className="mt-6 w-full space-y-3 text-left">
                    {ANALYSIS_STEPS.map((label, i) => (
                        <li key={label} className={`flex items-center gap-3 text-sm transition-colors ${i <= step ? 'text-gray-900' : 'text-gray-400'}`}>
                            {i < step ? (
                                <FaCheckCircle className="text-green-600" aria-hidden="true" />
                            ) : i === step ? (
                                <Spinner className="h-3.5 w-3.5 text-brand-600" />
                            ) : (
                                <span className="h-3.5 w-3.5 rounded-full border border-gray-300" aria-hidden="true" />
                            )}
                            {label}
                        </li>
                    ))}
                </ul>
                <p className="mt-6 text-xs text-gray-500">This usually takes 10 to 30 seconds.</p>
            </div>
        </div>
    );
};

/* ---------------------------------------------------------------- Results */

const CategoryCard = ({ cat, index }) => {
    const Icon = CATEGORY_ICONS[cat.key] || BsPencilSquare;
    const tone = scoreTone(cat.score);
    return (
        <li className="stagger-in card flex flex-col p-5" style={{ '--anim-delay': `${index * 70}ms` }}>
            <div className="flex items-start justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Icon size={18} aria-hidden="true" />
                </span>
                <span className={`text-2xl font-semibold tabular-nums ${tone.text}`}>{cat.score}</span>
            </div>
            <h3 className="mt-4 text-base font-semibold text-gray-900">{cat.label}</h3>
            <div
                className="mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-200"
                role="progressbar"
                aria-label={cat.label}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={cat.score}
            >
                <div
                    className={`bar-mount h-full rounded-full ${tone.bar}`}
                    style={{ width: `${cat.score}%`, '--anim-delay': `${200 + index * 70}ms` }}
                />
            </div>
        </li>
    );
};

const SectionTitle = ({ id, eyebrow, title, subtitle }) => (
    <div className="mb-5">
        {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-700">{eyebrow}</p>}
        <h2 id={id} className="text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-2 text-sm leading-relaxed text-gray-600">{subtitle}</p>}
    </div>
);

const Results = ({ result, fileName, onReset, onStartInterview }) => {
    const tone = scoreTone(result.overallScore);

    return (
        <div className="space-y-10">
            <section aria-labelledby="overall" className="card stagger-in p-6 sm:p-8">
                <div className="flex flex-col items-center gap-6 text-center md:flex-row md:items-center md:text-left">
                    <ScoreRing score={result.overallScore} size={148} stroke={12} label="Overall resume score" />
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                            <span className={`badge ${tone.badge}`}>{bandLabel(result.overallScore)}</span>
                            <span className="badge badge-neutral max-w-[14rem] truncate">{fileName}</span>
                        </div>
                        <h2 id="overall" className="mt-3 text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl">
                            {result.headline || `Your overall resume score is ${result.overallScore} out of 100`}
                        </h2>
                        {result.summary && <p className="mt-2 text-sm leading-relaxed text-gray-600 sm:text-base">{result.summary}</p>}
                    </div>
                </div>
            </section>

            <section aria-labelledby="scores">
                <SectionTitle id="scores" title="Scores" />
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {result.categories.map((cat, i) => (
                        <CategoryCard key={cat.key} cat={cat} index={i} />
                    ))}
                </ul>
            </section>

            {result.recommendations.length > 0 && (
                <section aria-labelledby="improve">
                    <SectionTitle id="improve" title="Top fixes" />
                    <ol className="space-y-3">
                        {result.recommendations.slice(0, 3).map((rec, i) => (
                            <li key={i} className="card flex gap-4 p-5">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700">
                                    {i + 1}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-base font-semibold text-gray-900">{rec.title}</h3>
                                    {rec.detail && <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{rec.detail}</p>}
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>
            )}

            <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                <button type="button" onClick={onReset} className="btn btn-primary btn-lg btn-lift">Analyze another resume</button>
                <button type="button" onClick={onStartInterview} className="btn btn-secondary btn-lg btn-lift">Start a mock interview</button>
            </div>
        </div>
    );
};

/* ------------------------------------------------------------------ Page */

const ResumeAnalyzer = () => {
    const navigate = useNavigate();
    const { userData } = useSelector((state) => state.user);
    const { toast, showToast, hideToast } = useToast();

    const [file, setFile] = useState(null);
    const [targetRole, setTargetRole] = useState('');
    const [status, setStatus] = useState('idle'); // idle | analyzing | done
    const [result, setResult] = useState(null);
    const [analyzedName, setAnalyzedName] = useState('');
    const [showAuth, setShowAuth] = useState(false);
    const topRef = useRef(null);
    const closeAuth = useCallback(() => setShowAuth(false), []);

    const handleFile = (f, error) => {
        if (error) {
            showToast(error);
            return;
        }
        setFile(f);
    };

    const handleAnalyze = async () => {
        if (!file || status === 'analyzing') return;
        if (!userData) {
            setShowAuth(true);
            return;
        }

        setStatus('analyzing');
        try {
            const formData = new FormData();
            formData.append('resume', file);
            if (targetRole.trim()) formData.append('targetRole', targetRole.trim());

            const res = await axios.post(`${serverUrl}/api/resume/analyze`, formData, {
                withCredentials: true,
                timeout: 120000,
            });
            setResult(res.data);
            setAnalyzedName(file.name);
            setStatus('done');
            topRef.current?.scrollIntoView({ block: 'start' });
        } catch (error) {
            console.error('Resume analysis failed:', error);
            if (error?.response?.status === 401) {
                setShowAuth(true);
            } else {
                showToast(getErrorMessage(error, 'Failed to analyze resume.'));
            }
            setStatus('idle');
        }
    };

    const handleReset = () => {
        setFile(null);
        setResult(null);
        setStatus('idle');
        topRef.current?.scrollIntoView({ block: 'start' });
    };

    const handleStartInterview = () => {
        if (!userData) setShowAuth(true);
        else navigate('/interview');
    };

    return (
        <Layout maxWidth="max-w-5xl" footer>
            <Toast toast={toast} onClose={hideToast} />
            {showAuth && <AuthModal onClose={closeAuth} />}
            <div ref={topRef} className="scroll-mt-24" />

            {status !== 'done' && (
                <div className="mx-auto mb-8 max-w-2xl text-center">
                    <span className="badge badge-brand">Resume Analyzer</span>
                    <h1 className="mt-4 text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
                        Know how your resume <span className="text-brand-600">scores</span> before recruiters do
                    </h1>
                    <p className="mt-3 text-base leading-relaxed text-gray-600 text-balance">
                        Upload your resume and get a score with your top fixes.
                    </p>
                </div>
            )}

            {status === 'idle' && (
                <>
                    <UploadPanel
                        file={file}
                        targetRole={targetRole}
                        setTargetRole={setTargetRole}
                        onFile={handleFile}
                        onClear={() => setFile(null)}
                        onAnalyze={handleAnalyze}
                        disabled={false}
                    />
                    <p className="mx-auto mt-4 max-w-2xl text-center text-xs text-gray-500">
                        {userData ? 'Free to use. Your file is read for analysis and not stored.' : 'You will be asked to sign in when you analyze. Free to use.'}
                    </p>
                </>
            )}

            {status === 'analyzing' && <AnalyzingState fileName={file?.name || ''} />}

            {status === 'done' && result && (
                <>
                    <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Resume Analyzer</p>
                            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">Your resume report</h1>
                        </div>
                        <button type="button" onClick={handleReset} className="btn btn-secondary">Analyze another resume</button>
                    </div>
                    <Results result={result} fileName={analyzedName} onReset={handleReset} onStartInterview={handleStartInterview} />
                </>
            )}
        </Layout>
    );
};

export default ResumeAnalyzer;
