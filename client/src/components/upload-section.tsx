import { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { FileUp, Briefcase, TrendingUp, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface UploadSectionProps {
  onAnalysisStart: () => void;
  onAnalysisComplete: (result: any) => void;
  isAnalyzing: boolean;
}

export default function UploadSection({ onAnalysisStart, onAnalysisComplete, isAnalyzing }: UploadSectionProps) {
  const [resumeText, setResumeText] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select a file smaller than 10MB",
        variant: "destructive"
      });
      return;
    }

    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];

    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please select a PDF, DOC, DOCX, or TXT file",
        variant: "destructive"
      });
      return;
    }

    if (file.type === 'text/plain') {
      const reader = new FileReader();
      reader.onload = (e) => {
        setResumeText(e.target?.result as string);
      };
      reader.readAsText(file);
    } else {
      // For other file types, we'll upload directly
      analyzeResume(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const analyzeResume = async (file?: File) => {
    if (!jobTitle.trim() || !jobDescription.trim()) {
      toast({
        title: "Missing information",
        description: "Please provide both job title and job description",
        variant: "destructive"
      });
      return;
    }

    if (!file && !resumeText.trim()) {
      toast({
        title: "No resume provided",
        description: "Please upload a file or paste resume text",
        variant: "destructive"
      });
      return;
    }

    onAnalysisStart();

    try {
      const formData = new FormData();
      formData.append('jobTitle', jobTitle);
      formData.append('jobDescription', jobDescription);
      
      if (file) {
        formData.append('resume', file);
      } else {
        formData.append('resumeText', resumeText);
      }

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Analysis failed');
      }

      const result = await response.json();
      onAnalysisComplete(result);
      
      toast({
        title: "Analysis complete",
        description: "Your resume has been successfully analyzed",
      });

    } catch (error) {
      console.error('Analysis error:', error);
      toast({
        title: "Analysis failed",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
        variant: "destructive"
      });
      onAnalysisComplete(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
      {/* Resume Upload Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center mb-4">
            <div className="bg-primary/10 p-2 rounded-lg mr-3">
              <FileUp className="text-primary" size={20} />
            </div>
            <h2 className="text-lg font-semibold text-gray-900">Upload Resume</h2>
          </div>
          
          {/* File Upload Area */}
          <div 
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isDragOver 
                ? 'border-primary bg-primary/5' 
                : 'border-gray-300 hover:border-primary'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            data-testid="file-upload-area"
          >
            <div className="space-y-3">
              <FileUp className="mx-auto text-4xl text-gray-400" size={48} />
              <div>
                <p className="text-gray-600 font-medium">Drop your resume here or click to browse</p>
                <p className="text-sm text-gray-500">Supports PDF, DOC, DOCX, TXT (Max 10MB)</p>
              </div>
              <Button 
                type="button"
                className="bg-primary text-white hover:bg-blue-700"
                data-testid="button-choose-file"
              >
                Choose File
              </Button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileSelect(file);
            }}
            className="hidden"
            data-testid="input-file"
          />

          {/* Text Input */}
          <div className="mt-6">
            <div className="flex items-center my-4">
              <hr className="flex-1 border-gray-300" />
              <span className="px-3 text-gray-500 text-sm">or paste resume text</span>
              <hr className="flex-1 border-gray-300" />
            </div>
            <Textarea 
              className="h-32 resize-none focus:ring-2 focus:ring-primary focus:border-primary"
              placeholder="Paste your resume content here..."
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              data-testid="textarea-resume"
            />
          </div>
        </CardContent>
      </Card>

      {/* Job Description Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center mb-4">
            <div className="bg-secondary/10 p-2 rounded-lg mr-3">
              <Briefcase className="text-secondary" size={20} />
            </div>
            <h2 className="text-lg font-semibold text-gray-900">Job Description</h2>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="jobTitle" className="text-sm font-medium text-gray-700 mb-2">
                Job Title
              </Label>
              <Input 
                id="jobTitle"
                type="text" 
                className="focus:ring-2 focus:ring-primary focus:border-primary"
                placeholder="e.g., Senior Software Engineer"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                data-testid="input-job-title"
              />
            </div>
            
            <div>
              <Label htmlFor="jobDescription" className="text-sm font-medium text-gray-700 mb-2">
                Job Requirements
              </Label>
              <Textarea 
                id="jobDescription"
                className="h-32 resize-none focus:ring-2 focus:ring-primary focus:border-primary"
                placeholder="Paste the job description, required skills, and qualifications..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                data-testid="textarea-job-description"
              />
            </div>
          </div>

          <Button 
            className="w-full mt-6 bg-primary text-white py-3 font-medium hover:bg-blue-700 transition-colors"
            onClick={() => analyzeResume()}
            disabled={isAnalyzing}
            data-testid="button-analyze"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="mr-2 animate-spin" size={16} />
                Analyzing...
              </>
            ) : (
              <>
                <TrendingUp className="mr-2" size={16} />
                Analyze Resume
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
