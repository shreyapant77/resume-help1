import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertResumeSchema, analysisResultSchema } from "@shared/schema";
import { spawn } from "child_process";
import path from "path";
import multer from "multer";
import { Request } from "express";

// Extend Request type for multer file uploads
interface MulterRequest extends Request {
  file?: Express.Multer.File;
}
import fs from "fs";

const upload = multer({ 
  dest: "uploads/",
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const allowedMimes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, DOC, DOCX, and TXT files are allowed.'));
    }
  }
});

const datasetUpload = multer({ 
  dest: "uploads/datasets/",
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit for datasets
  },
  fileFilter: (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    if (file.mimetype === 'text/csv' || file.originalname?.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only CSV files are allowed for dataset uploads.'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Upload and analyze resume
  app.post("/api/analyze", upload.single('resume'), async (req: MulterRequest, res) => {
    try {
      let resumeContent = "";
      
      if (req.file) {
        // Handle file upload
        const filePath = req.file.path;
        try {
          if (req.file.mimetype === 'text/plain') {
            resumeContent = fs.readFileSync(filePath, 'utf8');
          } else {
            // For PDF/DOC files, we'd need additional libraries like pdf-parse or mammoth
            // For now, we'll extract text content using a simple approach
            resumeContent = "File uploaded successfully. Content extraction would be implemented with specialized libraries.";
          }
        } finally {
          // Clean up uploaded file
          fs.unlinkSync(filePath);
        }
      } else if (req.body.resumeText) {
        resumeContent = req.body.resumeText;
      } else {
        return res.status(400).json({ message: "Resume content or file is required" });
      }

      const { jobTitle, jobDescription } = req.body;
      
      if (!jobTitle || !jobDescription) {
        return res.status(400).json({ message: "Job title and description are required" });
      }

      // Validate input
      const validatedData = insertResumeSchema.parse({
        content: resumeContent,
        jobTitle,
        jobDescription
      });

      // Create resume record
      const resume = await storage.createResume(validatedData);

      // Call Python ML model for analysis
      const analysisResult = await analyzeResumeWithML(resumeContent, jobTitle, jobDescription);
      
      // Save analysis results
      await storage.saveAnalysisResult(resume.id, analysisResult);

      // Return complete analysis
      const [skillsAnalysis, recommendations] = await Promise.all([
        storage.getSkillsAnalysisByResumeId(resume.id),
        storage.getRecommendationsByResumeId(resume.id)
      ]);

      res.json({
        id: resume.id,
        prediction: analysisResult.prediction,
        confidence: analysisResult.confidence,
        overallRating: analysisResult.overallRating,
        skillsAnalysis,
        recommendations,
        experienceLevel: analysisResult.experienceLevel,
        education: analysisResult.education,
        certifications: analysisResult.certifications
      });

    } catch (error) {
      console.error("Analysis error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Analysis failed" 
      });
    }
  });

  // Download report as JSON
  app.get("/api/resume/:id/download", async (req, res) => {
    try {
      const { id } = req.params;
      const resume = await storage.getResume(id);
      
      if (!resume) {
        return res.status(404).json({ message: "Resume not found" });
      }

      const [skillsAnalysis, recommendations] = await Promise.all([
        storage.getSkillsAnalysisByResumeId(id),
        storage.getRecommendationsByResumeId(id)
      ]);

      const reportData = {
        id: resume.id,
        jobTitle: resume.jobTitle,
        jobDescription: resume.jobDescription,
        prediction: resume.prediction,
        confidence: resume.confidence,
        overallRating: resume.overallRating,
        skillsAnalysis,
        recommendations,
        createdAt: resume.createdAt,
        summary: {
          totalSkills: skillsAnalysis.length,
          matchedSkills: skillsAnalysis.filter(s => s.matchStatus === 'match').length,
          missingSkills: skillsAnalysis.filter(s => s.matchStatus === 'missing').length,
          highPriorityRecommendations: recommendations.filter(r => r.priority === 'high').length
        }
      };

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="resume-analysis-${id}.json"`);
      res.json(reportData);

    } catch (error) {
      console.error("Download error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to download report" 
      });
    }
  });

  // Get analysis results by resume ID
  app.get("/api/resume/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const resume = await storage.getResume(id);
      
      if (!resume) {
        return res.status(404).json({ message: "Resume not found" });
      }

      const [skillsAnalysis, recommendations] = await Promise.all([
        storage.getSkillsAnalysisByResumeId(id),
        storage.getRecommendationsByResumeId(id)
      ]);

      res.json({
        ...resume,
        skillsAnalysis,
        recommendations
      });
    } catch (error) {
      console.error("Fetch error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch resume" 
      });
    }
  });

  // Upload training dataset
  app.post("/api/upload-dataset", datasetUpload.single('dataset'), async (req: MulterRequest, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Dataset file is required" });
      }

      const filePath = req.file.path;
      
      try {
        // Train the ML model with uploaded dataset
        const trainingResult = await trainModelWithDataset(filePath);
        res.json({ 
          message: "Dataset uploaded and model trained successfully",
          ...trainingResult
        });
      } finally {
        // Clean up uploaded file
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.error("Training error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Training failed" 
      });
    }
  });

  // Generate cover letter
  app.post("/api/generate-cover-letter", async (req, res) => {
    try {
      const { resumeId, companyName, hiringManagerName } = req.body;
      
      if (!resumeId) {
        return res.status(400).json({ message: "Resume ID is required" });
      }

      const resume = await storage.getResume(resumeId);
      if (!resume) {
        return res.status(404).json({ message: "Resume not found" });
      }

      const [skillsAnalysis, recommendations] = await Promise.all([
        storage.getSkillsAnalysisByResumeId(resumeId),
        storage.getRecommendationsByResumeId(resumeId)
      ]);

      const coverLetter = generateCoverLetter({
        resume,
        skillsAnalysis,
        recommendations,
        companyName: companyName || "[Company Name]",
        hiringManagerName: hiringManagerName || "Hiring Manager"
      });

      res.json({
        coverLetter,
        resumeId,
        createdAt: new Date().toISOString()
      });

    } catch (error) {
      console.error("Cover letter generation error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to generate cover letter" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

async function analyzeResumeWithML(resumeContent: string, jobTitle: string, jobDescription: string): Promise<any> {
  return new Promise((resolve, reject) => {
    // Check if trained models exist
    const modelPath = path.join(process.cwd(), "server", "ml", "models", "model.pkl");
    const useTrainedModel = fs.existsSync(modelPath);
    
    const pythonScript = path.join(process.cwd(), "server", "ml", "predictor.py");
    
    const python = spawn('python3', [pythonScript], {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    const inputData = JSON.stringify({
      resume_content: resumeContent,
      job_title: jobTitle,
      job_description: jobDescription,
      use_trained_model: useTrainedModel
    });

    python.stdin.write(inputData);
    python.stdin.end();

    let outputData = '';
    let errorData = '';

    python.stdout.on('data', (data) => {
      outputData += data.toString();
    });

    python.stderr.on('data', (data) => {
      errorData += data.toString();
    });

    python.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Python script failed: ${errorData}`));
        return;
      }

      try {
        const result = JSON.parse(outputData.trim());
        resolve(result);
      } catch (error) {
        reject(new Error(`Failed to parse ML result: ${error}`));
      }
    });
  });
}

async function trainModelWithDataset(datasetPath: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const pythonScript = path.join(process.cwd(), "server", "ml", "train_model.py");
    
    const python = spawn('python3', [pythonScript, datasetPath], {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    let outputData = '';
    let errorData = '';

    python.stdout.on('data', (data) => {
      outputData += data.toString();
    });

    python.stderr.on('data', (data) => {
      errorData += data.toString();
    });

    python.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Training script failed: ${errorData}`));
        return;
      }

      try {
        const result = JSON.parse(outputData.trim());
        resolve(result);
      } catch (error) {
        reject(new Error(`Failed to parse training result: ${error}`));
      }
    });
  });
}

function generateCoverLetter({ resume, skillsAnalysis, recommendations, companyName, hiringManagerName }: {
  resume: any;
  skillsAnalysis: any[];
  recommendations: any[];
  companyName: string;
  hiringManagerName: string;
}): string {
  const matchedSkills = skillsAnalysis.filter(skill => skill.matchStatus === 'match');
  const bonusSkills = skillsAnalysis.filter(skill => skill.matchStatus === 'bonus');
  const topSkills = matchedSkills.slice(0, 4).map(skill => skill.skillName);
  
  // Extract key information from resume content
  const resumeContent = resume.content.toLowerCase();
  let experienceYears = 0;
  
  // Try to extract experience years
  const expMatch = resumeContent.match(/(\d+)\+?\s*years?\s*(?:of\s*)?(?:experience|exp)/);
  if (expMatch) {
    experienceYears = parseInt(expMatch[1]);
  }

  // Determine experience level
  const experienceLevel = experienceYears >= 5 ? 'senior' : experienceYears >= 2 ? 'experienced' : 'entry-level';
  
  // Build personalized cover letter
  const coverLetter = `Dear ${hiringManagerName},

I am writing to express my strong interest in the ${resume.jobTitle || '[Position]'} role at ${companyName}. After reviewing the job requirements, I am excited about the opportunity to contribute to your team with my relevant skills and experience.

${generateExperienceSection(experienceLevel, experienceYears, resume.jobTitle)}

${generateSkillsSection(topSkills, matchedSkills.length, skillsAnalysis.length)}

${generateStrengthsSection(resume, recommendations)}

${generateClosingSection(companyName)}

Thank you for considering my application. I look forward to the opportunity to discuss how my background and enthusiasm can contribute to ${companyName}'s continued success.

Sincerely,
[Your Name]

---
📊 Cover Letter Insights:
• Skills Alignment: ${matchedSkills.length}/${skillsAnalysis.length} required skills matched
• Key Strengths: ${topSkills.join(', ')}
• Experience Level: ${experienceLevel.charAt(0).toUpperCase() + experienceLevel.slice(1)}
${bonusSkills.length > 0 ? `• Bonus Skills: ${bonusSkills.slice(0, 3).map(s => s.skillName).join(', ')}` : ''}`;

  return coverLetter;
}

function generateExperienceSection(experienceLevel: string, years: number, jobTitle?: string): string {
  const templates = {
    'entry-level': `As an emerging professional eager to begin my career in ${jobTitle ? jobTitle.toLowerCase() : 'this field'}, I bring fresh perspectives, strong foundational knowledge, and a passion for learning and growth.`,
    'experienced': `With ${years} years of professional experience, I have developed a solid foundation in the skills and technologies required for this role.`,
    'senior': `As a senior professional with ${years}+ years of experience, I have consistently delivered results and led initiatives that align perfectly with your requirements.`
  };
  
  return templates[experienceLevel as keyof typeof templates] || templates['experienced'];
}

function generateSkillsSection(topSkills: string[], matchedCount: number, totalCount: number): string {
  const matchPercentage = Math.round((matchedCount / totalCount) * 100);
  
  if (topSkills.length === 0) {
    return "I am eager to apply my technical abilities and learn new technologies to meet the challenges of this role.";
  }
  
  return `My technical expertise includes ${topSkills.slice(0, 3).join(', ')}${topSkills.length > 3 ? ', and more' : ''}. With ${matchPercentage}% alignment with your stated requirements, I am confident in my ability to make an immediate impact while continuing to expand my skillset.`;
}

function generateStrengthsSection(resume: any, recommendations: any[]): string {
  const highPriorityRecs = recommendations.filter(r => r.priority === 'high');
  const resumeContent = resume.content.toLowerCase();
  
  let strengths = [];
  
  // Check for leadership keywords
  if (resumeContent.includes('lead') || resumeContent.includes('manage') || resumeContent.includes('team')) {
    strengths.push('leadership and team collaboration');
  }
  
  // Check for project keywords
  if (resumeContent.includes('project') || resumeContent.includes('develop')) {
    strengths.push('project development and execution');
  }
  
  // Check for problem-solving keywords
  if (resumeContent.includes('solve') || resumeContent.includes('improve') || resumeContent.includes('optimize')) {
    strengths.push('problem-solving and process improvement');
  }
  
  if (strengths.length === 0) {
    strengths.push('delivering quality results and continuous learning');
  }
  
  const strengthsText = strengths.slice(0, 2).join(' and ');
  
  if (highPriorityRecs.length > 0) {
    return `What sets me apart is my focus on ${strengthsText}. I am particularly excited about opportunities to grow in areas like ${highPriorityRecs[0].title.toLowerCase()}, which aligns with your team's needs.`;
  }
  
  return `What sets me apart is my commitment to ${strengthsText}, combined with my enthusiasm for tackling new challenges and contributing to team success.`;
}

function generateClosingSection(companyName: string): string {
  return `I am particularly drawn to ${companyName} because of your commitment to innovation and excellence. I would welcome the opportunity to bring my skills and passion to your team and contribute to your continued growth.`;
}
