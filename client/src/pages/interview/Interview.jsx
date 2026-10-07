import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { FaMicrophone, FaMicrophoneSlash, FaArrowRight, FaUserTie } from 'react-icons/fa';
import { serverUrl } from '../../App';
import Timer from '../../components/Timer';
import { LogoMark } from '../../components/Logo';
import { Toast, Spinner } from '../../components/Toast';
import { useToast, getErrorMessage } from '../../utils/toast';

const INTERVIEWERS = [{ gender: "female" }, { gender: "male" }];

const FEMALE_VOICE_HINTS = ['zira', 'samantha', 'susan', 'hazel', 'karen', 'victoria', 'female'];
const MALE_VOICE_HINTS = ['david', 'mark', 'daniel', 'alex', 'george', 'male'];

const pickInterviewer = () => INTERVIEWERS[Math.floor(Math.random() * INTERVIEWERS.length)];

const findVoice = (voices, gender) => {
    const english = voices.filter((v) => v.lang?.toLowerCase().startsWith('en'));
    const pool = english.length > 0 ? english : voices;
    const hints = gender === "female" ? FEMALE_VOICE_HINTS : MALE_VOICE_HINTS;
    const match = pool.find((v) => {
        const name = v.name.toLowerCase();
        if (gender === "male" && name.includes('female')) return false;
        return hints.some((hint) => name.includes(hint));
    });
    return match || pool[0] || null;
};

const Interview = ({ interviewData, onFinish, onExit }) => {
    const { interviewId, questions = [], userName } = interviewData || {};

    const [currentIndex, setCurrentIndex] = useState(0);
    const [answer, setAnswer] = useState("");
    const [feedback, setFeedback] = useState("");
    const [isIntroPhase, setIsIntroPhase] = useState(true);

    const [interviewer] = useState(pickInterviewer);

    const [isAiPlaying, setIsAiPlaying] = useState(false);
    const [isMicOn, setIsMicOn] = useState(false);
    const [selectedVoice, setSelectedVoice] = useState(null);
    const [voicesReady, setVoicesReady] = useState(() => !window.speechSynthesis);
    const [subtitle, setSubtitle] = useState("");

    const [timeLeft, setTimeLeft] = useState(questions[0]?.timeLimit || 60);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isFinishing, setIsFinishing] = useState(false);

    const recognitionRef = useRef(null);
    const wantMicRef = useRef(false);
    const speechIdRef = useRef(0);
    const autoSubmittedRef = useRef(false);
    const selectedVoiceRef = useRef(null);

    const { toast, showToast, hideToast } = useToast();

    const currentQuestion = questions[currentIndex];
    const micSupported = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

    useEffect(() => {
        selectedVoiceRef.current = selectedVoice;
    }, [selectedVoice]);

    useEffect(() => {
        const synth = window.speechSynthesis;
        if (!synth) return;

        const loadVoices = () => {
            const voices = synth.getVoices();
            if (voices.length === 0) return;
            setSelectedVoice(findVoice(voices, interviewer.gender));
            setVoicesReady(true);
        };

        loadVoices();
        synth.onvoiceschanged = loadVoices;
        const fallbackTimer = setTimeout(() => setVoicesReady(true), 1500);

        return () => {
            clearTimeout(fallbackTimer);
            synth.onvoiceschanged = null;
        };
    }, [interviewer]);

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) return;

        const recognition = new SpeechRecognition();
        recognition.lang = 'en-US';
        recognition.continuous = true;
        recognition.interimResults = false;

        recognition.onresult = (event) => {
            let transcript = "";
            for (let i = event.resultIndex; i < event.results.length; i++) {
                if (event.results[i].isFinal) transcript += event.results[i][0].transcript + " ";
            }
            transcript = transcript.trim();
            if (transcript) {
                setAnswer((prev) => prev + (prev ? " " : "") + transcript);
            }
        };

        recognition.onerror = (event) => {
            if (event.error === 'no-speech' || event.error === 'aborted') return;
            console.warn("Speech recognition error:", event.error);
            wantMicRef.current = false;
            setIsMicOn(false);
            if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                showToast("Microphone access is blocked. Allow it in your browser settings or type your answer.");
            } else {
                showToast(`Voice input stopped (${event.error}). You can type your answer instead.`, "warning");
            }
        };

        recognition.onend = () => {
            if (wantMicRef.current) {
                setTimeout(() => {
                    if (!wantMicRef.current) return;
                    try {
                        recognition.start();
                    } catch {
                        /* already running */
                    }
                }, 300);
            }
        };

        recognitionRef.current = recognition;

        return () => {
            wantMicRef.current = false;
            recognition.onend = null;
            try {
                recognition.abort();
            } catch {
                /* not started */
            }
        };
    }, [showToast]);

    useEffect(() => {
        const recognition = recognitionRef.current;
        if (!recognition) return;

        wantMicRef.current = isMicOn && !isAiPlaying;
        try {
            if (wantMicRef.current) recognition.start();
            else recognition.stop();
        } catch {
            /* already started/stopped */
        }
    }, [isMicOn, isAiPlaying]);

    function toggleMic() {
        if (!micSupported) {
            showToast("Voice input is not supported in this browser. Please type your answer.", "warning");
            return;
        }
        setIsMicOn((prev) => !prev);
    }

    function speakText(text) {
        return new Promise((resolve) => {
            const id = ++speechIdRef.current;
            const synth = window.speechSynthesis;
            let finished = false;
            let safetyTimer;

            const finish = () => {
                if (finished) return;
                finished = true;
                clearTimeout(safetyTimer);
                if (speechIdRef.current === id) {
                    setIsAiPlaying(false);
                    setSubtitle("");
                }
                resolve();
            };

            safetyTimer = setTimeout(finish, 4000 + text.length * 90);
            setIsAiPlaying(true);
            setSubtitle(text);

            if (!synth) {
                setTimeout(finish, Math.min(3500, 1000 + text.length * 35));
                return;
            }

            synth.cancel();

            const humanText = text.replace(/,/g, ', ...').replace(/\./g, '. ...');
            const utterance = new SpeechSynthesisUtterance(humanText);
            if (selectedVoiceRef.current) utterance.voice = selectedVoiceRef.current;
            utterance.rate = 0.95;
            utterance.pitch = 1.05;
            utterance.onend = finish;
            utterance.onerror = finish;

            synth.speak(utterance);
        });
    }

    async function submitAnswer() {
        if (isSubmitting || !currentQuestion) return;
        setIsSubmitting(true);
        setIsMicOn(false);

        try {
            const timeTaken = (currentQuestion.timeLimit || 60) - timeLeft;

            const result = await axios.post(`${serverUrl}/api/interview/submitAnswer`, {
                interviewId,
                questionIndex: currentIndex,
                answer,
                timeTaken
            }, { withCredentials: true, timeout: 60000 });

            const evaluation = result.data.feedback || "Answer recorded.";
            setFeedback(evaluation);
            setIsSubmitting(false);
            await speakText(evaluation);
        } catch (error) {
            console.error("Failed to submit answer:", error);
            showToast(`${getErrorMessage(error, "Failed to submit your answer.")} Press Submit Answer to retry.`);
            setIsSubmitting(false);
        }
    }

    useEffect(() => {
        if (!voicesReady || questions.length === 0) return;
        let cancelled = false;

        const run = async () => {
            if (isIntroPhase) {
                await speakText(`Hi ${userName || "there"}, it's great to meet you today. I hope you are feeling confident and ready. I will ask you a few questions. Just answer naturally and take your time. Let's begin.`);
                if (cancelled) return;
                setTimeLeft(questions[0]?.timeLimit || 60);
                setIsIntroPhase(false);
            } else if (currentQuestion) {
                await new Promise((res) => setTimeout(res, 800));
                if (cancelled) return;

                if (currentIndex === questions.length - 1) {
                    await speakText("Alright, this one might be a bit more challenging.");
                    if (cancelled) return;
                }

                await speakText(currentQuestion.question);
                if (cancelled) return;
                if (micSupported) setIsMicOn(true);
            }
        };

        run();

        return () => {
            cancelled = true;
            window.speechSynthesis?.cancel();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isIntroPhase, currentIndex, voicesReady]);

    const timeUp = timeLeft === 0;
    const hasQuestion = Boolean(currentQuestion);

    useEffect(() => {
        if (isIntroPhase || !hasQuestion || isSubmitting || isAiPlaying || feedback || timeUp) return;

        const timer = setInterval(() => {
            setTimeLeft((prev) => Math.max(0, prev - 1));
        }, 1000);

        return () => clearInterval(timer);
    }, [currentIndex, isIntroPhase, hasQuestion, isSubmitting, isAiPlaying, feedback, timeUp]);

    useEffect(() => {
        if (timeLeft === 0 && !isIntroPhase && !feedback && !isSubmitting && !autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            submitAnswer();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [timeLeft, isIntroPhase, feedback, isSubmitting]);

    const finishInterview = async () => {
        setIsFinishing(true);
        try {
            const result = await axios.post(`${serverUrl}/api/interview/finish`, {
                interviewId
            }, { withCredentials: true, timeout: 30000 });

            window.speechSynthesis?.cancel();
            onFinish(result.data);
        } catch (error) {
            console.error("Failed to finish interview:", error);
            showToast(`${getErrorMessage(error, "Failed to finish the interview.")} Press Finish Interview to retry.`);
            setIsFinishing(false);
        }
    };

    const handleNext = async () => {
        if (isFinishing) return;

        if (currentIndex + 1 >= questions.length) {
            await finishInterview();
            return;
        }

        setAnswer("");
        setFeedback("");
        await speakText("Alright, let's move to the next question.");

        const nextIndex = currentIndex + 1;
        autoSubmittedRef.current = false;
        setTimeLeft(questions[nextIndex]?.timeLimit || 60);
        setCurrentIndex(nextIndex);
    };

    if (!interviewId || questions.length === 0) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
                <div className="card w-full max-w-md p-8 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                        <FaUserTie aria-hidden="true" />
                    </div>
                    <h1 className="mt-4 text-lg font-semibold text-gray-900">No interview questions available</h1>
                    <p className="mt-1 text-sm text-gray-600">The interview could not be loaded. Please go back and start again.</p>
                    <button type="button" onClick={onExit} className="btn btn-primary mt-6">
                        Back to Setup
                    </button>
                </div>
            </div>
        );
    }

    const statusLabel = isAiPlaying ? "AI Speaking..." : isSubmitting ? "Evaluating..." : isMicOn ? "Listening..." : "Ready";
    const statusActive = isAiPlaying || isMicOn;
    const completedCount = isIntroPhase ? 0 : currentIndex + (feedback ? 1 : 0);

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 md:p-6">
            <Toast toast={toast} onClose={hideToast} />
            <div className="card flex min-h-[80vh] w-full max-w-6xl flex-col overflow-hidden lg:flex-row">

                {/* Interviewer panel (left) */}
                <aside
                    className="flex w-full flex-col items-center gap-5 border-b border-gray-200 bg-gray-50 p-6 lg:w-[35%] lg:border-b-0 lg:border-r"
                    aria-label="Interviewer"
                >
                    <div
                        className={`relative flex aspect-square w-full max-w-xs items-center justify-center overflow-hidden rounded-xl bg-gray-900 sm:max-w-sm lg:max-w-md ${isAiPlaying || isMicOn ? 'voice-waves-active' : ''}`}
                        style={{ '--wave-color': isAiPlaying ? '#60a5fa' : '#4ade80' }}
                    >
                        <div className="relative flex h-24 w-24 items-center justify-center" aria-hidden="true">
                            <span className="voice-wave" />
                            <span className="voice-wave" />
                            <span className="voice-wave" />
                            <span className="voice-wave" />
                            <LogoMark className="relative z-10 h-24 w-24" iconSize={44} />
                        </div>
                        {subtitle && (
                            <div className="absolute inset-x-0 bottom-0 p-3 text-center">
                                <p className="inline-block rounded-md bg-gray-900/80 px-3 py-1.5 text-sm text-white">
                                    {subtitle}
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="card flex w-full max-w-xs items-center justify-between p-4 sm:max-w-sm lg:max-w-md">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Interview Status</p>
                            <p className="mt-1.5 flex items-center gap-2 text-sm font-medium text-gray-900" role="status">
                                <span
                                    className={`h-2 w-2 rounded-full ${statusActive ? 'bg-brand-600' : 'bg-gray-300'}`}
                                    aria-hidden="true"
                                />
                                {statusLabel}
                            </p>
                        </div>
                        <Timer timeLeft={timeLeft} totalTime={currentQuestion?.timeLimit || 60} />
                    </div>
                </aside>

                {/* Question & answer panel (right) */}
                <section className="flex flex-1 flex-col p-6 md:p-8">
                    <h1 className="mb-4 text-lg font-semibold text-gray-900">AI Smart Interview</h1>

                    <div
                        className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-gray-100"
                        role="progressbar"
                        aria-label="Interview progress"
                        aria-valuemin={0}
                        aria-valuemax={questions.length}
                        aria-valuenow={completedCount}
                    >
                        <div
                            className="h-full rounded-full bg-brand-600 transition-all duration-300"
                            style={{ width: `${(completedCount / questions.length) * 100}%` }}
                        />
                    </div>

                    {isIntroPhase && (
                        <div className="mb-6 flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-5 text-gray-600" role="status">
                            <Spinner />
                            <span>{voicesReady ? "Your interviewer is introducing themselves..." : "Preparing your interviewer..."}</span>
                        </div>
                    )}

                    {!isIntroPhase && (
                        <div key={currentIndex} className="animate-fade-in mb-6 rounded-xl border border-gray-200 bg-gray-50 p-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                Question {currentIndex + 1} of {questions.length}
                            </p>
                            <p className="mt-2 text-lg font-medium leading-relaxed text-gray-900">
                                {currentQuestion?.question}
                            </p>
                        </div>
                    )}

                    <label htmlFor="answer" className="sr-only">Your answer</label>
                    <textarea
                        id="answer"
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        placeholder="Type or speak your answer here..."
                        disabled={isIntroPhase || isSubmitting || !!feedback}
                        className="input min-h-40 flex-1 resize-none p-4 text-base"
                    />

                    {feedback && (
                        <div className="animate-fade-in mt-5 rounded-lg border border-brand-200 bg-brand-50 p-4" role="status">
                            <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">AI Feedback</p>
                            <p className="mt-1 text-sm leading-relaxed text-gray-800">{feedback}</p>
                        </div>
                    )}

                    <div className="mt-6 flex items-center gap-3">
                        {!feedback ? (
                            <>
                                <button
                                    type="button"
                                    onClick={toggleMic}
                                    disabled={isSubmitting || isIntroPhase}
                                    title={micSupported ? "Toggle microphone" : "Voice input is not supported in this browser"}
                                    aria-pressed={isMicOn}
                                    aria-label={isMicOn ? "Turn microphone off" : "Turn microphone on"}
                                    className={`btn btn-secondary btn-icon btn-lg w-11 shrink-0 ${isMicOn ? 'border-brand-600 bg-brand-50 text-brand-700' : ''}`}
                                >
                                    {isMicOn ? <FaMicrophone /> : <FaMicrophoneSlash />}
                                </button>

                                <button
                                    type="button"
                                    onClick={submitAnswer}
                                    disabled={isSubmitting || isIntroPhase}
                                    className="btn btn-primary btn-lg flex-1"
                                >
                                    {isSubmitting ? <><Spinner className="h-5 w-5" /> Evaluating...</> : "Submit Answer"}
                                </button>
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={handleNext}
                                disabled={isFinishing}
                                className="btn btn-primary btn-lg w-full"
                            >
                                {isFinishing ? (
                                    <><Spinner className="h-5 w-5" /> Generating report...</>
                                ) : (
                                    <>{currentIndex + 1 >= questions.length ? "Finish Interview" : "Next Question"} <FaArrowRight aria-hidden="true" /></>
                                )}
                            </button>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
};

export default Interview;
