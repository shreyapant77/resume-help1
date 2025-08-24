import React, { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { 
  Upload, 
  FileSpreadsheet, 
  CheckCircle, 
  AlertCircle,
  X,
  Loader2
} from "lucide-react";

interface DatasetUploadSectionProps {
  onClose: () => void;
}

export default function DatasetUploadSection({ onClose }: DatasetUploadSectionProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [trainingResult, setTrainingResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast({
        title: "Invalid file type",
        description: "Please select a CSV file",
        variant: "destructive"
      });
      return;
    }

    if (file.size > 50 * 1024 * 1024) { // 50MB limit
      toast({
        title: "File too large",
        description: "Please select a file smaller than 50MB",
        variant: "destructive"
      });
      return;
    }

    uploadDataset(file);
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

  const uploadDataset = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(0);
    setTrainingResult(null);

    try {
      const formData = new FormData();
      formData.append('dataset', file);

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 500);

      const response = await fetch('/api/upload-dataset', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Upload failed');
      }

      const result = await response.json();
      setTrainingResult(result);
      
      toast({
        title: "Training completed",
        description: `Model trained successfully with ${result.samples_trained || 'unknown'} samples`,
      });

    } catch (error) {
      console.error('Dataset upload error:', error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
        variant: "destructive"
      });
      setTrainingResult({ error: error instanceof Error ? error.message : "Upload failed" });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <Card className="border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <div className="bg-blue-100 p-2 rounded-lg mr-3">
                  <FileSpreadsheet className="text-blue-600" size={20} />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Upload Training Dataset</h2>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                data-testid="button-close-dataset-upload"
              >
                <X size={16} />
              </Button>
            </div>

            {!trainingResult && !isUploading && (
              <>
                <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                  <h3 className="font-medium text-blue-900 mb-2">CSV Format Requirements:</h3>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Column: <code>resume_text</code> or <code>content</code> - The resume content</li>
                    <li>• Column: <code>hiring_decision</code> or <code>selected</code> - "selected"/"hired" or "rejected"</li>
                    <li>• Optional: <code>job_title</code>, <code>job_description</code> columns</li>
                    <li>• File size limit: 50MB</li>
                  </ul>
                </div>

                <div 
                  className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                    isDragOver 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-300 hover:border-blue-500'
                  }`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="dataset-upload-area"
                >
                  <div className="space-y-3">
                    <FileSpreadsheet className="mx-auto text-4xl text-gray-400" size={48} />
                    <div>
                      <p className="text-gray-600 font-medium">Drop your CSV dataset here or click to browse</p>
                      <p className="text-sm text-gray-500">Train a custom model with your own data</p>
                    </div>
                    <Button 
                      type="button"
                      className="bg-blue-600 text-white hover:bg-blue-700"
                      data-testid="button-choose-dataset"
                    >
                      Choose CSV File
                    </Button>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelect(file);
                  }}
                  className="hidden"
                  data-testid="input-dataset-file"
                />
              </>
            )}

            {isUploading && (
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <Loader2 className="animate-spin text-blue-600" size={20} />
                  <span className="font-medium">Training model with your dataset...</span>
                </div>
                <Progress value={uploadProgress} className="h-2" />
                <p className="text-sm text-gray-600">
                  This may take a few minutes depending on your dataset size.
                </p>
              </div>
            )}

            {trainingResult && (
              <div className="space-y-4">
                {trainingResult.error ? (
                  <div className="flex items-start space-x-3 p-4 bg-red-50 rounded-lg">
                    <AlertCircle className="text-red-500 mt-0.5" size={20} />
                    <div>
                      <h3 className="font-medium text-red-900">Training Failed</h3>
                      <p className="text-sm text-red-700 mt-1">{trainingResult.error}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start space-x-3 p-4 bg-green-50 rounded-lg">
                    <CheckCircle className="text-green-500 mt-0.5" size={20} />
                    <div>
                      <h3 className="font-medium text-green-900">Training Completed Successfully!</h3>
                      <div className="text-sm text-green-700 mt-2 space-y-1">
                        <p>• Samples trained: {trainingResult.samples_trained || 'N/A'}</p>
                        <p>• Model accuracy: {trainingResult.accuracy || 'N/A'}%</p>
                        <p>• Features extracted: {trainingResult.features_extracted || 'N/A'}</p>
                        <p className="mt-2 font-medium">Your custom model is now active and will be used for predictions!</p>
                      </div>
                    </div>
                  </div>
                )}

                <Button 
                  className="w-full"
                  onClick={onClose}
                  data-testid="button-close-after-training"
                >
                  Close
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}