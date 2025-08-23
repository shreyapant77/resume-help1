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
  app.post("/api/upload-dataset", upload.single('dataset'), async (req: MulterRequest, res) => {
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

  const httpServer = createServer(app);
  return httpServer;
}

async function analyzeResumeWithML(resumeContent: string, jobTitle: string, jobDescription: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const pythonScript = path.join(process.cwd(), "server", "ml", "predictor.py");
    
    const python = spawn('python3', [pythonScript], {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    const inputData = JSON.stringify({
      resume_content: resumeContent,
      job_title: jobTitle,
      job_description: jobDescription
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
