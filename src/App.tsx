import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Briefcase,
  Compass,
  FolderGit2,
  LayoutDashboard,
  Map,
  Menu,
  RotateCcw,
  Trophy,
  X,
} from "lucide-react";
import {
  SHARED_JOB_ROLES,
  SHARED_OPPORTUNITIES,
  STUDENT_JOURNEYS,
} from "./data/journeys";
import {
  AgentActionProposal,
  AgentMessage,
  JobRoleItem,
  NavSection,
  OpportunityItem,
  ProjectItem,
  SkillItem,
  StudentProfile,
} from "./types/career";
import { OverviewAgentView } from "./components/OverviewAgentView";
import { DiscoverCareerView } from "./components/DiscoverCareerView";
import { RoadmapView } from "./components/RoadmapView";
import { LearnUpskillView } from "./components/LearnUpskillView";
import { ProjectsShowcaseView } from "./components/ProjectsShowcaseView";
import { OpportunitiesView } from "./components/OpportunitiesView";
import { IdentityJobsView } from "./components/IdentityJobsView";

const STORAGE_KEY = "pathfinder_career_os_state_v1";

interface PersistedOS {
  profiles: StudentProfile[];
  activeProfileId: string;
  opportunities: OpportunityItem[];
  jobs: JobRoleItem[];
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Overview & Agent", icon: LayoutDashboard },
  { id: "discover", label: "Discover Career", icon: Compass },
  { id: "roadmap", label: "Career Roadmap", icon: Map },
  { id: "learn", label: "Learn & Upskill", icon: BookOpen },
  { id: "projects", label: "Build & Showcase", icon: FolderGit2 },
  { id: "opportunities", label: "Opportunities", icon: Trophy },
  { id: "identity", label: "Identity & Jobs", icon: Briefcase },
];

function getInitialState(): PersistedOS {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as PersistedOS;
      if (parsed.profiles?.length > 0 && parsed.activeProfileId) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    profiles: STUDENT_JOURNEYS,
    activeProfileId: STUDENT_JOURNEYS[0].id,
    opportunities: SHARED_OPPORTUNITIES,
    jobs: SHARED_JOB_ROLES,
  };
}

export default function App() {
  const [osState, setOsState] = useState<PersistedOS>(getInitialState);
  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(osState));
    } catch {
      // ignore storage quota errors
    }
  }, [osState]);

  const activeProfile =
    osState.profiles.find((p) => p.id === osState.activeProfileId) ||
    osState.profiles[0];

  function updateActiveProfile(updater: (prev: StudentProfile) => StudentProfile) {
    setOsState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === activeProfile.id ? updater(p) : p
      ),
    }));
  }

  function handleSelectCareer(careerTitle: string) {
    updateActiveProfile((p) => ({
      ...p,
      chosenCareerTitle: careerTitle,
      careerMatches: p.careerMatches.map((cm) => ({
        ...cm,
        selected: cm.title === careerTitle,
      })),
    }));
  }

  function handleSynthesizeProfile(generated: StudentProfile) {
    setOsState((prev) => ({
      ...prev,
      profiles: [generated, ...prev.profiles.filter((p) => !p.id.startsWith("custom-"))],
      activeProfileId: generated.id,
    }));
    setActiveSection("overview");
  }

  function handleToggleMilestone(phaseId: string, milestoneId: string) {
    updateActiveProfile((p) => ({
      ...p,
      roadmapPhases: p.roadmapPhases.map((phase) =>
        phase.id !== phaseId
          ? phase
          : {
              ...phase,
              milestones: phase.milestones.map((m) =>
                m.id === milestoneId ? { ...m, completed: !m.completed } : m
              ),
            }
      ),
    }));
  }

  function handleAddMilestone(
    phaseId: string,
    title: string,
    category: string,
    detail: string,
    hours: number
  ) {
    updateActiveProfile((p) => ({
      ...p,
      roadmapPhases: p.roadmapPhases.map((phase) =>
        phase.id !== phaseId
          ? phase
          : {
              ...phase,
              milestones: [
                ...phase.milestones,
                {
                  id: `ms-${Date.now()}`,
                  title,
                  category,
                  detail,
                  estimatedHours: hours,
                  completed: false,
                },
              ],
            }
      ),
    }));
  }

  function handleLogSkillHours(skillId: string, deltaHours: number) {
    updateActiveProfile((p) => ({
      ...p,
      skills: p.skills.map((s) => {
        if (s.id !== skillId) return s;
        const newHours = s.hoursLogged + deltaHours;
        const newStatus: SkillItem["status"] =
          newHours >= s.targetHours ? "Mastered" : "In Progress";
        return { ...s, hoursLogged: newHours, status: newStatus };
      }),
    }));
  }

  function handleUpdateSkillStatus(skillId: string, status: SkillItem["status"]) {
    updateActiveProfile((p) => ({
      ...p,
      skills: p.skills.map((s) => (s.id === skillId ? { ...s, status } : s)),
    }));
  }

  function handleAddProject(project: ProjectItem) {
    updateActiveProfile((p) => ({
      ...p,
      projects: [project, ...p.projects],
    }));
  }

  function handleUpdateProjectStatus(projectId: string, status: ProjectItem["status"]) {
    updateActiveProfile((p) => ({
      ...p,
      projects: p.projects.map((pr) =>
        pr.id === projectId ? { ...pr, status } : pr
      ),
    }));
  }

  function handleUpdateGithubUrl(projectId: string, url: string) {
    updateActiveProfile((p) => ({
      ...p,
      projects: p.projects.map((pr) =>
        pr.id === projectId ? { ...pr, githubUrl: url } : pr
      ),
    }));
  }

  function handleToggleWeeklyTask(taskId: string) {
    updateActiveProfile((p) => ({
      ...p,
      weeklyPlan: p.weeklyPlan.map((t) =>
        t.id === taskId ? { ...t, done: !t.done } : t
      ),
    }));
  }

  function handleAddWeeklyTask(task: string, moduleName: string, durationMinutes: number) {
    updateActiveProfile((p) => ({
      ...p,
      weeklyPlan: [
        ...p.weeklyPlan,
        {
          id: `wk-${Date.now()}`,
          dayBlock: "This Week",
          task,
          module: moduleName,
          durationMinutes,
          done: false,
        },
      ],
    }));
  }

  function handleAppendAgentMessage(userMsg: AgentMessage, assistantMsg: AgentMessage) {
    updateActiveProfile((p) => ({
      ...p,
      agentHistory: [...p.agentHistory, userMsg, assistantMsg],
    }));
  }

  function handleApplyAgentAction(
    msgId: string,
    actionIndex: number,
    proposal: AgentActionProposal
  ) {
    updateActiveProfile((p) => {
      let next = { ...p };

      if (proposal.actionType === "add_milestone" && next.roadmapPhases.length > 0) {
        next = {
          ...next,
          roadmapPhases: next.roadmapPhases.map((phase, idx) =>
            idx !== 0
              ? phase
              : {
                  ...phase,
                  milestones: [
                    ...phase.milestones,
                    {
                      id: `ms-ag-${Date.now()}`,
                      title: proposal.title,
                      category: proposal.category || "Agent Plan",
                      detail: proposal.detail,
                      estimatedHours: 6,
                      completed: false,
                    },
                  ],
                }
          ),
        };
      } else if (proposal.actionType === "add_skill") {
        next = {
          ...next,
          skills: [
            ...next.skills,
            {
              id: `sk-ag-${Date.now()}`,
              name: proposal.title,
              category: proposal.category || "Recommended",
              priority: "Recommended",
              whyItMatters: proposal.detail,
              resourceTitle: `${proposal.title} Guided Practice`,
              resourceProvider: "Pathfinder Curated",
              targetHours: 12,
              hoursLogged: 0,
              status: "Not Started",
            },
          ],
        };
      } else if (proposal.actionType === "add_project") {
        next = {
          ...next,
          projects: [
            {
              id: `pr-ag-${Date.now()}`,
              title: proposal.title,
              difficulty: "Guided",
              problemSolved: proposal.detail,
              techStack: [proposal.category || "Core Stack"],
              deliverable: "Working GitHub repository & demo",
              estimatedDays: 7,
              status: "Idea",
            },
            ...next.projects,
          ],
        };
      } else {
        next = {
          ...next,
          weeklyPlan: [
            ...next.weeklyPlan,
            {
              id: `wk-ag-${Date.now()}`,
              dayBlock: "Next Action",
              task: proposal.title,
              module: proposal.category || "Career Agent",
              durationMinutes: 45,
              done: false,
            },
          ],
        };
      }

      next.agentHistory = next.agentHistory.map((m) =>
        m.id !== msgId
          ? m
          : {
              ...m,
              suggestedActions: m.suggestedActions?.map((a, idx) =>
                idx === actionIndex ? { ...a, applied: true } : a
              ),
            }
      );

      return next;
    });
  }

  function handleToggleOppSave(id: string) {
    setOsState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) =>
        o.id === id ? { ...o, saved: !o.saved } : o
      ),
    }));
  }

  function handleToggleOppReminder(id: string) {
    setOsState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) =>
        o.id === id ? { ...o, reminderSet: !o.reminderSet } : o
      ),
    }));
  }

  function handleUpdateOppStatus(
    id: string,
    status: OpportunityItem["applicationStatus"]
  ) {
    setOsState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) =>
        o.id === id ? { ...o, applicationStatus: status } : o
      ),
    }));
  }

  function handleUpdateJobStatus(
    id: string,
    status: JobRoleItem["applicationStatus"]
  ) {
    setOsState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) =>
        j.id === id ? { ...j, applicationStatus: status } : j
      ),
    }));
  }

  function handleResetDemo() {
    localStorage.removeItem(STORAGE_KEY);
    setOsState({
      profiles: STUDENT_JOURNEYS,
      activeProfileId: STUDENT_JOURNEYS[0].id,
      opportunities: SHARED_OPPORTUNITIES,
      jobs: SHARED_JOB_ROLES,
    });
    setActiveSection("overview");
  }

  const currentNavLabel =
    NAV_ITEMS.find((n) => n.id === activeSection)?.label || "Overview";

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] text-[#0F172A]">
      {/* Mobile Nav Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Sidebar Workspace Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[264px] shrink-0 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              Pathfinder
            </span>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Student Journey Switcher */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500">Active Student Journey</div>
            <div className="space-y-1.5">
              {osState.profiles.map((p) => {
                const isSelected = p.id === activeProfile.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setOsState((prev) => ({ ...prev, activeProfileId: p.id }));
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-slate-900 border-slate-900 text-white"
                        : "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    <img
                      src={p.avatarUrl}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover shrink-0 bg-slate-200"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{p.name}</div>
                      <div
                        className={`text-[11px] truncate ${
                          isSelected ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {p.educationStage}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Journey Modules */}
          <nav className="space-y-1" aria-label="Career OS modules">
            <div className="text-xs font-medium text-slate-500 mb-2">Career OS</div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "bg-[#2563EB]/10 text-[#2563EB]"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200">
          <button
            type="button"
            onClick={handleResetDemo}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Journeys
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Strict 3-Zone Top Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-5 lg:px-8 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-slate-900 whitespace-nowrap truncate">
              Pathfinder <span className="text-slate-400 mx-1.5">/</span> {currentNavLabel}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap truncate">
            <span className="font-medium text-slate-700">{activeProfile.name}</span>
            <span aria-hidden="true">·</span>
            <span>{activeProfile.chosenCareerTitle}</span>
          </div>

          <button
            type="button"
            onClick={() => setActiveSection("discover")}
            className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start From Confusion
          </button>
        </header>

        <main className="flex-1 px-5 lg:px-8 py-8 max-w-[1200px] w-full mx-auto">
          {activeSection === "overview" && (
            <OverviewAgentView
              profile={activeProfile}
              opportunities={osState.opportunities}
              onNavigate={setActiveSection}
              onToggleWeeklyTask={handleToggleWeeklyTask}
              onAddWeeklyTask={handleAddWeeklyTask}
              onAppendAgentMessage={handleAppendAgentMessage}
              onApplyAgentAction={handleApplyAgentAction}
            />
          )}

          {activeSection === "discover" && (
            <DiscoverCareerView
              profile={activeProfile}
              onSelectCareer={handleSelectCareer}
              onSynthesizeProfile={handleSynthesizeProfile}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === "roadmap" && (
            <RoadmapView
              profile={activeProfile}
              onToggleMilestone={handleToggleMilestone}
              onAddMilestone={handleAddMilestone}
            />
          )}

          {activeSection === "learn" && (
            <LearnUpskillView
              profile={activeProfile}
              onLogSkillHours={handleLogSkillHours}
              onUpdateSkillStatus={handleUpdateSkillStatus}
            />
          )}

          {activeSection === "projects" && (
            <ProjectsShowcaseView
              profile={activeProfile}
              onAddProject={handleAddProject}
              onUpdateProjectStatus={handleUpdateProjectStatus}
              onUpdateGithubUrl={handleUpdateGithubUrl}
            />
          )}

          {activeSection === "opportunities" && (
            <OpportunitiesView
              profile={activeProfile}
              opportunities={osState.opportunities}
              onToggleSave={handleToggleOppSave}
              onToggleReminder={handleToggleOppReminder}
              onUpdateStatus={handleUpdateOppStatus}
            />
          )}

          {activeSection === "identity" && (
            <IdentityJobsView
              profile={activeProfile}
              jobs={osState.jobs}
              onUpdateJobStatus={handleUpdateJobStatus}
            />
          )}
        </main>
      </div>
    </div>
  );
}
