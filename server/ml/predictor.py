import sys
import json
import re
import pickle
import os
from typing import Dict, List, Any
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Common skills keywords for analysis
TECH_SKILLS = [
    'javascript', 'python', 'java', 'react', 'angular', 'vue', 'node.js', 'express',
    'django', 'flask', 'spring', 'sql', 'mongodb', 'postgresql', 'mysql', 'redis',
    'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'git', 'jenkins', 'ci/cd',
    'html', 'css', 'bootstrap', 'tailwind', 'sass', 'webpack', 'typescript',
    'graphql', 'rest', 'api', 'microservices', 'agile', 'scrum', 'devops'
]

SOFT_SKILLS = [
    'leadership', 'communication', 'teamwork', 'problem solving', 'analytical',
    'project management', 'collaboration', 'time management', 'adaptability',
    'critical thinking', 'creativity', 'presentation', 'mentoring'
]

def extract_skills(text: str) -> Dict[str, List[str]]:
    """Extract technical and soft skills from text."""
    text_lower = text.lower()
    
    found_tech_skills = [skill for skill in TECH_SKILLS if skill in text_lower]
    found_soft_skills = [skill for skill in SOFT_SKILLS if skill in text_lower]
    
    return {
        'technical': found_tech_skills,
        'soft': found_soft_skills
    }

def extract_experience_years(text: str) -> int:
    """Extract years of experience from resume text."""
    # Look for patterns like "5 years", "3+ years", etc.
    patterns = [
        r'(\d+)\+?\s*years?\s*(?:of\s*)?(?:experience|exp)',
        r'(\d+)\+?\s*yrs?\s*(?:of\s*)?(?:experience|exp)',
        r'experience\s*:?\s*(\d+)\+?\s*years?',
        r'(\d+)\+?\s*years?\s*in\s*(?:software|development|programming)'
    ]
    
    text_lower = text.lower()
    for pattern in patterns:
        matches = re.findall(pattern, text_lower)
        if matches:
            return int(matches[0])
    
    return 0

def extract_education_level(text: str) -> str:
    """Extract education level from resume text."""
    text_lower = text.lower()
    
    if any(degree in text_lower for degree in ['phd', 'doctorate', 'ph.d']):
        return 'PhD'
    elif any(degree in text_lower for degree in ['master', 'msc', 'mba', 'ms']):
        return 'Master\'s'
    elif any(degree in text_lower for degree in ['bachelor', 'bsc', 'ba', 'bs']):
        return 'Bachelor\'s'
    elif any(degree in text_lower for degree in ['associate', 'diploma']):
        return 'Associate/Diploma'
    else:
        return 'Not specified'

def extract_certifications(text: str) -> List[str]:
    """Extract certifications from resume text."""
    text_lower = text.lower()
    
    cert_keywords = [
        'aws', 'azure', 'gcp', 'cisco', 'microsoft', 'oracle', 'pmp',
        'scrum master', 'certified', 'certification'
    ]
    
    found_certs = [cert for cert in cert_keywords if cert in text_lower]
    return found_certs

def calculate_skills_match(resume_skills: Dict[str, List[str]], job_description: str) -> List[Dict[str, Any]]:
    """Calculate skills matching between resume and job description."""
    job_lower = job_description.lower()
    job_skills = extract_skills(job_description)
    
    skills_analysis = []
    all_job_skills = job_skills['technical'] + job_skills['soft']
    all_resume_skills = resume_skills['technical'] + resume_skills['soft']
    
    # Analyze skills mentioned in job description
    for skill in all_job_skills:
        if skill in all_resume_skills:
            match_status = 'match'
            match_percentage = 100
        elif any(s in skill or skill in s for s in all_resume_skills):
            match_status = 'partial'
            match_percentage = 60
        else:
            match_status = 'missing'
            match_percentage = 0
            
        skills_analysis.append({
            'skillName': skill.title(),
            'matchStatus': match_status,
            'matchPercentage': match_percentage
        })
    
    # Add resume skills not in job description (bonus skills)
    for skill in all_resume_skills:
        if skill not in all_job_skills:
            skills_analysis.append({
                'skillName': skill.title(),
                'matchStatus': 'bonus',
                'matchPercentage': 80
            })
    
    return skills_analysis[:10]  # Limit to top 10 skills

def generate_recommendations(resume_skills: Dict[str, List[str]], job_skills: Dict[str, List[str]], 
                           experience_years: int, education: str) -> List[Dict[str, Any]]:
    """Generate improvement recommendations."""
    recommendations = []
    
    missing_tech_skills = [skill for skill in job_skills['technical'] 
                          if skill not in resume_skills['technical']]
    missing_soft_skills = [skill for skill in job_skills['soft'] 
                          if skill not in resume_skills['soft']]
    
    # High priority recommendations for missing technical skills
    for skill in missing_tech_skills[:3]:
        recommendations.append({
            'title': f'Add {skill.title()} Skills',
            'description': f'This skill is mentioned in the job requirements but missing from your resume.',
            'priority': 'high',
            'category': 'technical'
        })
    
    # Medium priority for soft skills
    for skill in missing_soft_skills[:2]:
        recommendations.append({
            'title': f'Highlight {skill.title()}',
            'description': f'Emphasize your {skill} experience with specific examples.',
            'priority': 'medium',
            'category': 'soft_skills'
        })
    
    # General recommendations
    if experience_years < 3:
        recommendations.append({
            'title': 'Highlight Projects',
            'description': 'Showcase personal projects and internships to demonstrate your skills.',
            'priority': 'medium',
            'category': 'experience'
        })
    
    recommendations.append({
        'title': 'Quantify Achievements',
        'description': 'Add specific metrics and numbers to showcase your impact and results.',
        'priority': 'medium',
        'category': 'format'
    })
    
    if education == 'Not specified':
        recommendations.append({
            'title': 'Add Education Details',
            'description': 'Include your educational background and relevant coursework.',
            'priority': 'low',
            'category': 'education'
        })
    
    return recommendations[:6]  # Limit to top 6 recommendations

def predict_hiring_decision(resume_content: str, job_title: str, job_description: str) -> Dict[str, Any]:
    """Main prediction function using rule-based approach."""
    
    # Extract features
    resume_skills = extract_skills(resume_content)
    job_skills = extract_skills(job_description)
    experience_years = extract_experience_years(resume_content)
    education = extract_education_level(resume_content)
    certifications = extract_certifications(resume_content)
    
    # Calculate text similarity
    vectorizer = TfidfVectorizer(stop_words='english', max_features=1000)
    try:
        tfidf_matrix = vectorizer.fit_transform([resume_content, job_description])
        similarity_score = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
    except:
        similarity_score = 0.5
    
    # Calculate matching scores
    total_job_skills = len(job_skills['technical']) + len(job_skills['soft'])
    total_resume_skills = len(resume_skills['technical']) + len(resume_skills['soft'])
    
    if total_job_skills > 0:
        matched_tech = len(set(job_skills['technical']).intersection(set(resume_skills['technical'])))
        matched_soft = len(set(job_skills['soft']).intersection(set(resume_skills['soft'])))
        skills_match_score = (matched_tech + matched_soft) / total_job_skills
    else:
        skills_match_score = 0.5
    
    # Experience score
    if 'senior' in job_title.lower() or 'lead' in job_title.lower():
        required_experience = 5
    elif 'junior' in job_title.lower():
        required_experience = 1
    else:
        required_experience = 3
    
    experience_score = min(experience_years / required_experience, 1.0)
    
    # Education score
    education_score = 0.8 if education in ['Bachelor\'s', 'Master\'s', 'PhD'] else 0.6
    
    # Certification bonus
    cert_bonus = 0.1 if certifications else 0
    
    # Final score calculation
    final_score = (
        similarity_score * 0.3 +
        skills_match_score * 0.4 +
        experience_score * 0.2 +
        education_score * 0.1 +
        cert_bonus
    )
    
    # Prediction based on score
    prediction = "selected" if final_score >= 0.6 else "rejected"
    confidence = min(final_score * 100, 95)  # Cap at 95%
    overall_rating = min(final_score * 10, 10)
    
    # Generate detailed analysis
    skills_analysis = calculate_skills_match(resume_skills, job_description)
    recommendations = generate_recommendations(resume_skills, job_skills, experience_years, education)
    
    return {
        'prediction': prediction,
        'confidence': confidence,
        'overallRating': round(overall_rating, 1),
        'skillsAnalysis': skills_analysis,
        'recommendations': recommendations,
        'experienceLevel': f'{experience_years} years' if experience_years > 0 else 'Not specified',
        'education': education,
        'certifications': ', '.join(certifications) if certifications else 'None specified'
    }

def predict_with_trained_model(resume_content: str, job_title: str, job_description: str) -> Dict[str, Any]:
    """Use trained ML model for prediction if available."""
    try:
        model_dir = 'server/ml/models'
        
        # Load trained model and vectorizer
        with open(f'{model_dir}/model.pkl', 'rb') as f:
            model = pickle.load(f)
        
        with open(f'{model_dir}/vectorizer.pkl', 'rb') as f:
            vectorizer = pickle.load(f)
        
        # Vectorize the resume content
        resume_vector = vectorizer.transform([resume_content])
        
        # Make prediction
        prediction_prob = model.predict_proba(resume_vector)[0]
        prediction = model.predict(resume_vector)[0]
        
        # Get confidence (probability of predicted class)
        confidence = prediction_prob[prediction] * 100
        
        # Determine prediction label
        prediction_label = "selected" if prediction == 1 else "rejected"
        
        # Still use rule-based analysis for skills and recommendations
        rule_based_result = predict_hiring_decision(resume_content, job_title, job_description)
        
        # Combine results
        return {
            'prediction': prediction_label,
            'confidence': round(confidence, 1),
            'overallRating': round(confidence / 10, 1),  # Convert to 1-10 scale
            'skillsAnalysis': rule_based_result['skillsAnalysis'],
            'recommendations': rule_based_result['recommendations'],
            'experienceLevel': rule_based_result['experienceLevel'],
            'education': rule_based_result['education'],
            'certifications': rule_based_result['certifications'],
            'model_type': 'trained'
        }
        
    except Exception as e:
        print(f"Error using trained model: {e}", file=sys.stderr)
        # Fall back to rule-based approach
        result = predict_hiring_decision(resume_content, job_title, job_description)
        result['model_type'] = 'rule_based_fallback'
        return result

def main():
    try:
        # Read input from stdin
        input_data = sys.stdin.read()
        data = json.loads(input_data)
        
        resume_content = data['resume_content']
        job_title = data['job_title']
        job_description = data['job_description']
        use_trained_model = data.get('use_trained_model', False)
        
        # Perform analysis
        if use_trained_model:
            result = predict_with_trained_model(resume_content, job_title, job_description)
        else:
            result = predict_hiring_decision(resume_content, job_title, job_description)
            result['model_type'] = 'rule_based'
        
        # Output result as JSON
        print(json.dumps(result))
        
    except Exception as e:
        print(json.dumps({'error': str(e)}), file=sys.stderr)
        sys.exit(1)

if __name__ == '__main__':
    main()
