import React, { useState } from "react";
import { Check, Copy, FolderGit2, Loader2, Sparkles } from "lucide-react";
import { ProjectItem, StudentProfile } from "../types/career";

interface ProjectsShowcaseViewProps {
  profile: StudentProfile;
  onAddProject: (project: ProjectItem) => void;
  onUpdateProjectStatus: (projectId: string, status: ProjectItem["status"]) => void;
  onUpdateGithubUrl: (projectId: string, url: string) => void;
}

export const ProjectsShowcaseView: React.FC<ProjectsShowcaseViewProps> = ({
  profile,
  onAddProject,
  onUpdateProjectStatus,
  onUpdateGithubUrl,
}) => {
  const [themeInput, setThemeInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedReadmeId, setExpandedReadmeId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function handleGenerateProject(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsGenerating(true);

    try {
      const res = await fetch("/api/career/project-blueprint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetCareer: profile.chosenCareerTitle,
          currentStage: profile.educationStage,
          skills: profile.skills.map((s) => `${s.name} (${s.status})`),
          theme: themeInput.trim() || "Student learning, civic utility, or sustainability",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate project blueprint.");

      const created: ProjectItem = {
        id: `pr-${Date.now()}`,
        title: data.title,
        difficulty: data.difficulty,
        problemSolved: data.problemSolved,
        techStack: Array.isArray(data.techStack) ? data.techStack : [],
        deliverable: data.deliverable,
        estimatedDays: data.estimatedDays || 10,
        status: "Idea",
        architectureSteps: data.architectureSteps,
        openSourceAngle: data.openSourceAngle,
        readmeMarkdown: data.readmeMarkdown,
      };
      onAddProject(created);
      setThemeInput("");
      setExpandedReadmeId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create project blueprint.");
    } finally {
      setIsGenerating(false);
    }
  }

  function handleCopyReadme(id: string, markdown: string) {
    navigator.clipboard.writeText(markdown);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 headline-balance">
          Build & Showcase Portfolio
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Turn coursework into tangible proof. Generate tailored project blueprints with architecture milestones, open-source angles, and ready-to-push GitHub READMEs.
        </p>
      </div>

      {/* AI Project Architect */}
      <form
        onSubmit={handleGenerateProject}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900">AI Project Architect</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Enter a problem area or interest. Pathfinder designs a scoped project matching your skills in {profile.educationStage}.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={themeInput}
            onChange={(e) => setThemeInput(e.target.value)}
            placeholder="e.g., Helping Class 10 students revise science, local clinic queue tracker, open-source CLI..."
            className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Designing Blueprint...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Project Blueprint
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="p-3 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}
      </form>

      {/* Project Cards */}
      <div className="space-y-5">
        {profile.projects.map((project) => (
          <article
            key={project.id}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="space-y-1.5 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{project.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{project.estimatedDays} days scope</span>
                  <span aria-hidden="true">·</span>
                  <span>{project.techStack.join(" / ")}</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{project.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{project.problemSolved}</p>
              </div>

              <select
                value={project.status}
                onChange={(e) =>
                  onUpdateProjectStatus(project.id, e.target.value as ProjectItem["status"])
                }
                className="px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 cursor-pointer"
              >
                <option value="Idea">Status: Idea</option>
                <option value="Building">Status: Building</option>
                <option value="Shipped">Status: Shipped</option>
              </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-3">
                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Target Deliverable:</span>{" "}
                  {project.deliverable}
                </div>

                {project.architectureSteps && project.architectureSteps.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-800">Build Plan:</div>
                    <ol className="list-decimal list-inside space-y-1 text-xs text-slate-600">
                      {project.architectureSteps.map((step, i) => (
                        <li key={i} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {project.openSourceAngle && (
                  <div className="text-xs text-slate-600 pt-1">
                    <span className="font-semibold text-slate-800">Open-Source Angle:</span>{" "}
                    {project.openSourceAngle}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-3">
                <label className="block text-xs font-medium text-slate-700">
                  GitHub Repository Link
                </label>
                <div className="flex items-center gap-2">
                  <FolderGit2 className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="url"
                    value={project.githubUrl || ""}
                    onChange={(e) => onUpdateGithubUrl(project.id, e.target.value)}
                    placeholder="https://github.com/username/project"
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>

                {project.readmeMarkdown && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedReadmeId(expandedReadmeId === project.id ? null : project.id)
                      }
                      className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                    >
                      {expandedReadmeId === project.id
                        ? "Hide Generated README.md"
                        : "View Generated GitHub README.md"}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {project.readmeMarkdown && expandedReadmeId === project.id && (
              <div className="bg-slate-900 text-slate-100 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-700 pb-2">
                  <span className="text-xs font-mono text-slate-300">README.md</span>
                  <button
                    type="button"
                    onClick={() => handleCopyReadme(project.id, project.readmeMarkdown!)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded cursor-pointer"
                  >
                    {copiedId === project.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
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
                <pre className="text-xs font-mono whitespace-pre-wrap leading-relaxed text-slate-200 overflow-x-auto">
                  {project.readmeMarkdown}
                </pre>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
};
