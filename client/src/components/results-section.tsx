import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { 
  Bot, 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  Settings, 
  GraduationCap, 
  Lightbulb,
  FileText,
  RotateCcw,
  Download,
  Plus,
  Edit,
  Star,
  Loader2,
  Mail
} from "lucide-react";

interface ResultsSectionProps {
  result: any;
  onNewAnalysis: () => void;
}

const downloadReport = async (resultId: string) => {
  try {
    const response = await fetch(`/api/resume/${resultId}/download`);
    if (!response.ok) {
      throw new Error('Failed to download report');
    }
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = `resume-analysis-${resultId}.json`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (error) {
    console.error('Download failed:', error);
    alert('Failed to download report. Please try again.');
  }
};

export default function ResultsSection({ result, onNewAnalysis }: ResultsSectionProps) {
  const [showCoverLetter, setShowCoverLetter] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [hiringManagerName, setHiringManagerName] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  if (!result) return null;

  const generateCoverLetter = async () => {
    if (!companyName.trim()) {
      toast({
        title: "Company name required",
        description: "Please enter the company name",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch('/api/generate-cover-letter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          resumeId: result.id,
          companyName: companyName.trim(),
          hiringManagerName: hiringManagerName.trim() || "Hiring Manager"
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to generate cover letter');
      }

      const data = await response.json();
      setCoverLetter(data.coverLetter);
      
      toast({
        title: "Cover letter generated",
        description: "Your personalized cover letter is ready!",
      });

    } catch (error) {
      console.error('Cover letter generation error:', error);
      toast({
        title: "Generation failed",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadCoverLetter = () => {
    if (!coverLetter) return;
    
    const blob = new Blob([coverLetter], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = `cover-letter-${companyName.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'match':
        return <CheckCircle className="text-secondary" size={16} />;
      case 'partial':
        return <AlertTriangle className="text-accent" size={16} />;
      case 'missing':
        return <XCircle className="text-red-500" size={16} />;
      default:
        return <Star className="text-accent" size={16} />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'match':
        return '✓ Match';
      case 'partial':
        return '⚠ Partial';
      case 'missing':
        return '✗ Missing';
      default:
        return '★ Bonus';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'match':
        return 'text-secondary';
      case 'partial':
        return 'text-accent';
      case 'missing':
        return 'text-red-600';
      default:
        return 'text-accent';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100';
      case 'medium':
        return 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-100';
      case 'low':
        return 'bg-gradient-to-br from-amber-50 to-orange-50 border-amber-100';
      default:
        return 'bg-gradient-to-br from-gray-50 to-gray-100 border-gray-100';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high':
        return <Plus className="text-blue-600" size={12} />;
      case 'medium':
        return <Edit className="text-green-600" size={12} />;
      case 'low':
        return <Star className="text-amber-600" size={12} />;
      default:
        return <Plus className="text-gray-600" size={12} />;
    }
  };

  const getPriorityBadgeColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-blue-100 text-blue-800';
      case 'medium':
        return 'bg-green-100 text-green-800';
      case 'low':
        return 'bg-amber-100 text-amber-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const CircularProgress = ({ percentage }: { percentage: number }) => {
    const radius = 36;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
      <div className="relative w-20 h-20">
        <svg className="w-full h-full transform -rotate-90">
          <circle 
            cx="40" 
            cy="40" 
            r={radius} 
            stroke="#E5E7EB" 
            strokeWidth="8" 
            fill="none"
          />
          <circle 
            cx="40" 
            cy="40" 
            r={radius} 
            stroke="#388E3C" 
            strokeWidth="8" 
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl font-bold text-gray-900">{Math.round(percentage)}%</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6" data-testid="results-section">
      {/* Prediction Result Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <div className="bg-secondary/10 p-2 rounded-lg mr-3">
                <Bot className="text-secondary" size={20} />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">AI Prediction Results</h2>
            </div>
            <span className="text-sm text-gray-500">Analysis completed</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Prediction Status */}
            <div className="text-center">
              <div className="bg-secondary/10 p-4 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-3">
                {result.prediction === 'selected' ? (
                  <CheckCircle className="text-secondary" size={32} />
                ) : (
                  <XCircle className="text-red-500" size={32} />
                )}
              </div>
              <h3 className="font-semibold text-gray-900 mb-1" data-testid="text-prediction">
                {result.prediction === 'selected' ? 'LIKELY TO BE SELECTED' : 'LIKELY TO BE REJECTED'}
              </h3>
              <p className="text-sm text-gray-500">Based on ML analysis</p>
            </div>

            {/* Confidence Score */}
            <div className="text-center">
              <div className="mx-auto mb-3">
                <CircularProgress percentage={result.confidence} />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">Confidence</h3>
              <p className="text-sm text-gray-500">Model certainty</p>
            </div>

            {/* Overall Rating */}
            <div className="text-center">
              <div className="bg-accent/10 p-4 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl font-bold text-accent" data-testid="text-rating">
                  {result.overallRating}
                </span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">Resume Score</h3>
              <p className="text-sm text-gray-500">Out of 10</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Analysis Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Skills Match Analysis */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center mb-4">
              <div className="bg-blue-100 p-2 rounded-lg mr-3">
                <Settings className="text-blue-600" size={20} />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Skills Analysis</h3>
            </div>

            <div className="space-y-4">
              {result.skillsAnalysis?.slice(0, 8).map((skill: any, index: number) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="font-medium text-gray-900">{skill.skillName}</span>
                    <span className={`ml-2 text-sm ${getStatusColor(skill.matchStatus)}`}>
                      {getStatusText(skill.matchStatus)}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${
                          skill.matchStatus === 'match' ? 'bg-secondary' :
                          skill.matchStatus === 'partial' ? 'bg-accent' :
                          skill.matchStatus === 'missing' ? 'bg-red-500' : 'bg-accent'
                        }`}
                        style={{ width: `${skill.matchPercentage}%` }}
                      />
                    </div>
                    <span className="text-sm text-gray-600">{skill.matchPercentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Experience & Education */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center mb-4">
              <div className="bg-purple-100 p-2 rounded-lg mr-3">
                <GraduationCap className="text-purple-600" size={20} />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Experience & Education</h3>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Experience Level</p>
                  <p className="text-sm text-gray-600" data-testid="text-experience">
                    {result.experienceLevel}
                  </p>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="text-secondary mr-1" size={16} />
                  <span className="text-sm text-secondary font-medium">Match</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Education</p>
                  <p className="text-sm text-gray-600" data-testid="text-education">
                    {result.education}
                  </p>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="text-secondary mr-1" size={16} />
                  <span className="text-sm text-secondary font-medium">Match</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Certifications</p>
                  <p className="text-sm text-gray-600" data-testid="text-certifications">
                    {result.certifications}
                  </p>
                </div>
                <div className="flex items-center">
                  <Star className="text-accent mr-1" size={16} />
                  <span className="text-sm text-accent font-medium">Bonus</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Improvement Tips */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center mb-4">
            <div className="bg-indigo-100 p-2 rounded-lg mr-3">
              <Lightbulb className="text-indigo-600" size={20} />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Improvement Recommendations</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.recommendations?.map((tip: any, index: number) => (
              <div 
                key={index}
                className={`p-4 rounded-lg border ${getPriorityColor(tip.priority)}`}
                data-testid={`recommendation-${index}`}
              >
                <div className="flex items-start">
                  <div className={`p-1 rounded mr-3 mt-1 ${
                    tip.priority === 'high' ? 'bg-blue-100' :
                    tip.priority === 'medium' ? 'bg-green-100' : 'bg-amber-100'
                  }`}>
                    {getPriorityIcon(tip.priority)}
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1">{tip.title}</h4>
                    <p className="text-sm text-gray-600">{tip.description}</p>
                    <Badge 
                      className={`mt-2 text-xs ${getPriorityBadgeColor(tip.priority)}`}
                      variant="secondary"
                    >
                      {tip.priority.charAt(0).toUpperCase() + tip.priority.slice(1)} Priority
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Cover Letter Generation */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <div className="bg-purple-100 p-2 rounded-lg mr-3">
                <Mail className="text-purple-600" size={20} />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Generate Cover Letter</h3>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCoverLetter(!showCoverLetter)}
              data-testid="button-toggle-cover-letter"
            >
              {showCoverLetter ? 'Hide' : 'Show'}
            </Button>
          </div>

          {showCoverLetter && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="companyName" className="text-sm font-medium text-gray-700 mb-2">
                    Company Name *
                  </Label>
                  <Input 
                    id="companyName"
                    type="text" 
                    placeholder="e.g., Google, Microsoft, Startup Inc."
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    data-testid="input-company-name"
                  />
                </div>
                <div>
                  <Label htmlFor="hiringManagerName" className="text-sm font-medium text-gray-700 mb-2">
                    Hiring Manager Name (Optional)
                  </Label>
                  <Input 
                    id="hiringManagerName"
                    type="text" 
                    placeholder="e.g., John Smith, Ms. Johnson"
                    value={hiringManagerName}
                    onChange={(e) => setHiringManagerName(e.target.value)}
                    data-testid="input-hiring-manager"
                  />
                </div>
              </div>

              <Button 
                className="w-full bg-purple-600 text-white py-3 font-medium hover:bg-purple-700"
                onClick={generateCoverLetter}
                disabled={isGenerating}
                data-testid="button-generate-cover-letter"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 animate-spin" size={16} />
                    Generating Cover Letter...
                  </>
                ) : (
                  <>
                    <Mail className="mr-2" size={16} />
                    Generate Personalized Cover Letter
                  </>
                )}
              </Button>

              {coverLetter && (
                <div className="mt-6">
                  <div className="flex items-center justify-between mb-3">
                    <Label className="text-sm font-medium text-gray-700">
                      Generated Cover Letter
                    </Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={downloadCoverLetter}
                      data-testid="button-download-cover-letter"
                    >
                      <Download className="mr-1" size={14} />
                      Download
                    </Button>
                  </div>
                  <Textarea 
                    className="h-96 resize-none font-mono text-sm"
                    value={coverLetter}
                    readOnly
                    data-testid="textarea-cover-letter"
                  />
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Button 
          className="bg-primary text-white px-8 py-3 font-medium hover:bg-blue-700"
          onClick={() => downloadReport(result.id)}
          data-testid="button-download"
        >
          <Download className="mr-2" size={16} />
          Download Report
        </Button>
        <Button 
          variant="outline"
          className="px-8 py-3 font-medium"
          onClick={onNewAnalysis}
          data-testid="button-new-analysis"
        >
          <RotateCcw className="mr-2" size={16} />
          Analyze Another Resume
        </Button>
      </div>
    </div>
  );
}
