import { useState } from 'react';
import {
    BsRobot, BsBriefcase, BsMic, BsStopwatch,
    BsFileEarmarkText, BsChatSquareText, BsVolumeUp, BsGraphUp, BsBarChart, BsClockHistory,
    BsChevronDown, BsChevronRight, BsCloudUpload, BsCpu, BsListCheck, BsChatLeftText, BsFileEarmarkCheck
} from 'react-icons/bs';
import { FaCheckCircle } from 'react-icons/fa';
import { useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Layout from '../components/Layout';
import AuthModal from '../components/AuthModal';
import Reveal from '../components/Reveal';
import ScoreRing from '../components/ScoreRing';

const stepsData = [
    {
        icon: <BsBriefcase size={20} aria-hidden="true" />,
        step: "Step 1",
        title: "Role & Experience Selection",
        description: "AI adjusts difficulty based on selected job role."
    },
    {
        icon: <BsMic size={20} aria-hidden="true" />,
        step: "Step 2",
        title: "Smart Voice Interview",
        description: "Real-time conversation with adaptive questions."
    },
    {
        icon: <BsStopwatch size={20} aria-hidden="true" />,
        step: "Step 3",
        title: "Timer Based Simulation",
        description: "Time-bound answering to simulate real pressure."
    }
];

const featuresData = [
    {
        icon: <BsFileEarmarkText size={20} aria-hidden="true" />,
        title: "Resume-Based Questions",
        description: "Upload a PDF or DOCX resume and get questions tailored to your projects, skills, and experience."
    },
    {
        icon: <BsChatSquareText size={20} aria-hidden="true" />,
        title: "HR & Technical Modes",
        description: "Choose a behavioral HR round or a technical round for the role you are preparing for."
    },
    {
        icon: <BsVolumeUp size={20} aria-hidden="true" />,
        title: "Voice Interviewer",
        description: "Questions are read aloud and you can answer by speaking. Typing is available if you prefer."
    },
    {
        icon: <BsGraphUp size={20} aria-hidden="true" />,
        title: "Progressive Difficulty",
        description: "Each interview has 5 questions that move from Easy to Medium to Hard, each with its own time limit."
    },
    {
        icon: <BsBarChart size={20} aria-hidden="true" />,
        title: "Scored Feedback",
        description: "Every answer is rated on confidence, communication, and correctness, with written feedback."
    },
    {
        icon: <BsClockHistory size={20} aria-hidden="true" />,
        title: "Reports & History",
        description: "Review your performance trend, download a PDF report, and revisit past interviews anytime."
    }
];

const resumeFlow = [
    { icon: <BsCloudUpload size={20} aria-hidden="true" />, title: "Resume Upload", description: "Drop in a PDF or DOCX." },
    { icon: <BsCpu size={20} aria-hidden="true" />, title: "AI Analysis", description: "Content and structure are reviewed." },
    { icon: <BsListCheck size={20} aria-hidden="true" />, title: "Detailed Scores", description: "Nine categories, each scored." },
    { icon: <BsChatLeftText size={20} aria-hidden="true" />, title: "Personalized Feedback", description: "Why each score was given." },
    { icon: <BsFileEarmarkCheck size={20} aria-hidden="true" />, title: "Improved Resume", description: "Fix the top items and re-check." }
];

const resumeSampleScores = [
    { label: "ATS Compatibility", val: 82 },
    { label: "Skills & Keywords", val: 64 },
    { label: "Work Experience", val: 71 },
    { label: "Achievements", val: 46 }
];

const resumePoints = [
    "Scores ATS compatibility, structure, skills, experience, projects, education, achievements, content quality, and readability.",
    "Flags missing keywords, weak bullet points, formatting problems, and content you can cut.",
    "Ends with a prioritized action plan, so you know which fix to make first.",
    "Helps you catch problems before a recruiter or an applicant tracking system does."
];

const statsData = [
    { value: "5", label: "Questions per interview" },
    { value: "3", label: "Skills scored per answer" },
    { value: "60–120s", label: "Time limit per question" },
    { value: "1000", label: "Free credits for new accounts" }
];

const sampleSkills = [
    { label: "Confidence", val: 8 },
    { label: "Communication", val: 7 },
    { label: "Correctness", val: 9 }
];

const faqData = [
    {
        q: "Do I need to upload a resume?",
        a: "No. You can pick a role, experience level, and interview mode and start right away. If you do upload a resume, questions are tailored to your projects and skills. PDF and DOCX files up to 5 MB are supported, and the file must contain selectable text."
    },
    {
        q: "How do credits work?",
        a: "Each interview uses 50 credits, and every new account starts with 1000 free credits. You can add more credits from the Pricing page."
    },
    {
        q: "What does the Resume Analyzer do?",
        a: "It reads your PDF or DOCX resume and gives an overall score plus scores for ATS compatibility, structure, skills, experience, projects, education, achievements, content quality, and readability. Each score comes with the reason behind it and steps to improve. You need to be signed in to run an analysis."
    },
    {
        q: "Do I need a microphone?",
        a: "No. Voice answers are supported in browsers that offer speech recognition, and you can always type your answer instead."
    },
    {
        q: "What do I get after an interview?",
        a: "A report with your overall score, a skill evaluation for confidence, communication, and correctness, and a performance trend across questions. You can download it as a PDF and find it again in your history."
    }
];

const SectionHeader = ({ id, eyebrow, title, subtitle }) => (
    <Reveal className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
        {eyebrow && (
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-brand-700">{eyebrow}</p>
        )}
        <h2 id={id} className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
            {title}
        </h2>
        {subtitle && (
            <p className="mt-3 text-base leading-relaxed text-gray-600 text-balance">{subtitle}</p>
        )}
    </Reveal>
);

const IconTile = ({ children }) => (
    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600 transition-colors duration-200 group-hover:bg-brand-100">
        {children}
    </div>
);

const Home = () => {
    const navigate = useNavigate();
    const { userData } = useSelector((state) => state.user);
    const [showAuth, setShowAuth] = useState(false);

    const handleProtectedNavigation = (path) => {
        if (!userData) {
            setShowAuth(true);
        } else {
            navigate(path);
        }
    };

    return (
        <Layout footer>
            {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}

            <div className="divide-y divide-gray-200">
                {/* Hero */}
                <section className="py-10 text-center sm:py-16">
                    <div className="mx-auto max-w-3xl">
                        <Reveal>
                            <span className="badge badge-brand">
                                <BsRobot size={14} aria-hidden="true" /> AI Powered Smart Interview Platform
                            </span>
                        </Reveal>

                        <Reveal as="h1" delay={80} className="mt-6 text-4xl font-semibold leading-tight tracking-tight text-gray-900 sm:text-5xl">
                            Practice Interview with <br className="hidden sm:block" />
                            <span className="text-brand-600">AI Intelligence</span>
                        </Reveal>

                        <Reveal as="p" delay={160} className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-gray-600 text-pretty sm:text-lg">
                            Role-based mock interviews with adaptive difficulty and instant performance evaluation. Answer by voice, get scored feedback on every response, and track your improvement over time.
                        </Reveal>

                        <Reveal delay={240} className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                            <button
                                type="button"
                                onClick={() => handleProtectedNavigation("/interview")}
                                className="btn btn-primary btn-lg btn-lift sm:min-w-44"
                            >
                                Start Interview
                            </button>
                            <button
                                type="button"
                                onClick={() => handleProtectedNavigation("/history")}
                                className="btn btn-secondary btn-lg btn-lift sm:min-w-44"
                            >
                                View History
                            </button>
                        </Reveal>

                        <Reveal delay={320} className="mt-6">
                            <Link to="/resume-analyzer" className="group inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900">
                                Score your resume with the Resume Analyzer
                                <BsChevronRight size={12} className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                            </Link>
                        </Reveal>
                    </div>
                </section>

                {/* Preview + key facts */}
                <section className="py-12 sm:py-16" aria-labelledby="preview">
                    <SectionHeader id="preview" eyebrow="Preview" title="See what you get" />

                    <Reveal className="card mx-auto max-w-4xl overflow-hidden">
                        <div className="grid md:grid-cols-2">
                            <div className="p-6 sm:p-8">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="badge badge-neutral">Question 3 of 5</span>
                                    <span className="badge badge-brand">Technical</span>
                                    <span className="badge badge-neutral">Medium</span>
                                </div>
                                <p className="mt-5 text-lg font-medium leading-relaxed text-gray-900">
                                    Describe a challenging technical problem you solved and explain the approach you took to fix it.
                                </p>
                                <p className="mt-5 inline-flex items-center gap-2 text-sm text-gray-600">
                                    <BsStopwatch size={16} className="text-brand-600" aria-hidden="true" />
                                    90 seconds to answer
                                </p>
                            </div>

                            <div className="border-t border-gray-200 bg-gray-50 p-6 sm:p-8 md:border-l md:border-t-0">
                                <div className="mb-5 flex items-center justify-between">
                                    <h3 className="text-base font-semibold text-gray-900">Skill Evaluation</h3>
                                    <span className="badge badge-neutral bg-white">Sample</span>
                                </div>
                                <div className="space-y-5">
                                    {sampleSkills.map((skill) => (
                                        <div key={skill.label}>
                                            <div className="mb-2 flex justify-between text-sm">
                                                <span className="text-gray-600">{skill.label}</span>
                                                <span className="font-medium tabular-nums text-gray-900">{skill.val} / 10</span>
                                            </div>
                                            <div
                                                className="h-2 w-full overflow-hidden rounded-full bg-gray-200"
                                                role="progressbar"
                                                aria-label={skill.label}
                                                aria-valuemin={0}
                                                aria-valuemax={10}
                                                aria-valuenow={skill.val}
                                            >
                                                <div className="bar-fill h-full rounded-full bg-brand-600" style={{ width: `${skill.val * 10}%` }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </Reveal>

                    <Reveal as="dl" delay={80} className="mx-auto mt-6 grid max-w-4xl grid-cols-2 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 shadow-xs lg:grid-cols-4">
                        {statsData.map((stat) => (
                            <div key={stat.label} className="flex flex-col-reverse justify-end bg-white px-4 py-6 text-center">
                                <dt className="mt-1 text-sm text-gray-600">{stat.label}</dt>
                                <dd className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">{stat.value}</dd>
                            </div>
                        ))}
                    </Reveal>
                </section>

                {/* How it works */}
                <section className="py-12 sm:py-16" aria-labelledby="how-it-works">
                    <SectionHeader id="how-it-works" eyebrow="Getting started" title="How it works" />
                    <ol className="grid grid-cols-1 gap-6 md:grid-cols-3">
                        {stepsData.map((item, i) => (
                            <Reveal as="li" key={item.step} delay={i * 90} className="card card-hover group relative p-6">
                                <IconTile>{item.icon}</IconTile>
                                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-brand-700">{item.step}</p>
                                <h3 className="mt-1 text-lg font-semibold text-gray-900">{item.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.description}</p>
                                {i < stepsData.length - 1 && (
                                    <BsChevronRight
                                        size={14}
                                        className="absolute top-1/2 -right-[19px] hidden -translate-y-1/2 text-gray-400 md:block"
                                        aria-hidden="true"
                                    />
                                )}
                            </Reveal>
                        ))}
                    </ol>
                </section>

                {/* Features */}
                <section className="py-12 sm:py-16" aria-labelledby="features">
                    <SectionHeader
                        id="features"
                        eyebrow="Features"
                        title="Everything you need to prepare"
                        subtitle="Realistic practice and clear feedback in one place."
                    />
                    <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {featuresData.map((item, i) => (
                            <Reveal as="li" key={item.title} delay={(i % 3) * 90} className="card card-hover group p-6">
                                <IconTile>{item.icon}</IconTile>
                                <h3 className="mt-4 text-lg font-semibold text-gray-900">{item.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.description}</p>
                            </Reveal>
                        ))}
                    </ul>
                </section>

                {/* Resume Analyzer */}
                <section className="py-12 sm:py-16" aria-labelledby="resume-analyzer">
                    <SectionHeader
                        id="resume-analyzer"
                        eyebrow="Resume Analyzer"
                        title="Fix your resume before you apply"
                        subtitle="Upload your resume and get a scored report with clear reasons and a prioritized plan to improve it."
                    />

                    <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        {resumeFlow.map((item, i) => (
                            <Reveal as="li" key={item.title} delay={i * 80} className="card card-hover group relative p-5">
                                <IconTile>{item.icon}</IconTile>
                                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-brand-700">Step {i + 1}</p>
                                <h3 className="mt-1 text-base font-semibold text-gray-900">{item.title}</h3>
                                <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{item.description}</p>
                                {i < resumeFlow.length - 1 && (
                                    <BsChevronRight
                                        size={14}
                                        className="absolute top-1/2 -right-[17px] hidden -translate-y-1/2 text-gray-400 lg:block"
                                        aria-hidden="true"
                                    />
                                )}
                            </Reveal>
                        ))}
                    </ol>

                    <div className="mx-auto mt-10 grid max-w-5xl items-center gap-8 md:grid-cols-2 md:gap-12">
                        <Reveal>
                            <h3 className="text-xl font-semibold tracking-tight text-gray-900">What you get</h3>
                            <ul className="mt-5 space-y-4">
                                {resumePoints.map((point) => (
                                    <li key={point} className="flex items-start gap-3 text-sm leading-relaxed text-gray-700">
                                        <FaCheckCircle className="mt-0.5 shrink-0 text-brand-600" aria-hidden="true" />
                                        <span>{point}</span>
                                    </li>
                                ))}
                            </ul>
                            <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                                <Link to="/resume-analyzer" className="btn btn-primary btn-lg btn-lift">
                                    Analyze My Resume
                                </Link>
                                <span className="text-sm text-gray-500">PDF or DOCX, up to 5 MB</span>
                            </div>
                        </Reveal>

                        <Reveal delay={100} className="card overflow-hidden">
                            <div className="flex items-center gap-5 border-b border-gray-200 p-5 sm:p-6">
                                <ScoreRing score={74} size={96} stroke={9} mode="reveal" delay={300} label="Sample overall resume score" />
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-base font-semibold text-gray-900">Overall Resume Score</h3>
                                        <span className="badge badge-neutral bg-white">Sample</span>
                                    </div>
                                    <p className="mt-1 text-sm text-gray-600">Good foundation. Achievements need measurable results.</p>
                                </div>
                            </div>
                            <div className="space-y-5 bg-gray-50 p-5 sm:p-6">
                                {resumeSampleScores.map((item, i) => (
                                    <div key={item.label} className="score-pop" style={{ '--anim-delay': `${400 + i * 150}ms` }}>
                                        <div className="mb-2 flex justify-between text-sm">
                                            <span className="text-gray-600">{item.label}</span>
                                            <span className="font-medium tabular-nums text-gray-900">{item.val} / 100</span>
                                        </div>
                                        <div
                                            className="h-2 w-full overflow-hidden rounded-full bg-gray-200"
                                            role="progressbar"
                                            aria-label={item.label}
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                            aria-valuenow={item.val}
                                        >
                                            <div
                                                className={`bar-fill bar-seq h-full rounded-full ${item.val >= 75 ? 'bg-green-600' : item.val >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                                                style={{ width: `${item.val}%`, '--anim-delay': `${400 + i * 150}ms` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Reveal>
                    </div>
                </section>

                {/* FAQ */}
                <section className="py-12 sm:py-16" aria-labelledby="faq">
                    <SectionHeader id="faq" eyebrow="FAQ" title="Common questions" />
                    <div className="mx-auto max-w-3xl space-y-3">
                        {faqData.map((item, i) => (
                            <Reveal key={item.q} delay={i * 60}>
                                <details className="card group">
                                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-4 text-left text-base font-medium text-gray-900 marker:hidden [&::-webkit-details-marker]:hidden">
                                        {item.q}
                                        <BsChevronDown
                                            size={14}
                                            className="shrink-0 text-gray-500 transition-transform duration-200 group-open:rotate-180"
                                            aria-hidden="true"
                                        />
                                    </summary>
                                    <p className="px-5 pb-5 text-sm leading-relaxed text-gray-600">{item.a}</p>
                                </details>
                            </Reveal>
                        ))}
                    </div>
                </section>

                {/* Closing CTA */}
                <section className="py-12 text-center sm:py-16" aria-labelledby="get-started">
                    <Reveal className="mx-auto max-w-2xl">
                        <h2 id="get-started" className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
                            Ready to practice?
                        </h2>
                        <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-gray-600 text-balance">
                            New accounts start with 1000 free credits. Pick a role, start your first interview, and see your report in minutes.
                        </p>
                        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                            <button
                                type="button"
                                onClick={() => handleProtectedNavigation("/interview")}
                                className="btn btn-primary btn-lg btn-lift sm:min-w-44"
                            >
                                Start Interview
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate("/pricing")}
                                className="btn btn-secondary btn-lg btn-lift sm:min-w-44"
                            >
                                View Pricing
                            </button>
                            <Link to="/resume-analyzer" className="btn btn-secondary btn-lg btn-lift sm:min-w-44">
                                Analyze My Resume
                            </Link>
                        </div>
                    </Reveal>
                </section>
            </div>
        </Layout>
    );
};

export default Home;
