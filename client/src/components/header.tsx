import { Brain, User } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Header() {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-3">
            <div className="bg-primary text-white p-2 rounded-lg">
              <Brain size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">ResumeAI</h1>
              <p className="text-xs text-gray-500">Smart Resume Analysis</p>
            </div>
          </div>
          <nav className="hidden md:flex items-center space-x-6">
            <a href="#" className="text-gray-600 hover:text-primary transition-colors" data-testid="link-dashboard">
              Dashboard
            </a>
            <a href="#" className="text-gray-600 hover:text-primary transition-colors" data-testid="link-analytics">
              Analytics
            </a>
            <a href="#" className="text-gray-600 hover:text-primary transition-colors" data-testid="link-help">
              Help
            </a>
            <Button 
              className="bg-primary text-white hover:bg-blue-700"
              data-testid="button-profile"
            >
              <User className="mr-2" size={16} />
              Profile
            </Button>
          </nav>
        </div>
      </div>
    </header>
  );
}
