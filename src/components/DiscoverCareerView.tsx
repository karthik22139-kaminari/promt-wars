import React, { useState } from "react";
import { ArrowRight, Check, Compass, Loader2, Sparkles } from "lucide-react";
import {
  CareerMatch,
  EducationStage,
  NavSection,
  StudentProfile,
} from "../types/career";

interface DiscoverCareerViewProps {
  profile: StudentProfile;
  onSelectCareer: (careerTitle: string) => void;
  onSynthesizeProfile: (generated: StudentProfile) => void;
  onNavigate: (section: NavSection) => void;
}

const STAGES: EducationStage[] = [
  "Class 10 (Secondary)",
  "Class 11–12 (Intermediate)",
  "College Undergraduate",
  "Final Year / Fresh Graduate",
];

const INTEREST_OPTIONS = [
  "Coding & AI",
  "Visual Design & UI",
  "Math & Logic Puzzles",
  "Biology & Healthcare",
  "Business & Finance",
  "Writing & Storytelling",
  "Hardware & Robotics",
  "Teaching & Community",
];

export const DiscoverCareerView: React.FC<DiscoverCareerViewProps> = ({
  profile,
  onSelectCareer,
  onSynthesizeProfile,
  onNavigate,
}) => {
  const [name, setName] = useState(profile.name);
  const [educationStage, setEducationStage] = useState<string>(profile.educationStage);
  const [streamOrMajor, setStreamOrMajor] = useState(profile.streamOrMajor);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(profile.interests);
  const [strengths, setStrengths] = useState(profile.strengths.join(", "));
  const [workStyle, setWorkStyle] = useState(profile.workStyle);
  const [confusionPrompt, setConfusionPrompt] = useState(profile.confusionStory);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleInterest(item: string) {
    setSelectedInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  }

  function loadClass10ConfusionPreset() {
    setName("Rohan Verma");
    setEducationStage("Class 10 (Secondary)");
    setStreamOrMajor("Just completed Class 10 boards — choosing stream");
    setSelectedInterests(["Coding & AI", "Math & Logic Puzzles", "Business & Finance"]);
    setStrengths("Curious problem solver, good at explaining concepts, enjoys building gadgets");
    setWorkStyle("Hands-on experimenting and solving real-world local problems");
    setConfusionPrompt(
      "I don't know what career to choose. I don't know what to study, which skills to learn, which projects to build, which hackathons to join, where to find internships or how to get my first job."
    );
  }

  async function handleDiscoverSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsGenerating(true);

    try {
      const res = await fetch("/api/career/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          educationStage,
          streamOrMajor,
          interests: selectedInterests,
          strengths: strengths.split(",").map((s) => s.trim()).filter(Boolean),
          workStyle,
          confusionPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate career discovery plan.");
      }

      const topCareer = data.careerMatches?.[0]?.title || "AI Product Engineer";

      const newProfile: StudentProfile = {
        ...profile,
        id: `custom-${Date.now()}`,
        name: name.trim() || "Student Explorer",
        educationStage,
        streamOrMajor: streamOrMajor.trim() || "Guided Track",
        interests: selectedInterests.length > 0 ? selectedInterests : ["Technology", "Problem Solving"],
        strengths: strengths.split(",").map((s) => s.trim()).filter(Boolean),
        workStyle,
        confusionStory: confusionPrompt,
        claritySummary: data.claritySummary,
        recommendedStreamOrTrack: data.recommendedStreamOrTrack,
        chosenCareerTitle: topCareer,
        careerMatches: (data.careerMatches || []).map((c: Omit<CareerMatch, "id">, idx: number) => ({
          ...c,
          id: `cm-${Date.now()}-${idx}`,
          selected: idx === 0,
        })),
        roadmapPhases: (data.roadmapPhases || []).map(
          (
            p: {
              phaseTitle: string;
              timeframe: string;
              objective: string;
              milestones: Array<{ title: string; category: string; detail: string; estimatedHours: number }>;
            },
            pIdx: number
          ) => ({
            id: `rp-${Date.now()}-${pIdx}`,
            phaseTitle: p.phaseTitle,
            timeframe: p.timeframe,
            objective: p.objective,
            milestones: (p.milestones || []).map((m, mIdx) => ({
              id: `ms-${Date.now()}-${pIdx}-${mIdx}`,
              title: m.title,
              category: m.category,
              detail: m.detail,
              estimatedHours: m.estimatedHours || 6,
              completed: false,
            })),
          })
        ),
        alternativePathways: data.alternativePathways || [],
        skills: (data.skillsToLearn || []).map(
          (
            s: {
              name: string;
              category: string;
              priority: string;
              whyItMatters: string;
              resourceTitle: string;
              resourceProvider: string;
              targetHours: number;
            },
            idx: number
          ) => ({
            id: `sk-${Date.now()}-${idx}`,
            name: s.name,
            category: s.category,
            priority: s.priority,
            whyItMatters: s.whyItMatters,
            resourceTitle: s.resourceTitle,
            resourceProvider: s.resourceProvider,
            targetHours: s.targetHours || 15,
            hoursLogged: 0,
            status: "Not Started" as const,
          })
        ),
        projects: (data.starterProjects || []).map(
          (
            pr: {
              title: string;
              difficulty: string;
              problemSolved: string;
              techStack: string[];
              deliverable: string;
              estimatedDays: number;
            },
            idx: number
          ) => ({
            id: `pr-${Date.now()}-${idx}`,
            title: pr.title,
            difficulty: pr.difficulty,
            problemSolved: pr.problemSolved,
            techStack: pr.techStack || [],
            deliverable: pr.deliverable,
            estimatedDays: pr.estimatedDays || 7,
            status: "Idea" as const,
          })
        ),
        weeklyPlan: (data.weeklyActionPlan || []).map(
          (
            w: { dayBlock: string; task: string; module: string; durationMinutes: number },
            idx: number
          ) => ({
            id: `wk-${Date.now()}-${idx}`,
            dayBlock: w.dayBlock,
            task: w.task,
            module: w.module,
            durationMinutes: w.durationMinutes || 45,
            done: false,
          })
        ),
        agentHistory: [
          {
            id: `ag-init-${Date.now()}`,
            role: "assistant",
            text: `I have built your complete Career OS around "${topCareer}". ${data.claritySummary}`,
            proactiveNudge: `Start with ${data.roadmapPhases?.[0]?.milestones?.[0]?.title || "your first roadmap milestone"}.`,
            suggestedActions: [],
            timestamp: "Just now",
          },
        ],
      };

      onSynthesizeProfile(newProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate Career OS.");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 headline-balance">
            Discover Your Career & Stream
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Tell Pathfinder where you are right now—even if everything feels unclear. Gemini synthesizes your stream choice, emerging career fits, roadmap, skills, and starter projects in one step.
          </p>
        </div>
        <button
          type="button"
          onClick={loadClass10ConfusionPreset}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
          Load Class 10 "I Don't Know Where to Start" Demo
        </button>
      </div>

      {/* Interactive Assessment Form */}
      <form
        onSubmit={handleDiscoverSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Student Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              placeholder="Your name"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Current Education Stage
            </label>
            <select
              value={educationStage}
              onChange={(e) => setEducationStage(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              {STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Current Stream / Major (if any)
            </label>
            <input
              type="text"
              value={streamOrMajor}
              onChange={(e) => setStreamOrMajor(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              placeholder="e.g., Undecided after Class 10, B.Com, B.Tech"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-2">
            What naturally draws your curiosity? (Select all that fit)
          </label>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((item) => {
              const active = selectedInterests.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleInterest(item)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#2563EB] border-[#2563EB] text-white"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Your Natural Strengths
            </label>
            <input
              type="text"
              value={strengths}
              onChange={(e) => setStrengths(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              placeholder="e.g., Explaining concepts, visual thinking, debugging"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Preferred Way of Working
            </label>
            <input
              type="text"
              value={workStyle}
              onChange={(e) => setWorkStyle(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              placeholder="e.g., Building prototypes, researching data, collaborating"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            In your own words, what feels confusing or unclear right now?
          </label>
          <textarea
            rows={3}
            value={confusionPrompt}
            onChange={(e) => setConfusionPrompt(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            placeholder="Describe your dilemma—stream choice, college branch, skills, projects, or internships..."
          />
        </div>

        {error && (
          <div className="p-3 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200">
          <p className="text-xs text-slate-500">
            Generating updates your Career Matches, Roadmap, Skill Plan, Projects, and Weekly Plan simultaneously.
          </p>
          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Synthesizing Personal OS...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Personal Career OS
              </>
            )}
          </button>
        </div>
      </form>

      {/* Personalized Career Recommendations */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Recommended Career Paths for {profile.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stream & Track: {profile.recommendedStreamOrTrack}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("roadmap")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
          >
            Proceed to Step-by-Step Roadmap
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {profile.careerMatches.map((career) => {
            const isActive = profile.chosenCareerTitle === career.title;
            return (
              <div
                key={career.id}
                className={`bg-white rounded-xl p-6 flex flex-col justify-between gap-5 border transition-colors ${
                  isActive ? "border-[#2563EB]" : "border-slate-200"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums font-medium text-slate-700">
                      {career.fitPercent}% Aptitude Fit
                    </span>
                    {isActive && (
                      <span className="font-medium text-[#2563EB]">Active North Star</span>
                    )}
                  </div>

                  <h3 className="text-lg font-semibold text-slate-900">{career.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{career.matchReason}</p>

                  <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                    <div>
                      <span className="font-semibold text-slate-800">Education Track:</span>{" "}
                      {career.streamRequirement}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800">Day-to-Day Work:</span>{" "}
                      {career.dayInLife}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800">Emerging Opportunity:</span>{" "}
                      {career.emergingAngle}
                    </div>
                    <div className="font-mono tabular-nums text-slate-700 pt-1">
                      {career.outlook}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectCareer(career.title)}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#2563EB] text-white"
                      : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                  }`}
                >
                  {isActive ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Selected as North Star
                    </>
                  ) : (
                    "Choose This Career Path"
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
