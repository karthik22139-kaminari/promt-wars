import React, { useState } from "react";
import { CheckCircle2, Circle, GitBranch, Plus } from "lucide-react";
import { StudentProfile } from "../types/career";

interface RoadmapViewProps {
  profile: StudentProfile;
  onToggleMilestone: (phaseId: string, milestoneId: string) => void;
  onAddMilestone: (phaseId: string, title: string, category: string, detail: string, hours: number) => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  profile,
  onToggleMilestone,
  onAddMilestone,
}) => {
  const [addingPhaseId, setAddingPhaseId] = useState<string | null>(null);
  const [mTitle, setMTitle] = useState("");
  const [mCategory, setMCategory] = useState("Skill");
  const [mDetail, setMDetail] = useState("");
  const [mHours, setMHours] = useState(6);

  function handleSaveMilestone(e: React.FormEvent, phaseId: string) {
    e.preventDefault();
    if (!mTitle.trim()) return;
    onAddMilestone(phaseId, mTitle.trim(), mCategory, mDetail.trim() || "Custom milestone", mHours);
    setMTitle("");
    setMDetail("");
    setAddingPhaseId(null);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">
            Target Path: <span className="font-medium text-slate-800">{profile.chosenCareerTitle}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{profile.educationStage}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1 headline-balance">
            Step-by-Step Career Roadmap
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Short-term and long-term milestones calibrated to your current academic stage. Check off milestones as you complete them to keep your Career Agent synced.
          </p>
        </div>
      </div>

      {/* Phase Timeline */}
      <div className="space-y-6">
        {profile.roadmapPhases.map((phase, index) => {
          const completedCount = phase.milestones.filter((m) => m.completed).length;
          const totalHours = phase.milestones.reduce((acc, m) => acc + m.estimatedHours, 0);

          return (
            <section key={phase.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#2563EB]">0{index + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span>{phase.timeframe}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{totalHours} hrs estimated</span>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">{phase.phaseTitle}</h2>
                  <p className="text-sm text-slate-600">{phase.objective}</p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono tabular-nums text-slate-600">
                    {completedCount} / {phase.milestones.length} Done
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAddingPhaseId(addingPhaseId === phase.id ? null : phase.id)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Milestone
                  </button>
                </div>
              </div>

              {addingPhaseId === phase.id && (
                <form
                  onSubmit={(e) => handleSaveMilestone(e, phase.id)}
                  className="p-4 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                >
                  <div className="md:col-span-5">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Milestone Title</label>
                    <input
                      type="text"
                      value={mTitle}
                      onChange={(e) => setMTitle(e.target.value)}
                      placeholder="e.g., Build portfolio website"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                    <select
                      value={mCategory}
                      onChange={(e) => setMCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                    >
                      <option>Academics</option>
                      <option>Skill</option>
                      <option>Project</option>
                      <option>Portfolio</option>
                      <option>Opportunity</option>
                      <option>Career</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Est. Hours</label>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={mHours}
                      onChange={(e) => setMHours(Number(e.target.value) || 4)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-2 flex gap-2">
                    <button
                      type="submit"
                      className="w-full px-3 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-md cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                  <div className="md:col-span-12">
                    <input
                      type="text"
                      value={mDetail}
                      onChange={(e) => setMDetail(e.target.value)}
                      placeholder="Optional concrete deliverable or notes..."
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </form>
              )}

              <div className="divide-y divide-slate-200">
                {phase.milestones.map((ms) => (
                  <div key={ms.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => onToggleMilestone(phase.id, ms.id)}
                      aria-label={`Toggle milestone ${ms.title}`}
                      className="mt-0.5 text-slate-400 hover:text-[#2563EB] transition-colors cursor-pointer shrink-0"
                    >
                      {ms.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3
                          className={`text-sm font-semibold ${
                            ms.completed ? "line-through text-slate-400" : "text-slate-900"
                          }`}
                        >
                          {ms.title}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-slate-500 shrink-0">
                          <span>{ms.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{ms.estimatedHours} hrs</span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ms.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Alternative Pathways & Pivot Bridges */}
      {profile.alternativePathways.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-[#2563EB]" />
            <h2 className="text-lg font-semibold text-slate-900">
              Alternative Pathways & Safe Pivots
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Your interests can evolve. These adjacent tracks preserve the momentum you have already built.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {profile.alternativePathways.map((alt) => (
              <div key={alt.title} className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">{alt.title}</h3>
                <p className="text-xs text-slate-600">
                  <span className="font-medium text-slate-800">When to consider:</span> {alt.whenToSwitch}
                </p>
                <p className="text-xs text-slate-600">
                  <span className="font-medium text-slate-800">Bridge steps:</span> {alt.bridgeSteps}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
