import { Brain } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-3 mb-4">
              <div className="bg-primary text-white p-2 rounded-lg">
                <Brain size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">ResumeAI</h3>
                <p className="text-sm text-gray-500">Smart Resume Analysis</p>
              </div>
            </div>
            <p className="text-gray-600 mb-4">
              Powered by machine learning, our platform helps job seekers optimize their resumes 
              and provides recruiters with intelligent screening insights.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="text-gray-400 hover:text-primary transition-colors" data-testid="link-twitter">
                <i className="fab fa-twitter text-xl"></i>
              </a>
              <a href="#" className="text-gray-400 hover:text-primary transition-colors" data-testid="link-linkedin">
                <i className="fab fa-linkedin text-xl"></i>
              </a>
              <a href="#" className="text-gray-400 hover:text-primary transition-colors" data-testid="link-github">
                <i className="fab fa-github text-xl"></i>
              </a>
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-gray-900 mb-4">Features</h4>
            <ul className="space-y-2 text-gray-600">
              <li><a href="#" className="hover:text-primary transition-colors" data-testid="link-resume-analysis">Resume Analysis</a></li>
              <li><a href="#" className="hover:text-primary transition-colors" data-testid="link-ai-predictions">AI Predictions</a></li>
              <li><a href="#" className="hover:text-primary transition-colors" data-testid="link-skills-matching">Skills Matching</a></li>
              <li><a href="#" className="hover:text-primary transition-colors" data-testid="link-improvement-tips">Improvement Tips</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-gray-900 mb-4">Support</h4>
            <ul className="space-y-2 text-gray-600">
              <li><a href="#" className="hover:text-primary transition-colors" data-testid="link-documentation">Documentation</a></li>
              <li><a href="#" className="hover:text-primary transition-colors" data-testid="link-api-reference">API Reference</a></li>
              <li><a href="#" className="hover:text-primary transition-colors" data-testid="link-contact">Contact Us</a></li>
              <li><a href="#" className="hover:text-primary transition-colors" data-testid="link-privacy">Privacy Policy</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-200 mt-8 pt-8 text-center text-gray-500 text-sm">
          <p>&copy; 2024 ResumeAI. All rights reserved. Built with React and scikit-learn.</p>
        </div>
      </div>
    </footer>
  );
}
