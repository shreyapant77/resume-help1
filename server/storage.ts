import { type Resume, type InsertResume, type SkillsAnalysis, type Recommendation, type InsertSkillsAnalysis, type InsertRecommendation, type AnalysisResult } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  createResume(resume: InsertResume): Promise<Resume>;
  getResume(id: string): Promise<Resume | undefined>;
  createSkillsAnalysis(analysis: InsertSkillsAnalysis): Promise<SkillsAnalysis>;
  getSkillsAnalysisByResumeId(resumeId: string): Promise<SkillsAnalysis[]>;
  createRecommendation(recommendation: InsertRecommendation): Promise<Recommendation>;
  getRecommendationsByResumeId(resumeId: string): Promise<Recommendation[]>;
  saveAnalysisResult(resumeId: string, result: AnalysisResult): Promise<void>;
}

export class MemStorage implements IStorage {
  private resumes: Map<string, Resume>;
  private skillsAnalysis: Map<string, SkillsAnalysis>;
  private recommendations: Map<string, Recommendation>;

  constructor() {
    this.resumes = new Map();
    this.skillsAnalysis = new Map();
    this.recommendations = new Map();
  }

  async createResume(insertResume: InsertResume): Promise<Resume> {
    const id = randomUUID();
    const resume: Resume = { 
      ...insertResume, 
      id,
      jobTitle: insertResume.jobTitle || null,
      jobDescription: insertResume.jobDescription || null,
      prediction: null,
      confidence: null,
      overallRating: null,
      createdAt: new Date().toISOString()
    };
    this.resumes.set(id, resume);
    return resume;
  }

  async getResume(id: string): Promise<Resume | undefined> {
    return this.resumes.get(id);
  }

  async createSkillsAnalysis(insertAnalysis: InsertSkillsAnalysis): Promise<SkillsAnalysis> {
    const id = randomUUID();
    const analysis: SkillsAnalysis = { ...insertAnalysis, id };
    this.skillsAnalysis.set(id, analysis);
    return analysis;
  }

  async getSkillsAnalysisByResumeId(resumeId: string): Promise<SkillsAnalysis[]> {
    return Array.from(this.skillsAnalysis.values()).filter(
      (analysis) => analysis.resumeId === resumeId
    );
  }

  async createRecommendation(insertRecommendation: InsertRecommendation): Promise<Recommendation> {
    const id = randomUUID();
    const recommendation: Recommendation = { ...insertRecommendation, id };
    this.recommendations.set(id, recommendation);
    return recommendation;
  }

  async getRecommendationsByResumeId(resumeId: string): Promise<Recommendation[]> {
    return Array.from(this.recommendations.values()).filter(
      (recommendation) => recommendation.resumeId === resumeId
    );
  }

  async saveAnalysisResult(resumeId: string, result: AnalysisResult): Promise<void> {
    const resume = this.resumes.get(resumeId);
    if (!resume) {
      throw new Error("Resume not found");
    }

    // Update resume with prediction results
    resume.prediction = result.prediction;
    resume.confidence = result.confidence;
    resume.overallRating = result.overallRating;
    this.resumes.set(resumeId, resume);

    // Save skills analysis
    for (const skill of result.skillsAnalysis) {
      await this.createSkillsAnalysis({
        resumeId,
        skillName: skill.skillName,
        matchStatus: skill.matchStatus,
        matchPercentage: skill.matchPercentage,
      });
    }

    // Save recommendations
    for (const rec of result.recommendations) {
      await this.createRecommendation({
        resumeId,
        title: rec.title,
        description: rec.description,
        priority: rec.priority,
        category: rec.category,
      });
    }
  }
}

export const storage = new MemStorage();
