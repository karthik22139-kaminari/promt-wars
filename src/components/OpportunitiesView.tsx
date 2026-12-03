import React, { useState } from "react";
import { Bell, BellOff, Bookmark, BookmarkCheck, Search } from "lucide-react";
import { OpportunityItem, StudentProfile } from "../types/career";

interface OpportunitiesViewProps {
  profile: StudentProfile;
  opportunities: OpportunityItem[];
  onToggleSave: (id: string) => void;
  onToggleReminder: (id: string) => void;
  onUpdateStatus: (id: string, status: OpportunityItem["applicationStatus"]) => void;
}

const TYPE_TABS = ["All", "Hackathon", "Internship", "Scholarship", "Open Source", "Workshop"] as const;

export const OpportunitiesView: React.FC<OpportunitiesViewProps> = ({
  profile,
  opportunities,
  onToggleSave,
  onToggleReminder,
  onUpdateStatus,
}) => {
  const [activeType, setActiveType] = useState<(typeof TYPE_TABS)[number]>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyMyStage, setOnlyMyStage] = useState(false);

  const studentSkillNames = new Set(
    profile.skills
      .filter((s) => s.status !== "Not Started")
      .map((s) => s.name.toLowerCase())
  );

  const filtered = opportunities.filter((opp) => {
    if (activeType !== "All" && opp.type !== activeType) return false;
    if (onlyMyStage && !opp.stageEligibility.includes(profile.educationStage)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        opp.title.toLowerCase().includes(q) ||
        opp.organizer.toLowerCase().includes(q) ||
        opp.summary.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 headline-balance">
            Unified Opportunity Discovery
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Hackathons, scholarships, fellowships, open-source cohorts, and internships filtered by your education stage and skill readiness.
          </p>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {TYPE_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveType(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeType === tab
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hackathons, grants..."
                className="pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] w-56"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyMyStage((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                onlyMyStage
                  ? "bg-[#2563EB] border-[#2563EB] text-white"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              Eligible for {profile.educationStage.split(" ")[0]} {profile.educationStage.split(" ")[1]}
            </button>
          </div>
        </div>
      </div>

      {/* Feed */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800">
            No opportunities match the current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveType("All");
              setSearchQuery("");
              setOnlyMyStage(false);
            }}
            className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((opp) => {
            const isEligible = opp.stageEligibility.includes(profile.educationStage);
            const matchedSkillCount = opp.requiredSkills.filter((req) =>
              studentSkillNames.has(req.toLowerCase())
            ).length;

            return (
              <article
                key={opp.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div>
                      <span className="font-medium text-slate-700">{opp.type}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{opp.organizer}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{opp.mode}</span>
                    </div>
                    <span className="font-mono tabular-nums font-medium text-[#D97706]">
                      Due {opp.deadline}
                    </span>
                  </div>

                  <h3 className="text-lg font-semibold text-slate-900">{opp.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{opp.summary}</p>

                  <div className="pt-2 space-y-1.5 text-xs text-slate-600">
                    <div>
                      <span className="font-semibold text-slate-800">Reward / Grant:</span>{" "}
                      {opp.stipendOrPrize}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800">Eligibility:</span>{" "}
                      {opp.stageEligibility.join(", ")}{" "}
                      {isEligible ? (
                        <span className="text-[#16A34A] font-medium">· You qualify</span>
                      ) : (
                        <span className="text-slate-500">· Future stage target</span>
                      )}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800">Skills Checked:</span>{" "}
                      {opp.requiredSkills.join(" · ")}{" "}
                      <span className="font-mono tabular-nums text-slate-500">
                        ({matchedSkillCount}/{opp.requiredSkills.length} in progress/mastered)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleSave(opp.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        opp.saved
                          ? "bg-slate-900 border-slate-900 text-white"
                          : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {opp.saved ? (
                        <>
                          <BookmarkCheck className="w-3.5 h-3.5" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3.5 h-3.5" />
                          Save
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleReminder(opp.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        opp.reminderSet
                          ? "bg-blue-50 border-blue-200 text-[#2563EB]"
                          : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {opp.reminderSet ? (
                        <>
                          <Bell className="w-3.5 h-3.5" />
                          Reminder On
                        </>
                      ) : (
                        <>
                          <BellOff className="w-3.5 h-3.5" />
                          Remind Me
                        </>
                      )}
                    </button>
                  </div>

                  <select
                    value={opp.applicationStatus}
                    onChange={(e) =>
                      onUpdateStatus(
                        opp.id,
                        e.target.value as OpportunityItem["applicationStatus"]
                      )
                    }
                    className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 cursor-pointer"
                  >
                    <option value="Not Applied">Not Applied</option>
                    <option value="Preparing">Preparing</option>
                    <option value="Applied">Applied</option>
                    <option value="Shortlisted">Shortlisted</option>
                  </select>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
