import { useState } from "react";
import Header from "@/components/header";
import UploadSection from "@/components/upload-section";
import ResultsSection from "@/components/results-section";
import DatasetUploadSection from "@/components/dataset-upload-section";
import Footer from "@/components/footer";
import { Card, CardContent } from "@/components/ui/card";
import { Database, Target, Brain } from "lucide-react";

export default function Home() {
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showDatasetUpload, setShowDatasetUpload] = useState(false);

  const handleAnalysisComplete = (result: any) => {
    setAnalysisResult(result);
    setIsAnalyzing(false);
  };

  const handleNewAnalysis = () => {
    setAnalysisResult(null);
    setIsAnalyzing(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <UploadSection 
          onAnalysisStart={() => setIsAnalyzing(true)}
          onAnalysisComplete={handleAnalysisComplete}
          isAnalyzing={isAnalyzing}
        />

        {analysisResult && (
          <ResultsSection 
            result={analysisResult}
            onNewAnalysis={handleNewAnalysis}
          />
        )}

        {/* Dataset Upload Section */}
        {showDatasetUpload && (
          <DatasetUploadSection 
            onClose={() => setShowDatasetUpload(false)}
          />
        )}

        {/* Dataset Info Section */}
        <div className="mt-12 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <div className="bg-gray-200 p-2 rounded-lg mr-3">
                <Database className="text-gray-600" size={20} />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">About Our AI Model</h3>
            </div>
            <button
              onClick={() => setShowDatasetUpload(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
              data-testid="button-upload-dataset"
            >
              Upload Training Dataset
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary mb-1">1,000+</div>
              <p className="text-sm text-gray-600">Resume samples trained</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-secondary mb-1">87.3%</div>
              <p className="text-sm text-gray-600">Prediction accuracy</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-accent mb-1">25+</div>
              <p className="text-sm text-gray-600">Features analyzed</p>
            </div>
          </div>
          <p className="text-sm text-gray-600 mt-4 text-center">
            Our model analyzes skills, experience, education, certifications, and more to provide accurate predictions and actionable insights.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
