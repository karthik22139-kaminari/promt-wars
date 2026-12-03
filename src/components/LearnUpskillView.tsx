import React, { useState } from "react";
import { BookOpen, CheckCircle2, Clock, Loader2, Play, Sparkles } from "lucide-react";
import { SkillItem, StudentProfile } from "../types/career";

interface LearnUpskillViewProps {
  profile: StudentProfile;
  onLogSkillHours: (skillId: string, deltaHours: number) => void;
  onUpdateSkillStatus: (skillId: string, status: SkillItem["status"]) => void;
}

interface ActiveChallenge {
  skillId: string;
  skillName: string;
  scenarioTitle: string;
  question: string;
  hint: string;
  studentAnswer: string;
  evaluation?: {
    passed: boolean;
    feedback: string;
    idealKeyPoints: string;
    nextPracticeStep: string;
  };
}

export const LearnUpskillView: React.FC<LearnUpskillViewProps> = ({
  profile,
  onLogSkillHours,
  onUpdateSkillStatus,
}) => {
  const [filter, setFilter] = useState<"All" | "Not Started" | "In Progress" | "Mastered">("All");
  const [challenge, setChallenge] = useState<ActiveChallenge | null>(null);
  const [loadingChallengeFor, setLoadingChallengeFor] = useState<string | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredSkills = profile.skills.filter((s) =>
    filter === "All" ? true : s.status === filter
  );

  async function startChallenge(skill: SkillItem) {
    setError(null);
    setLoadingChallengeFor(skill.id);
    try {
      const res = await fetch("/api/career/skill-challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "generate",
          skillName: skill.name,
          stage: profile.educationStage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate skill check.");

      setChallenge({
        skillId: skill.id,
        skillName: skill.name,
        scenarioTitle: data.scenarioTitle,
        question: data.question,
        hint: data.hint,
        studentAnswer: "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load skill challenge.");
    } finally {
      setLoadingChallengeFor(null);
    }
  }

  async function submitChallengeAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!challenge || !challenge.studentAnswer.trim()) return;
    setError(null);
    setEvaluating(true);
    try {
      const res = await fetch("/api/career/skill-challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "evaluate",
          skillName: challenge.skillName,
          stage: profile.educationStage,
          question: challenge.question,
          studentAnswer: challenge.studentAnswer,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Evaluation failed.");

      setChallenge((prev) => (prev ? { ...prev, evaluation: data } : null));
      if (data.passed) {
        onLogSkillHours(challenge.skillId, 2);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not evaluate answer.");
    } finally {
      setEvaluating(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 headline-balance">
            Learn & Close Skill Gaps
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Curated courses, hours tracking, and instant AI practical assessments calibrated to {profile.chosenCareerTitle}.
          </p>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(["All", "Not Started", "In Progress", "Mastered"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg">
          {error}
        </div>
      )}

      {/* Interactive AI Skill Practice Panel */}
      {challenge && (
        <section className="bg-white border border-[#2563EB] rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <div className="text-xs font-medium text-[#2563EB]">
                Practical Skill Check · {challenge.skillName}
              </div>
              <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                {challenge.scenarioTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setChallenge(null)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Close Challenge
            </button>
          </div>

          <p className="text-sm text-slate-800 leading-relaxed">{challenge.question}</p>
          <p className="text-xs text-slate-500">
            <span className="font-medium text-slate-700">Hint:</span> {challenge.hint}
          </p>

          <form onSubmit={submitChallengeAnswer} className="space-y-3">
            <textarea
              rows={4}
              value={challenge.studentAnswer}
              onChange={(e) =>
                setChallenge((prev) => (prev ? { ...prev, studentAnswer: e.target.value } : null))
              }
              placeholder="Write your approach, steps, or code snippet here..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <div className="flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={evaluating || !challenge.studentAnswer.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {evaluating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Evaluating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Submit for AI Feedback
                  </>
                )}
              </button>
            </div>
          </form>

          {challenge.evaluation && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                {challenge.evaluation.passed ? (
                  <span className="text-[#16A34A]">Passed Check (+2 hrs practice logged)</span>
                ) : (
                  <span className="text-[#D97706]">Keep Refining — Good Attempt</span>
                )}
              </div>
              <p className="text-sm text-slate-800">{challenge.evaluation.feedback}</p>
              <p className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Key Concepts:</span>{" "}
                {challenge.evaluation.idealKeyPoints}
              </p>
              <p className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Next Step:</span>{" "}
                {challenge.evaluation.nextPracticeStep}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Skill List Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredSkills.map((skill) => {
          const pct = Math.min(100, Math.round((skill.hoursLogged / Math.max(1, skill.targetHours)) * 100));
          return (
            <div
              key={skill.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div>
                    <span className="font-medium text-slate-700">{skill.category}</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>{skill.priority} Priority</span>
                  </div>
                  <select
                    value={skill.status}
                    onChange={(e) =>
                      onUpdateSkillStatus(skill.id, e.target.value as SkillItem["status"])
                    }
                    className="px-2 py-1 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md text-slate-700 cursor-pointer"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Mastered">Mastered</option>
                  </select>
                </div>

                <h3 className="text-lg font-semibold text-slate-900">{skill.name}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{skill.whyItMatters}</p>

                <div className="pt-2 text-xs text-slate-600 flex items-start gap-2">
                  <BookOpen className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-medium text-slate-800">{skill.resourceTitle}</span>
                    <span className="mx-1.5 text-slate-400">·</span>
                    <span className="text-slate-500">{skill.resourceProvider}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Practice Logged
                  </span>
                  <span className="font-mono tabular-nums font-medium text-slate-800">
                    {skill.hoursLogged} / {skill.targetHours} hrs ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      skill.status === "Mastered" ? "bg-[#16A34A]" : "bg-[#2563EB]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onLogSkillHours(skill.id, 2)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    +2h Log Study
                  </button>
                  <button
                    type="button"
                    disabled={loadingChallengeFor === skill.id}
                    onClick={() => startChallenge(skill)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {loadingChallengeFor === skill.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    Practice Check
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
