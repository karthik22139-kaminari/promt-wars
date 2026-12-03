import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const MODEL_ID = "gemini-4-hydrogen";

function parseJsonSafe<T>(raw: string | undefined, fallbackMsg: string): T {
  if (!raw) {
    throw new Error(fallbackMsg);
  }
  const cleaned = raw.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(cleaned) as T;
}

function handleGeminiError(err: unknown, res: express.Response) {
  const message = err instanceof Error ? err.message : "Unknown AI service error";
  console.error("Gemini API error:", err);
  if (message.includes("API_KEY") || message.includes("403") || message.includes("PERMISSION_DENIED")) {
    return res.status(403).json({
      error: "Gemini API key is missing or invalid. Check Settings > Secrets.",
    });
  }
  if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
    return res.status(429).json({
      error: "AI quota reached. Please wait a moment and try again.",
    });
  }
  return res.status(500).json({ error: message });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // 1. Career Discovery & Full OS Synthesis
  app.post("/api/career/discover", async (req, res) => {
    try {
      const {
        name,
        educationStage,
        streamOrMajor,
        interests,
        strengths,
        confusionPrompt,
        workStyle,
        goalHorizon,
      } = req.body ?? {};

      if (!educationStage && !confusionPrompt) {
        return res.status(400).json({ error: "Please share your current stage or what is confusing you." });
      }

      const prompt = `You are Pathfinder, an expert personal AI career architect for students in India and globally (covering Class 10 stream selection, Class 12/Intermediate degrees & exams, college engineering/arts/commerce skill building, projects, hackathons, internships, and first jobs).

Student Profile:
- Name: ${name || "Student"}
- Current Stage: ${educationStage || "Class 10"}
- Current Stream/Major: ${streamOrMajor || "Undecided"}
- Interests: ${Array.isArray(interests) ? interests.join(", ") : interests || "Exploring"}
- Strengths: ${Array.isArray(strengths) ? strengths.join(", ") : strengths || "Problem solving"}
- Preferred Work Style: ${workStyle || "Hands-on building & analysis"}
- Goal Horizon: ${goalHorizon || "Clarity for next 6–24 months"}
- Student's Own Words: "${confusionPrompt || "I don't know what career to choose, what to study, which skills to learn, which projects to build, or where to find opportunities."}"

Synthesize a complete, deeply practical, non-generic Career OS blueprint tailored specifically to this student's exact education level. If they are in Class 10 or 12, include exact stream/subject guidance (e.g., PCM + CS, Commerce with Applied Math, Design/UCEED, Humanities + Economics) alongside emerging careers and first beginner projects/olympiads/hackathons. If they are in college, focus on specialized role paths, skill gaps, real portfolio projects, hackathons, and internship readiness.

Return strict JSON matching the schema.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction:
            "Provide concrete, encouraging, hyper-specific career guidance tailored to the student's current academic stage. Avoid generic cliches. Keep recommendations actionable with real courses, skills, project ideas, and realistic timelines.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              claritySummary: {
                type: Type.STRING,
                description: "A 2-3 sentence empathetic diagnosis explaining why the recommended path fits them and what their immediate next move is.",
              },
              recommendedStreamOrTrack: {
                type: Type.STRING,
                description: "Exact academic stream, degree, or specialization recommendation (e.g., 'Class 11–12 PCM with Computer Science -> B.Tech CS / AI' or 'B.Tech 2nd Year -> Applied AI & Full-Stack Track').",
              },
              careerMatches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    matchReason: { type: Type.STRING },
                    streamRequirement: { type: Type.STRING },
                    dayInLife: { type: Type.STRING },
                    outlook: { type: Type.STRING },
                    emergingAngle: { type: Type.STRING },
                    fitPercent: { type: Type.INTEGER },
                  },
                  required: ["title", "matchReason", "streamRequirement", "dayInLife", "outlook", "emergingAngle", "fitPercent"],
                },
              },
              roadmapPhases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phaseTitle: { type: Type.STRING },
                    timeframe: { type: Type.STRING },
                    objective: { type: Type.STRING },
                    milestones: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          category: { type: Type.STRING },
                          detail: { type: Type.STRING },
                          estimatedHours: { type: Type.INTEGER },
                        },
                        required: ["title", "category", "detail", "estimatedHours"],
                      },
                    },
                  },
                  required: ["phaseTitle", "timeframe", "objective", "milestones"],
                },
              },
              alternativePathways: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    whenToSwitch: { type: Type.STRING },
                    bridgeSteps: { type: Type.STRING },
                  },
                  required: ["title", "whenToSwitch", "bridgeSteps"],
                },
              },
              skillsToLearn: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    whyItMatters: { type: Type.STRING },
                    resourceTitle: { type: Type.STRING },
                    resourceProvider: { type: Type.STRING },
                    targetHours: { type: Type.INTEGER },
                  },
                  required: ["name", "category", "priority", "whyItMatters", "resourceTitle", "resourceProvider", "targetHours"],
                },
              },
              starterProjects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                    problemSolved: { type: Type.STRING },
                    techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
                    deliverable: { type: Type.STRING },
                    estimatedDays: { type: Type.INTEGER },
                  },
                  required: ["title", "difficulty", "problemSolved", "techStack", "deliverable", "estimatedDays"],
                },
              },
              weeklyActionPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayBlock: { type: Type.STRING },
                    task: { type: Type.STRING },
                    module: { type: Type.STRING },
                    durationMinutes: { type: Type.INTEGER },
                  },
                  required: ["dayBlock", "task", "module", "durationMinutes"],
                },
              },
            },
            required: [
              "claritySummary",
              "recommendedStreamOrTrack",
              "careerMatches",
              "roadmapPhases",
              "alternativePathways",
              "skillsToLearn",
              "starterProjects",
              "weeklyActionPlan",
            ],
          },
        },
      });

      const data = parseJsonSafe(response.text, "Empty career blueprint returned.");
      return res.json(data);
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  // 2. Personal AI Career Agent (Context-Aware Companion with Action Proposals)
  app.post("/api/career/agent", async (req, res) => {
    try {
      const { message, studentContext, history } = req.body ?? {};
      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required." });
      }

      const conversationHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((m: { role: string; text: string }) => `${m.role === "user" ? "Student" : "Agent"}: ${m.text}`)
            .join("\n")
        : "";

      const prompt = `Student's Live Career OS State:
${JSON.stringify(studentContext, null, 2)}

Recent Conversation:
${conversationHistory || "None"}

Current Student Question:
"${message}"

Respond as their personal AI career companion who remembers everything in their Career OS (their class/year, target role, completed vs pending skills, built projects, saved hackathons, and job applications). Give sharp, direct, personalized advice referencing their actual milestones and gaps. Also propose 0 to 2 optional OS actions (such as adding a roadmap milestone, adding a skill to learn, or creating a starter project) that the student can approve with one click.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction:
            "You are Pathfinder's Personal Career Agent. Never give generic advice. Always reference the student's current academic stage, skills, projects, and upcoming deadlines. Keep answers crisp, structured, and encouraging.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING },
              proactiveNudge: {
                type: Type.STRING,
                description: "One short, high-leverage next action they can take today based on their current OS state.",
              },
              suggestedActions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    actionType: {
                      type: Type.STRING,
                      description: "One of: add_milestone, add_skill, add_project, add_weekly_task",
                    },
                    label: { type: Type.STRING },
                    title: { type: Type.STRING },
                    detail: { type: Type.STRING },
                    category: { type: Type.STRING },
                  },
                  required: ["actionType", "label", "title", "detail", "category"],
                },
              },
            },
            required: ["reply", "proactiveNudge", "suggestedActions"],
          },
        },
      });

      const data = parseJsonSafe(response.text, "Agent failed to generate response.");
      return res.json(data);
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  // 3. Project Architect & GitHub README Generator
  app.post("/api/career/project-blueprint", async (req, res) => {
    try {
      const { targetCareer, currentStage, skills, theme } = req.body ?? {};
      const prompt = `Design a portfolio-worthy, realistic student project for:
- Target Career: ${targetCareer || "Software / AI Engineer"}
- Student Stage: ${currentStage || "Beginner"}
- Current Skills: ${Array.isArray(skills) ? skills.join(", ") : skills || "Foundational logic"}
- Project Theme / Problem Area: ${theme || "Education, local community, or productivity"}

Create a buildable, impressive project (not a generic todo list or weather app) with week-by-week milestones, architecture steps, open-source/GitHub tips, and a clean GitHub README.md template.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              difficulty: { type: Type.STRING },
              problemSolved: { type: Type.STRING },
              techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
              deliverable: { type: Type.STRING },
              estimatedDays: { type: Type.INTEGER },
              architectureSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
              openSourceAngle: { type: Type.STRING },
              readmeMarkdown: { type: Type.STRING },
            },
            required: [
              "title",
              "difficulty",
              "problemSolved",
              "techStack",
              "deliverable",
              "estimatedDays",
              "architectureSteps",
              "openSourceAngle",
              "readmeMarkdown",
            ],
          },
        },
      });

      const data = parseJsonSafe(response.text, "Failed to generate project blueprint.");
      return res.json(data);
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  // 4. Skill Gap Practice Challenge & Evaluator
  app.post("/api/career/skill-challenge", async (req, res) => {
    try {
      const { mode, skillName, stage, question, studentAnswer } = req.body ?? {};
      if (mode === "evaluate") {
        const evalPrompt = `Evaluate this student's answer for a practical skill check on "${skillName}" (Level: ${stage}).
Question: "${question}"
Student's Answer: "${studentAnswer}"

Give clear, constructive feedback, whether they passed the check, and one concrete micro-tip to level up.`;
        const response = await ai.models.generateContent({
          model: MODEL_ID,
          contents: evalPrompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                passed: { type: Type.BOOLEAN },
                feedback: { type: Type.STRING },
                idealKeyPoints: { type: Type.STRING },
                nextPracticeStep: { type: Type.STRING },
              },
              required: ["passed", "feedback", "idealKeyPoints", "nextPracticeStep"],
            },
          },
        });
        return res.json(parseJsonSafe(response.text, "Failed to evaluate answer."));
      }

      const genPrompt = `Generate 1 practical, real-world mini challenge or scenario question to test "${skillName}" for a student at level "${stage}". Keep it solvable in 3-5 sentences or pseudo-code.`;
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: genPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              scenarioTitle: { type: Type.STRING },
              question: { type: Type.STRING },
              hint: { type: Type.STRING },
            },
            required: ["scenarioTitle", "question", "hint"],
          },
        },
      });
      return res.json(parseJsonSafe(response.text, "Failed to generate skill challenge."));
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  // 5. Resume & LinkedIn Tailoring Engine
  app.post("/api/career/resume-tailor", async (req, res) => {
    try {
      const { profile, targetOpportunity } = req.body ?? {};
      const prompt = `Tailor this student's professional identity (Resume bullets + LinkedIn headline/about + readiness gaps) for the following target opportunity:

Target Opportunity:
${JSON.stringify(targetOpportunity, null, 2)}

Student Profile, Skills & Projects:
${JSON.stringify(profile, null, 2)}

Do not fabricate fake experience; reframe their real coursework, projects, hackathons, and learning milestones into high-impact, action-verb resume bullets and identify any missing keywords/skills honestly.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              linkedinHeadline: { type: Type.STRING },
              linkedinAbout: { type: Type.STRING },
              tailoredBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
              readinessVerdict: { type: Type.STRING },
              honestFeedback: { type: Type.STRING },
            },
            required: [
              "linkedinHeadline",
              "linkedinAbout",
              "tailoredBullets",
              "missingKeywords",
              "readinessVerdict",
              "honestFeedback",
            ],
          },
        },
      });
      return res.json(parseJsonSafe(response.text, "Failed to tailor resume."));
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  // 6. Interactive Mock Interviewer
  app.post("/api/career/mock-interview", async (req, res) => {
    try {
      const { role, stage, skills, previousQuestion, studentAnswer } = req.body ?? {};
      if (previousQuestion && studentAnswer) {
        const prompt = `You are a friendly yet rigorous interviewer for "${role}" (candidate stage: "${stage}", skills: ${Array.isArray(skills) ? skills.join(", ") : skills}).
Previous Question: "${previousQuestion}"
Candidate's Answer: "${studentAnswer}"

1. Evaluate the answer clearly (what worked, what was missing).
2. Provide a stronger sample answer tailored to their student level.
3. Ask the next follow-up interview question.`;
        const response = await ai.models.generateContent({
          model: MODEL_ID,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                strengths: { type: Type.STRING },
                improvements: { type: Type.STRING },
                strongSampleAnswer: { type: Type.STRING },
                nextQuestion: { type: Type.STRING },
                nextFocusArea: { type: Type.STRING },
              },
              required: ["strengths", "improvements", "strongSampleAnswer", "nextQuestion", "nextFocusArea"],
            },
          },
        });
        return res.json(parseJsonSafe(response.text, "Failed to evaluate interview response."));
      }

      const startPrompt = `Start a realistic mock interview for a student at stage "${stage}" targeting "${role}" (skills: ${Array.isArray(skills) ? skills.join(", ") : skills}). Ask an engaging opening question tailored to their level.`;
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: startPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              focusArea: { type: Type.STRING },
              tip: { type: Type.STRING },
            },
            required: ["question", "focusArea", "tip"],
          },
        },
      });
      return res.json(parseJsonSafe(response.text, "Failed to start mock interview."));
    } catch (err) {
      return handleGeminiError(err, res);
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Pathfinder Career OS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
