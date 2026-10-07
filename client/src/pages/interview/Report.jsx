import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaDownload } from 'react-icons/fa';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Layout from '../../components/Layout';

// Score bands drive semantic color: green = strong, amber = needs work, red = weak.
const getTone = (score) => (score >= 8 ? 'success' : score >= 5 ? 'warning' : 'danger');
const BADGE_CLASS = { success: 'badge-success', warning: 'badge-warning', danger: 'badge-danger' };
const ALERT_CLASS = { success: 'alert-success', warning: 'alert-warning', danger: 'alert-danger' };

const AXIS_TICK = { fill: '#6b7280', fontSize: 12 };

// Shared report view: used right after an interview (step 3) and by /report/:id.
const Report = ({ report }) => {
    const navigate = useNavigate();

    // Safety check just in case
    if (!report) return null;

    const { finalScore, confidence, communication, correctness, questions = [] } = report;

    // Format data for Recharts AreaChart
    const questionScoreData = questions.map((q, index) => ({
        name: `Q${index + 1}`,
        score: q.score || 0
    }));

    // Performance text logic
    let performanceText = "Significant improvement required.";
    let tagLine = "Work on clarity and confident delivery.";
    if (finalScore >= 8) {
        performanceText = "Ready for job opportunities.";
        tagLine = "Excellent clarity and structured responses.";
    } else if (finalScore >= 5) {
        performanceText = "Needs minor improvements before interviews.";
        tagLine = "Good foundation, refine articulation.";
    }
    const overallTone = getTone(finalScore);

    const downloadPDF = () => {
        const doc = new jsPDF('p', 'mm', 'a4');
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 20;
        let currentY = 25;

        // Title
        doc.setFont("helvetica", "bold");
        doc.setFontSize(20);
        doc.setTextColor(37, 99, 235);
        doc.text("AI Interview Performance Report", pageWidth / 2, currentY, { align: "center" });
        currentY += 10;

        // Divider
        doc.setDrawColor(37, 99, 235);
        doc.setLineWidth(1);
        doc.line(margin, currentY, pageWidth - margin, currentY);
        currentY += 15;

        // Final Score Box
        doc.setFillColor(239, 246, 255);
        doc.roundedRect(margin, currentY, pageWidth - (margin * 2), 20, 3, 3, "F");
        doc.setFontSize(14);
        doc.setTextColor(17, 24, 39);
        doc.text(`Final Score: ${finalScore} / 10`, pageWidth / 2, currentY + 12, { align: "center" });
        currentY += 30;

        // Skills Box
        doc.setFillColor(249, 250, 251);
        doc.roundedRect(margin, currentY, pageWidth - (margin * 2), 35, 3, 3, "F");
        doc.setFontSize(12);
        doc.text(`Confidence: ${confidence} / 10`, margin + 5, currentY + 10);
        doc.text(`Communication: ${communication} / 10`, margin + 5, currentY + 20);
        doc.text(`Correctness: ${correctness} / 10`, margin + 5, currentY + 30);
        currentY += 45;

        // Professional Advice
        doc.setFillColor(239, 246, 255);
        doc.setDrawColor(37, 99, 235);
        doc.roundedRect(margin, currentY, pageWidth - (margin * 2), 35, 3, 3, "FD");
        doc.setFontSize(11);
        doc.text("Professional Advice", margin + 5, currentY + 10);
        const splitAdvice = doc.splitTextToSize(tagLine, pageWidth - 30);
        doc.text(splitAdvice, margin + 5, currentY + 20);
        currentY += 50;

        // Table
        const tableBody = questions.map((q, i) => [
            i + 1,
            q.question,
            `${q.score} / 10`,
            q.feedback || "No feedback available for this question."
        ]);

        autoTable(doc, {
            startY: currentY,
            head: [['#', 'Question', 'Score', 'Feedback']],
            body: tableBody,
            theme: 'grid',
            headStyles: { fillColor: [37, 99, 235], halign: 'center' },
            columnStyles: {
                0: { halign: 'center', cellWidth: 10 },
                1: { cellWidth: 55 },
                2: { halign: 'center', cellWidth: 20 },
                3: { cellWidth: 'auto' }
            },
            styles: { fontSize: 9, cellPadding: 4 }
        });

        doc.save("AI_Interview_Report.pdf");
    };


    return (
        <Layout>
            {/* Header */}
            <button type="button" onClick={() => navigate("/history")} className="btn btn-ghost btn-sm -ml-3 mb-4">
                <FaArrowLeft size={12} aria-hidden="true" /> Back to history
            </button>

            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">Interview Analytics Dashboard</h1>
                    <p className="mt-1 text-gray-600">AI Powered Performance Insights</p>
                </div>
                <button type="button" onClick={downloadPDF} className="btn btn-primary shrink-0">
                    <FaDownload size={14} aria-hidden="true" /> Download PDF
                </button>
            </div>

            {/* Overview & chart */}
            <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-6">
                    <section className="card p-6" aria-labelledby="overall-heading">
                        <h2 id="overall-heading" className="text-sm font-medium text-gray-500">Overall Performance</h2>
                        <p className="mt-3 flex items-baseline gap-1.5">
                            <span className="text-5xl font-semibold tracking-tight text-gray-900">{finalScore}</span>
                            <span className="text-lg text-gray-500">/ 10</span>
                        </p>
                        <div className={`alert mt-5 ${ALERT_CLASS[overallTone]}`}>
                            <div>
                                <p className="font-medium">{performanceText}</p>
                                <p className="mt-0.5 opacity-90">{tagLine}</p>
                            </div>
                        </div>
                    </section>

                    <section className="card p-6" aria-labelledby="skills-heading">
                        <h2 id="skills-heading" className="mb-5 text-base font-semibold text-gray-900">Skill Evaluation</h2>
                        <div className="space-y-5">
                            {[
                                { label: "Confidence", val: confidence },
                                { label: "Communication", val: communication },
                                { label: "Correctness", val: correctness }
                            ].map((s) => (
                                <div key={s.label}>
                                    <div className="mb-2 flex justify-between text-sm">
                                        <span className="text-gray-600">{s.label}</span>
                                        <span className="font-medium tabular-nums text-gray-900">{s.val} / 10</span>
                                    </div>
                                    <div
                                        className="h-2 w-full overflow-hidden rounded-full bg-gray-100"
                                        role="progressbar"
                                        aria-label={s.label}
                                        aria-valuemin={0}
                                        aria-valuemax={10}
                                        aria-valuenow={s.val}
                                    >
                                        <div className="h-full rounded-full bg-brand-600" style={{ width: `${(s.val / 10) * 100}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>

                <section className="card flex flex-col p-6 lg:col-span-2" aria-labelledby="trend-heading">
                    <h2 id="trend-heading" className="mb-5 text-base font-semibold text-gray-900">Performance Trend</h2>
                    <div className="min-h-[260px] flex-1">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={questionScoreData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                                <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={AXIS_TICK} />
                                <YAxis
                                    width={32}
                                    domain={[0, 10]}
                                    ticks={[0, 2, 4, 6, 8, 10]}
                                    axisLine={false}
                                    tickLine={false}
                                    tick={AXIS_TICK}
                                />
                                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', boxShadow: 'none', fontSize: 12 }} />
                                <Area type="monotone" dataKey="score" stroke="#2563eb" strokeWidth={2} fill="#dbeafe" fillOpacity={0.7} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </section>
            </div>

            {/* Question breakdown */}
            <section className="card" aria-labelledby="breakdown-heading">
                <h2 id="breakdown-heading" className="border-b border-gray-200 px-6 py-4 text-base font-semibold text-gray-900">
                    Question Breakdown
                </h2>
                <ol className="divide-y divide-gray-200">
                    {questions.map((q, index) => (
                        <li key={index} className="p-6">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Question {index + 1}</p>
                                    <p className="mt-1 font-medium leading-relaxed text-gray-900">{q.question}</p>
                                </div>
                                <span className={`badge self-start ${BADGE_CLASS[getTone(q.score || 0)]}`}>
                                    {q.score || 0} / 10
                                </span>
                            </div>
                            <div className="mt-4 rounded-lg bg-gray-50 p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">AI Feedback</p>
                                <p className="mt-1 text-sm leading-relaxed text-gray-700">
                                    {q.feedback || "No feedback available for this question."}
                                </p>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>
        </Layout>
    );
};

export default Report;
