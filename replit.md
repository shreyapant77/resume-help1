# Overview

This is a full-stack resume analysis application called ResumeAI that uses machine learning to evaluate resumes against job descriptions. The application provides AI-powered predictions, skills analysis, improvement recommendations, and personalized cover letter generation for job seekers and recruiters.

The system allows users to upload resumes (PDF, DOC, DOCX, TXT), input job descriptions, and receive detailed analysis including hiring predictions, skills matching, personalized recommendations for resume improvement, and AI-generated cover letters tailored to specific companies and positions.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

**Framework**: React with TypeScript using Vite as the build tool and development server.

**UI Components**: Built with shadcn/ui components library providing a comprehensive set of accessible, customizable components based on Radix UI primitives.

**Styling**: Tailwind CSS with custom design tokens and CSS variables for theming. Uses a neutral color scheme with primary, secondary, and accent colors defined in CSS custom properties.

**State Management**: React Query (@tanstack/react-query) for server state management, providing caching, background updates, and optimistic updates.

**Routing**: Wouter for lightweight client-side routing.

**Form Handling**: React Hook Form with Zod validation for type-safe form handling and validation.

## Backend Architecture

**Runtime**: Node.js with Express.js framework for REST API endpoints.

**Language**: TypeScript with ES modules for modern JavaScript features and type safety.

**File Upload**: Multer middleware for handling multipart/form-data file uploads with size limits (10MB) and MIME type validation.

**Machine Learning**: Python scripts integrated via child processes for resume analysis, using scikit-learn for classification and feature extraction.

**API Design**: RESTful endpoints with structured error handling and request/response logging middleware.

**Cover Letter Generation**: Local rule-based intelligent cover letter generator that creates personalized letters using resume analysis data, skills matching results, and job requirements. Includes company-specific customization and professional formatting.

## Data Storage Solutions

**ORM**: Drizzle ORM with PostgreSQL dialect for type-safe database operations and schema management.

**Database**: PostgreSQL configured for use with Neon Database serverless infrastructure.

**Schema Design**: Three main entities:
- Resumes: Store resume content, job details, and AI predictions
- Skills Analysis: Track skill matching results with percentages
- Recommendations: Store improvement suggestions with priority levels

**In-Memory Storage**: Fallback memory storage implementation for development and testing.

## Authentication and Authorization

Currently implements basic session-based storage without authentication. The architecture supports adding authentication middleware through the connect-pg-simple session store integration.

## External Dependencies

**Database Services**: 
- Neon Database (@neondatabase/serverless) for serverless PostgreSQL hosting
- Connection pooling and serverless-optimized database connections

**Machine Learning Libraries** (Python):
- scikit-learn for classification algorithms and feature extraction
- pandas and numpy for data processing
- TF-IDF vectorization for text analysis

**File Processing**:
- Multer for file upload handling
- Support for PDF, DOC, DOCX, and TXT file formats
- File validation and size limiting

**UI Component Libraries**:
- Radix UI primitives for accessible component foundations
- Lucide React for consistent iconography
- Embla Carousel for interactive components

**Development Tools**:
- Replit integration with specialized plugins for development environment
- ESBuild for server-side bundling
- PostCSS with Autoprefixer for CSS processing

**Validation and Type Safety**:
- Zod for runtime type validation and schema definition
- drizzle-zod integration for database schema validation
- TypeScript for compile-time type checking

The application follows a modern full-stack architecture with clear separation between frontend UI, backend API, and data storage layers, designed for scalability and maintainability.