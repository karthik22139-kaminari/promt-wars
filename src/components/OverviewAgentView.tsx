import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  Compass,
  Plus,
  Send,
  Sparkles,
  CheckCircle2,
  Circle,
} from "lucide-react";
import {
  AgentActionProposal,
  AgentMessage,
  NavSection,
  OpportunityItem,
  StudentProfile,
} from "../types/career";

interface OverviewAgentViewProps {
  profile: StudentProfile;
  opportunities: OpportunityItem[];
  onNavigate: (section: NavSection) => void;
  onToggleWeeklyTask: (taskId: string) => void;
  onAddWeeklyTask: (task: string, moduleName: string, minutes: number) => void;
  onAppendAgentMessage: (userMsg: AgentMessage, assistantMsg: AgentMessage) => void;
  onApplyAgentAction: (msgId: string, actionIndex: number, proposal: AgentActionProposal) => void;
}

const QUICK_AGENT_PROMPTS = [
  "What is the single most important thing I should do this week?",
  "Am I ready for the upcoming hackathon or internship deadlines?",
  "How do I explain my current projects if I have no formal job experience?",
];

export const OverviewAgentView: React.FC<OverviewAgentViewProps> = ({
  profile,
  opportunities,
  onNavigate,
  onToggleWeeklyTask,
  onAddWeeklyTask,
  onAppendAgentMessage,
  onApplyAgentAction,
}) => {
  const [agentInput, setAgentInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const [newTaskText, setNewTaskText] = useState("");
  const [newTaskModule, setNewTaskModule] = useState("Learn & Upskill");
  const [showAddTask, setShowAddTask] = useState(false);

  const totalMilestones = profile.roadmapPhases.reduce(
    (acc, p) => acc + p.milestones.length,
    0
  );
  const completedMilestones = profile.roadmapPhases.reduce(
    (acc, p) => acc + p.milestones.filter((m) => m.completed).length,
    0
  );
  const masteredSkills = profile.skills.filter((s) => s.status === "Mastered").length;
  const activeProjects = profile.projects.length;
  const savedOpportunities = opportunities.filter((o) => o.saved).length;

  const completedWeekly = profile.weeklyPlan.filter((t) => t.done).length;

  async function sendAgentQuery(textToSend?: string) {
    const text = (textToSend ?? agentInput).trim();
    if (!text || isSending) return;

    setAgentError(null);
    setIsSending(true);
    if (!textToSend) setAgentInput("");

    const userMsg: AgentMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
      timestamp: "Just now",
    };

    try {
      const studentContext = {
        name: profile.name,
        educationStage: profile.educationStage,
        streamOrMajor: profile.streamOrMajor,
        chosenCareerTitle: profile.chosenCareerTitle,
        recommendedStreamOrTrack: profile.recommendedStreamOrTrack,
        completedMilestones: profile.roadmapPhases.flatMap((p) =>
          p.milestones.filter((m) => m.completed).map((m) => m.title)
        ),
        pendingMilestones: profile.roadmapPhases.flatMap((p) =>
          p.milestones.filter((m) => !m.completed).map((m) => m.title)
        ),
        skills: profile.skills.map((s) => ({
          name: s.name,
          status: s.status,
          hoursLogged: s.hoursLogged,
          targetHours: s.targetHours,
        })),
        projects: profile.projects.map((p) => ({
          title: p.title,
          status: p.status,
        })),
        savedOpportunities: opportunities
          .filter((o) => o.saved)
          .map((o) => ({ title: o.title, deadline: o.deadline, status: o.applicationStatus })),
      };

      const res = await fetch("/api/career/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          studentContext,
          history: profile.agentHistory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to reach Career Agent.");
      }

      const assistantMsg: AgentMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.reply,
        proactiveNudge: data.proactiveNudge,
        suggestedActions: Array.isArray(data.suggestedActions) ? data.suggestedActions : [],
        timestamp: "Just now",
      };
      onAppendAgentMessage(userMsg, assistantMsg);
    } catch (err) {
      setAgentError(err instanceof Error ? err.message : "Failed to connect to Career Agent.");
    } finally {
      setIsSending(false);
    }
  }

  function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    onAddWeeklyTask(newTaskText.trim(), newTaskModule, 45);
    setNewTaskText("");
    setShowAddTask(false);
  }

  return (
    <div className="space-y-8">
      {/* Clarity North Star Hero Banner */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-700">{profile.educationStage}</span>
                <span aria-hidden="true">·</span>
                <span>{profile.streamOrMajor}</span>
                <span aria-hidden="true">·</span>
                <span>{profile.city}</span>
              </div>
              <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 headline-balance">
                North Star: {profile.chosenCareerTitle}
              </h1>
              <p className="text-sm lg:text-[15px] leading-relaxed text-slate-600 max-w-2xl">
                {profile.claritySummary}
              </p>
              <div className="pt-1 text-xs text-slate-500">
                <span className="font-medium text-slate-700">Recommended Track:</span>{" "}
                {profile.recommendedStreamOrTrack}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate("discover")}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                Run Career Discovery
              </button>
              <button
                type="button"
                onClick={() => onNavigate("roadmap")}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                View Full Roadmap
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-50 border-t lg:border-t-0 lg:border-l border-slate-200 relative min-h-[220px]">
            {!imgFailed ? (
              <img
                src="/src/assets/images/hero_career_compass_1796292280936.jpg"
                alt="Architectural career blueprint showing ascending staircase and drafting compass"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-100">
                <Compass className="w-10 h-10 text-[#2563EB] mb-2" />
                <p className="text-sm font-semibold text-slate-800">{profile.chosenCareerTitle}</p>
                <p className="text-xs text-slate-500 mt-1">Structured Career Blueprint</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4-Column Grounded Progress Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <button
          type="button"
          onClick={() => onNavigate("roadmap")}
          className="p-5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500">Roadmap Milestones</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {completedMilestones} / {totalMilestones}
          </div>
          <div className="mt-1 text-xs text-slate-600">Completed across {profile.roadmapPhases.length} phases</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("learn")}
          className="p-5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500">Core Skills</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {masteredSkills} / {profile.skills.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">Mastered in active track</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("projects")}
          className="p-5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500">Portfolio Projects</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {activeProjects}
          </div>
          <div className="mt-1 text-xs text-slate-600">Scoped & building for GitHub</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("opportunities")}
          className="p-5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500">Saved Opportunities</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {savedOpportunities}
          </div>
          <div className="mt-1 text-xs text-slate-600">Hackathons, grants & internships</div>
        </button>
      </section>

      {/* Main Two-Column Workspace: Weekly Action Plan + Personal AI Career Agent */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Weekly Action Plan */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Weekly Career Action Plan</h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {completedWeekly} of {profile.weeklyPlan.length} tasks completed this week
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddTask((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Task
            </button>
          </div>

          {showAddTask && (
            <form onSubmit={handleCreateTask} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="e.g., Practice 3 Python recursion problems"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
              <div className="flex items-center justify-between gap-2">
                <select
                  value={newTaskModule}
                  onChange={(e) => setNewTaskModule(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-700"
                >
                  <option>Learn & Upskill</option>
                  <option>Build & Showcase</option>
                  <option>Opportunities</option>
                  <option>Identity & Jobs</option>
                </select>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddTask(false)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-md cursor-pointer"
                  >
                    Save Task
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-200">
            {profile.weeklyPlan.map((item) => (
              <div key={item.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => onToggleWeeklyTask(item.id)}
                  aria-label={`Toggle task ${item.task}`}
                  className="mt-0.5 text-slate-400 hover:text-[#2563EB] transition-colors cursor-pointer shrink-0"
                >
                  {item.done ? (
                    <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium leading-snug ${
                      item.done ? "line-through text-slate-400" : "text-slate-900"
                    }`}
                  >
                    {item.task}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{item.dayBlock}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.module}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.durationMinutes} min</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Personal AI Career Agent */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Personal AI Career Agent</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Reads your live skills, roadmap progress, and deadlines before answering. You approve every OS change.
              </p>
            </div>
            <span className="text-xs font-medium text-[#2563EB] whitespace-nowrap">
              Synced to {profile.name.split(" ")[0]}'s OS
            </span>
          </div>

          <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
            {profile.agentHistory.map((msg) => (
              <div
                key={msg.id}
                className={`p-4 rounded-lg ${
                  msg.role === "user"
                    ? "bg-slate-100 text-slate-900 ml-8"
                    : "bg-[#F8FAFC] border border-slate-200 text-slate-800 mr-4"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                  <span className="font-semibold text-slate-700">
                    {msg.role === "user" ? profile.name : "Pathfinder Agent"}
                  </span>
                  <span>{msg.timestamp}</span>
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-line">{msg.text}</p>

                {msg.proactiveNudge && (
                  <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-700">
                    <span className="font-semibold text-[#2563EB]">Next High-Leverage Move:</span>{" "}
                    {msg.proactiveNudge}
                  </div>
                )}

                {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
                    <div className="text-xs font-medium text-slate-600">
                      Proposed OS Updates (Your Approval Required):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {msg.suggestedActions.map((act, idx) => (
                        <button
                          key={`${msg.id}-act-${idx}`}
                          type="button"
                          disabled={act.applied}
                          onClick={() => onApplyAgentAction(msg.id, idx, act)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            act.applied
                              ? "bg-emerald-50 border-emerald-200 text-[#16A34A] cursor-default"
                              : "bg-white border-slate-300 text-slate-800 hover:border-[#2563EB] hover:text-[#2563EB]"
                          }`}
                        >
                          {act.applied ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          {act.applied ? `Added: ${act.title}` : `${act.label}: ${act.title}`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {isSending && (
              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 text-sm text-slate-500">
                Reviewing your roadmap, skills, and deadlines...
              </div>
            )}
          </div>

          {agentError && (
            <div className="p-3 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg">
              {agentError}
            </div>
          )}

          {/* Quick Suggestion Prompts */}
          <div className="flex flex-wrap gap-2">
            {QUICK_AGENT_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => sendAgentQuery(q)}
                className="text-left px-3 py-1.5 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendAgentQuery();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={agentInput}
              onChange={(e) => setAgentInput(e.target.value)}
              placeholder="Ask about streams, projects, skill gaps, or internship readiness..."
              className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <button
              type="submit"
              disabled={isSending || !agentInput.trim()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Ask Agent
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
