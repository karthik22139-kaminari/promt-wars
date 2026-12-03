import React, { useState } from "react";
import {
  Check,
  Copy,
  FileText,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
} from "lucide-react";
import { JobRoleItem, StudentProfile } from "../types/career";

interface IdentityJobsViewProps {
  profile: StudentProfile;
  jobs: JobRoleItem[];
  onUpdateJobStatus: (jobId: string, status: JobRoleItem["applicationStatus"]) => void;
}

interface TailoredResult {
  linkedinHeadline: string;
  linkedinAbout: string;
  tailoredBullets: string[];
  missingKeywords: string[];
  readinessVerdict: string;
  honestFeedback: string;
}

interface InterviewTurn {
  question: string;
  focusArea: string;
  tip?: string;
  feedback?: {
    strengths: string;
    improvements: string;
    strongSampleAnswer: string;
  };
}

export const IdentityJobsView: React.FC<IdentityJobsViewProps> = ({
  profile,
  jobs,
  onUpdateJobStatus,
}) => {
  const [subTab, setSubTab] = useState<"jobs" | "resume" | "interview">("jobs");

  // Resume Tailor state
  const [selectedJobId, setSelectedJobId] = useState<string>(jobs[0]?.id || "");
  const [customRoleTitle, setCustomRoleTitle] = useState("");
  const [tailoring, setTailoring] = useState(false);
  const [tailored, setTailored] = useState<TailoredResult | null>(null);
  const [tailorError, setTailorError] = useState<string | null>(null);
  const [copiedResume, setCopiedResume] = useState(false);

  // Mock Interview state
  const [interviewRole, setInterviewRole] = useState(profile.chosenCareerTitle);
  const [interviewStarted, setInterviewStarted] = useState(false);
  const [interviewLoading, setInterviewLoading] = useState(false);
  const [interviewError, setInterviewError] = useState<string | null>(null);
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState("");

  const activeSkills = new Set(
    profile.skills
      .filter((s) => s.status !== "Not Started")
      .map((s) => s.name.toLowerCase())
  );

  async function runResumeTailor(targetJob?: JobRoleItem) {
    setTailorError(null);
    setTailoring(true);

    const jobObj =
      targetJob ||
      jobs.find((j) => j.id === selectedJobId) || {
        roleTitle: customRoleTitle || profile.chosenCareerTitle,
        company: "Target Organization",
        requiredSkills: profile.skills.map((s) => s.name),
      };

    try {
      const res = await fetch("/api/career/resume-tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetOpportunity: jobObj,
          profile: {
            name: profile.name,
            educationStage: profile.educationStage,
            streamOrMajor: profile.streamOrMajor,
            skills: profile.skills.map((s) => `${s.name} (${s.status})`),
            projects: profile.projects.map((p) => ({
              title: p.title,
              problemSolved: p.problemSolved,
              techStack: p.techStack,
              deliverable: p.deliverable,
            })),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to tailor resume.");
      setTailored(data);
    } catch (err) {
      setTailorError(err instanceof Error ? err.message : "Could not optimize profile.");
    } finally {
      setTailoring(false);
    }
  }

  function handleTailorForRole(job: JobRoleItem) {
    setSelectedJobId(job.id);
    setSubTab("resume");
    runResumeTailor(job);
  }

  function copyFullResumeMarkdown() {
    const bullets = tailored?.tailoredBullets?.length
      ? tailored.tailoredBullets
      : profile.projects.map((p) => `Built ${p.title}: ${p.problemSolved} (${p.techStack.join(", ")})`);

    const md = `# ${profile.name}
${profile.city} · ${profile.educationStage} · ${profile.streamOrMajor}
Target Role: ${profile.chosenCareerTitle}

## Summary
${tailored?.linkedinAbout || profile.claritySummary}

## Key Projects & Proof of Work
${bullets.map((b) => `- ${b}`).join("\n")}

## Technical & Core Skills
${profile.skills.map((s) => `- ${s.name} (${s.status})`).join("\n")}
`;
    navigator.clipboard.writeText(md);
    setCopiedResume(true);
    setTimeout(() => setCopiedResume(false), 1800);
  }

  async function startMockInterview() {
    setInterviewError(null);
    setInterviewLoading(true);
    try {
      const res = await fetch("/api/career/mock-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: interviewRole,
          stage: profile.educationStage,
          skills: profile.skills.map((s) => s.name),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start mock interview.");
      setTurns([
        {
          question: data.question,
          focusArea: data.focusArea,
          tip: data.tip,
        },
      ]);
      setInterviewStarted(true);
      setCurrentAnswer("");
    } catch (err) {
      setInterviewError(err instanceof Error ? err.message : "Could not launch interview.");
    } finally {
      setInterviewLoading(false);
    }
  }

  async function submitInterviewAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!currentAnswer.trim() || turns.length === 0) return;

    const latestTurn = turns[turns.length - 1];
    setInterviewError(null);
    setInterviewLoading(true);
    try {
      const res = await fetch("/api/career/mock-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: interviewRole,
          stage: profile.educationStage,
          skills: profile.skills.map((s) => s.name),
          previousQuestion: latestTurn.question,
          studentAnswer: currentAnswer.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to evaluate response.");

      setTurns((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          feedback: {
            strengths: data.strengths,
            improvements: data.improvements,
            strongSampleAnswer: data.strongSampleAnswer,
          },
        };
        updated.push({
          question: data.nextQuestion,
          focusArea: data.nextFocusArea,
        });
        return updated;
      });
      setCurrentAnswer("");
    } catch (err) {
      setInterviewError(err instanceof Error ? err.message : "Evaluation failed.");
    } finally {
      setInterviewLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 headline-balance">
            Professional Identity, Internships & Jobs
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Match your current skills against live roles, tailor your resume & LinkedIn for specific opportunities, and rehearse with an AI interviewer.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab("jobs")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === "jobs" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Role Matcher & Tracker
          </button>
          <button
            type="button"
            onClick={() => setSubTab("resume")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === "resume" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Resume & LinkedIn
          </button>
          <button
            type="button"
            onClick={() => setSubTab("interview")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === "interview" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Mock Interview
          </button>
        </div>
      </div>

      {/* Sub-Tab 1: Role Matcher & Application Tracker */}
      {subTab === "jobs" && (
        <div className="space-y-5">
          {jobs.map((job) => {
            const matchedCount = job.requiredSkills.filter((r) =>
              activeSkills.has(r.toLowerCase())
            ).length;
            const stageMatch = job.stageEligibility.includes(profile.educationStage);

            return (
              <div
                key={job.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <div className="space-y-2.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-800">{job.company}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.roleType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.location}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-slate-700">{job.compensation}</span>
                  </div>

                  <h2 className="text-lg font-semibold text-slate-900">{job.roleTitle}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    <span className="font-semibold text-slate-800">Hiring Insight:</span>{" "}
                    {job.industryInsight}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
                    <span className="font-mono tabular-nums">
                      Skill Match: {matchedCount} / {job.requiredSkills.length} ({job.requiredSkills.join(", ")})
                    </span>
                    <span className={stageMatch ? "text-[#16A34A] font-medium" : "text-slate-500"}>
                      {stageMatch ? "Stage Eligible Now" : `Targets ${job.stageEligibility[0]}`}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap lg:flex-col items-center lg:items-end gap-3 shrink-0">
                  <select
                    value={job.applicationStatus}
                    onChange={(e) =>
                      onUpdateJobStatus(job.id, e.target.value as JobRoleItem["applicationStatus"])
                    }
                    className="px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 cursor-pointer"
                  >
                    <option value="Exploring">Status: Exploring</option>
                    <option value="Preparing">Status: Preparing</option>
                    <option value="Applied">Status: Applied</option>
                    <option value="Interviewing">Status: Interviewing</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => handleTailorForRole(job)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Tailor Resume for Role
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-Tab 2: Resume & LinkedIn Optimization */}
      {subTab === "resume" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls & AI Optimization Output */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                AI Resume & LinkedIn Optimizer
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Reframes your actual projects and skills for a target internship or program without inventing fake credentials.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-8">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Select Target Opportunity
                </label>
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.roleTitle} — {j.company}
                    </option>
                  ))}
                  <option value="custom">Custom Role Title</option>
                </select>
              </div>
              <div className="sm:col-span-4">
                <button
                  type="button"
                  disabled={tailoring}
                  onClick={() => runResumeTailor()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {tailoring ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Tailoring...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Optimize Identity
                    </>
                  )}
                </button>
              </div>
            </div>

            {selectedJobId === "custom" && (
              <input
                type="text"
                value={customRoleTitle}
                onChange={(e) => setCustomRoleTitle(e.target.value)}
                placeholder="Enter custom target role or scholarship..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
            )}

            {tailorError && (
              <div className="p-3 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg">
                {tailorError}
              </div>
            )}

            {tailored ? (
              <div className="space-y-4 pt-2 border-t border-slate-200">
                <div>
                  <div className="text-xs font-semibold text-slate-700">Suggested LinkedIn Headline</div>
                  <p className="mt-1 text-sm font-medium text-slate-900 bg-slate-50 p-3 rounded-lg border border-slate-200">
                    {tailored.linkedinHeadline}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-700">LinkedIn About Summary</div>
                  <p className="mt-1 text-sm text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
                    {tailored.linkedinAbout}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-700">Tailored Resume Bullets</div>
                  <ul className="mt-1.5 space-y-2 text-sm text-slate-700 list-disc list-inside">
                    {tailored.tailoredBullets.map((b, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
                  <div className="font-semibold text-slate-900">
                    Readiness Verdict: {tailored.readinessVerdict}
                  </div>
                  <p className="text-slate-600 leading-relaxed">{tailored.honestFeedback}</p>
                  {tailored.missingKeywords.length > 0 && (
                    <div className="text-slate-700">
                      <span className="font-semibold">Keywords to Build Next:</span>{" "}
                      {tailored.missingKeywords.join(" · ")}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-6 bg-slate-50 border border-slate-200 rounded-lg text-center text-xs text-slate-500">
                Click "Optimize Identity" to generate tailored resume bullets, a LinkedIn headline, and ATS gap feedback from your live Career OS projects.
              </div>
            )}
          </section>

          {/* Live Portfolio & Resume Sheet Preview */}
          <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-slate-900">Live Resume Snapshot</h3>
              <button
                type="button"
                onClick={copyFullResumeMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {copiedResume ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Markdown
                  </>
                )}
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-700">
              <div>
                <div className="text-base font-bold text-slate-900">{profile.name}</div>
                <div className="text-slate-500 mt-0.5">
                  {profile.city} · {profile.educationStage} · {profile.streamOrMajor}
                </div>
              </div>

              <div>
                <div className="font-semibold text-slate-900 uppercase tracking-wide text-[11px] mb-1">
                  Target Direction
                </div>
                <p>{profile.chosenCareerTitle}</p>
              </div>

              <div>
                <div className="font-semibold text-slate-900 uppercase tracking-wide text-[11px] mb-1">
                  Projects & Proof of Work
                </div>
                <div className="space-y-2">
                  {profile.projects.map((p) => (
                    <div key={p.id}>
                      <div className="font-medium text-slate-900">{p.title}</div>
                      <p className="text-slate-600">{p.problemSolved}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-semibold text-slate-900 uppercase tracking-wide text-[11px] mb-1">
                  Skills
                </div>
                <p className="text-slate-600">
                  {profile.skills.map((s) => `${s.name} (${s.status})`).join(" · ")}
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Sub-Tab 3: Interactive Mock Interview */}
      {subTab === "interview" && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-900">
                Interactive Mock Interview Studio
              </h2>
              <p className="text-xs text-slate-500">
                Practice answering questions tailored to {profile.educationStage} and receive immediate, structured feedback.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={interviewRole}
                onChange={(e) => setInterviewRole(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg w-56"
                placeholder="Role or program name"
              />
              <button
                type="button"
                disabled={interviewLoading}
                onClick={startMockInterview}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
              >
                {interviewLoading && !interviewStarted ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <MessageSquare className="w-3.5 h-3.5" />
                )}
                {interviewStarted ? "Restart Interview" : "Start Mock Interview"}
              </button>
            </div>
          </div>

          {interviewError && (
            <div className="p-3 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg">
              {interviewError}
            </div>
          )}

          {!interviewStarted ? (
            <div className="p-8 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-2">
              <p className="text-sm font-medium text-slate-800">
                Ready to rehearse for "{interviewRole}"?
              </p>
              <p className="text-xs text-slate-500 max-w-lg mx-auto">
                Click "Start Mock Interview" to get a realistic question calibrated to your current skills and student stage, plus detailed answer coaching.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {turns.map((turn, idx) => (
                <div key={idx} className="space-y-3">
                  <div className="p-4 bg-[#F8FAFC] border border-slate-200 rounded-lg space-y-2">
                    <div className="text-xs font-medium text-[#2563EB]">
                      Question {idx + 1} · {turn.focusArea}
                    </div>
                    <p className="text-sm font-medium text-slate-900">{turn.question}</p>
                    {turn.tip && (
                      <p className="text-xs text-slate-500">
                        <span className="font-medium text-slate-700">Tip:</span> {turn.tip}
                      </p>
                    )}
                  </div>

                  {turn.feedback && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
                      <div>
                        <span className="font-semibold text-[#16A34A]">What Worked:</span>{" "}
                        <span className="text-slate-700">{turn.feedback.strengths}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-[#D97706]">How to Improve:</span>{" "}
                        <span className="text-slate-700">{turn.feedback.improvements}</span>
                      </div>
                      <div className="pt-1 border-t border-slate-200">
                        <span className="font-semibold text-slate-800">Strong Sample Answer:</span>{" "}
                        <span className="text-slate-700">{turn.feedback.strongSampleAnswer}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              <form onSubmit={submitInterviewAnswer} className="space-y-3">
                <textarea
                  rows={3}
                  value={currentAnswer}
                  onChange={(e) => setCurrentAnswer(e.target.value)}
                  placeholder="Type your interview answer clearly using specific examples or projects..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={interviewLoading || !currentAnswer.trim()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-lg cursor-pointer"
                  >
                    {interviewLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Evaluating Answer...
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        Submit Answer & Get Coaching
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
