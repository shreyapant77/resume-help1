import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, real, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const resumes = pgTable("resumes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  content: text("content").notNull(),
  jobTitle: text("job_title"),
  jobDescription: text("job_description"),
  prediction: text("prediction"), // "selected" or "rejected"
  confidence: real("confidence"),
  overallRating: real("overall_rating"),
  createdAt: text("created_at").default(sql`now()`),
});

export const skillsAnalysis = pgTable("skills_analysis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  resumeId: varchar("resume_id").references(() => resumes.id).notNull(),
  skillName: text("skill_name").notNull(),
  matchStatus: text("match_status").notNull(), // "match", "partial", "missing"
  matchPercentage: integer("match_percentage").notNull(),
});

export const recommendations = pgTable("recommendations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  resumeId: varchar("resume_id").references(() => resumes.id).notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  priority: text("priority").notNull(), // "high", "medium", "low"
  category: text("category").notNull(),
});

export const insertResumeSchema = createInsertSchema(resumes).pick({
  content: true,
  jobTitle: true,
  jobDescription: true,
});

export const insertSkillsAnalysisSchema = createInsertSchema(skillsAnalysis).pick({
  resumeId: true,
  skillName: true,
  matchStatus: true,
  matchPercentage: true,
});

export const insertRecommendationSchema = createInsertSchema(recommendations).pick({
  resumeId: true,
  title: true,
  description: true,
  priority: true,
  category: true,
});

export type InsertResume = z.infer<typeof insertResumeSchema>;
export type Resume = typeof resumes.$inferSelect;
export type SkillsAnalysis = typeof skillsAnalysis.$inferSelect;
export type Recommendation = typeof recommendations.$inferSelect;
export type InsertSkillsAnalysis = z.infer<typeof insertSkillsAnalysisSchema>;
export type InsertRecommendation = z.infer<typeof insertRecommendationSchema>;

export const analysisResultSchema = z.object({
  prediction: z.enum(["selected", "rejected"]),
  confidence: z.number().min(0).max(100),
  overallRating: z.number().min(0).max(10),
  skillsAnalysis: z.array(z.object({
    skillName: z.string(),
    matchStatus: z.enum(["match", "partial", "missing"]),
    matchPercentage: z.number().min(0).max(100),
  })),
  recommendations: z.array(z.object({
    title: z.string(),
    description: z.string(),
    priority: z.enum(["high", "medium", "low"]),
    category: z.string(),
  })),
  experienceLevel: z.string(),
  education: z.string(),
  certifications: z.string(),
});

export type AnalysisResult = z.infer<typeof analysisResultSchema>;
