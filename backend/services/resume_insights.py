"""
Resume Insights Engine
Reframes resume analysis as communication assessment
Focuses on what the resume communicates, fails to communicate, and recruiter inferences
"""

import re
import logging
from typing import Dict, List, Optional
from datetime import datetime

logger = logging.getLogger(__name__)


class ResumeInsightsEngine:
    """
    Analyzes resumes from a communication perspective rather than scoring.
    Provides insights into what recruiters will likely perceive.
    """
    
    def __init__(self):
        # Key resume sections recruiters look for
        self.expected_sections = {
            'contact': ['email', '@', 'phone', 'linkedin', 'github'],
            'summary': ['summary', 'profile', 'objective', 'about me'],
            'experience': ['experience', 'work history', 'employment', 'professional experience'],
            'education': ['education', 'academic', 'degree', 'university', 'college'],
            'skills': ['skills', 'technical skills', 'competencies', 'technologies']
        }
        
        # Action verbs that demonstrate impact
        self.impact_verbs = [
            'achieved', 'improved', 'increased', 'decreased', 'led', 'managed',
            'developed', 'created', 'implemented', 'launched', 'optimized',
            'reduced', 'saved', 'generated', 'built', 'designed', 'delivered'
        ]
    
    def analyze_resume_communication(
        self,
        raw_text: str,
        analysis_data: Dict
    ) -> Dict:
        """
        Analyze what a resume communicates and fails to communicate.
        
        Returns:
        - clearly_communicates: What's well-articulated
        - unclear_or_missing: What's vague or absent
        - recruiter_impressions: Likely recruiter takeaways
        - communication_strengths: Areas of strong presentation
        - improvement_areas: Areas needing clarity
        """
        
        text_lower = raw_text.lower()
        
        # Analyze what's clearly communicated
        clear_communication = self._analyze_clear_communication(text_lower, analysis_data)
        
        # Analyze what's missing or unclear
        unclear_areas = self._analyze_unclear_areas(text_lower, analysis_data)
        
        # Generate recruiter impressions
        recruiter_impressions = self._generate_recruiter_impressions(
            clear_communication,
            unclear_areas,
            analysis_data
        )
        
        # Identify strengths and improvement areas
        strengths = self._identify_communication_strengths(text_lower, analysis_data)
        improvements = self._identify_improvement_areas(unclear_areas, analysis_data)
        
        return {
            'clearly_communicates': clear_communication,
            'unclear_or_missing': unclear_areas,
            'recruiter_impressions': recruiter_impressions,
            'communication_strengths': strengths,
            'improvement_areas': improvements,
            'overall_assessment': self._generate_overall_assessment(
                clear_communication,
                unclear_areas
            )
        }
    
    def _analyze_clear_communication(self, text_lower: str, analysis_data: Dict) -> List[Dict]:
        """Identify what the resume clearly communicates"""
        
        communications = []
        
        # Technical skills presence
        tech_skills = analysis_data.get('technical_skills', [])
        if tech_skills:
            communications.append({
                'area': 'Technical Expertise',
                'message': f"Proficiency in {len(tech_skills)} technical skills including {', '.join(tech_skills[:5])}",
                'confidence': 'high' if len(tech_skills) >= 5 else 'moderate',
                'evidence': 'Skills explicitly listed in resume'
            })
        
        # Experience level
        years = analysis_data.get('years_of_experience', 0)
        if years:
            level = 'senior' if years >= 5 else 'mid-level' if years >= 2 else 'entry-level'
            communications.append({
                'area': 'Experience Level',
                'message': f"Approximately {years} years of professional experience, suggesting {level} positioning",
                'confidence': 'moderate',
                'evidence': 'Inferred from work history timeline'
            })
        
        # Education
        education = analysis_data.get('education', [])
        if education:
            communications.append({
                'area': 'Educational Background',
                'message': f"Formal education: {education[0].get('degree', 'Degree')} from {education[0].get('institution', 'Institution')}",
                'confidence': 'high',
                'evidence': 'Education section present'
            })
        
        # Certifications
        certs = analysis_data.get('certifications', [])
        if certs:
            communications.append({
                'area': 'Professional Certifications',
                'message': f"Validated expertise through {len(certs)} certification(s)",
                'confidence': 'high',
                'evidence': 'Certifications explicitly listed'
            })
        
        # Domain expertise
        domains = analysis_data.get('domain_expertise', [])
        if domains:
            communications.append({
                'area': 'Domain Knowledge',
                'message': f"Industry experience in {', '.join(domains[:3])}",
                'confidence': 'moderate',
                'evidence': 'Inferred from experience descriptions'
            })
        
        # Check for quantified achievements
        has_metrics = bool(re.search(r'\d+[%$]|\$[\d,]+|\d+\s*(million|k|users|customers|projects)', text_lower))
        if has_metrics:
            communications.append({
                'area': 'Quantified Impact',
                'message': 'Resume includes measurable achievements with specific metrics',
                'confidence': 'high',
                'evidence': 'Numerical data present in descriptions'
            })
        
        return communications
    
    def _analyze_unclear_areas(self, text_lower: str, analysis_data: Dict) -> List[Dict]:
        """Identify what's missing or poorly communicated"""
        
        unclear = []
        
        # Check for missing sections
        for section, keywords in self.expected_sections.items():
            if not any(kw in text_lower for kw in keywords):
                unclear.append({
                    'area': section.title(),
                    'issue': f"'{section.title()}' section not clearly identified",
                    'impact': 'Recruiters may struggle to find expected information',
                    'suggestion': f"Add a clear '{section.title()}' section header"
                })
        
        # Check for vague descriptions
        if not any(verb in text_lower for verb in self.impact_verbs):
            unclear.append({
                'area': 'Achievement Language',
                'issue': 'Limited use of action verbs and impact statements',
                'impact': 'Experience may appear passive or unclear',
                'suggestion': 'Start bullet points with action verbs like "Led," "Developed," "Achieved"'
            })
        
        # Check for missing metrics
        if not re.search(r'\d+[%$]|\$[\d,]+', text_lower):
            unclear.append({
                'area': 'Quantified Results',
                'issue': 'No quantifiable achievements or metrics found',
                'impact': 'Difficult to assess the scale and impact of contributions',
                'suggestion': 'Add specific numbers, percentages, or dollar amounts to achievements'
            })
        
        # Check for career progression clarity
        years = analysis_data.get('years_of_experience', 0)
        tech_skills = analysis_data.get('technical_skills', [])
        if years and years > 3 and len(tech_skills) < 5:
            unclear.append({
                'area': 'Skill Breadth',
                'issue': 'Limited skills listed relative to experience level',
                'impact': 'May underrepresent actual capabilities',
                'suggestion': 'Expand technical skills section to reflect full expertise'
            })
        
        # Check resume length indicators
        word_count = len(text_lower.split())
        if word_count < 200:
            unclear.append({
                'area': 'Content Depth',
                'issue': 'Resume content appears brief',
                'impact': 'May not provide enough detail for evaluation',
                'suggestion': 'Expand descriptions with specific accomplishments and responsibilities'
            })
        elif word_count > 1200:
            unclear.append({
                'area': 'Content Focus',
                'issue': 'Resume may be too lengthy for quick review',
                'impact': 'Key information might be overlooked',
                'suggestion': 'Focus on most relevant and recent experience'
            })
        
        return unclear
    
    def _generate_recruiter_impressions(
        self,
        clear_items: List[Dict],
        unclear_items: List[Dict],
        analysis_data: Dict
    ) -> Dict:
        """Generate likely recruiter impressions"""
        
        positive_impressions = []
        concerns = []
        
        # Based on clear communication
        for item in clear_items:
            if item['confidence'] == 'high':
                positive_impressions.append(item['message'])
        
        # Based on unclear areas
        for item in unclear_items:
            concerns.append(item['impact'])
        
        # Overall impression
        clear_count = len([c for c in clear_items if c['confidence'] == 'high'])
        unclear_count = len(unclear_items)
        
        if clear_count > unclear_count:
            overall = "Generally positive - resume effectively communicates key qualifications"
        elif clear_count == unclear_count:
            overall = "Mixed - some areas well-presented but improvements would strengthen impact"
        else:
            overall = "Needs refinement - key information may be difficult to extract quickly"
        
        return {
            'likely_positive_impressions': positive_impressions[:5],
            'potential_concerns': concerns[:5],
            'overall_impression': overall,
            'scan_time_estimate': '6-10 seconds initial scan' if clear_count > 3 else '10-15 seconds initial scan'
        }
    
    def _identify_communication_strengths(self, text_lower: str, analysis_data: Dict) -> List[str]:
        """Identify areas where resume communicates well"""
        
        strengths = []
        
        if analysis_data.get('technical_skills'):
            strengths.append("Technical skills clearly enumerated")
        
        if analysis_data.get('education'):
            strengths.append("Educational background present")
        
        if analysis_data.get('certifications'):
            strengths.append("Professional certifications highlighted")
        
        if any(verb in text_lower for verb in self.impact_verbs[:5]):
            strengths.append("Uses action-oriented language")
        
        if re.search(r'\d+[%$]', text_lower):
            strengths.append("Includes quantified achievements")
        
        # Check for professional formatting indicators
        if any(section in text_lower for section in ['experience', 'education', 'skills']):
            strengths.append("Standard section structure detected")
        
        return strengths
    
    def _identify_improvement_areas(self, unclear_items: List[Dict], analysis_data: Dict) -> List[Dict]:
        """Prioritize improvement recommendations"""
        
        improvements = []
        
        for item in unclear_items:
            priority = 'high' if item['area'] in ['Experience', 'Skills', 'Quantified Results'] else 'medium'
            improvements.append({
                'area': item['area'],
                'current_state': item['issue'],
                'recommendation': item['suggestion'],
                'priority': priority,
                'expected_impact': item['impact']
            })
        
        # Sort by priority
        priority_order = {'high': 0, 'medium': 1, 'low': 2}
        improvements.sort(key=lambda x: priority_order.get(x['priority'], 2))
        
        return improvements[:7]  # Return top 7 improvements
    
    def _generate_overall_assessment(
        self,
        clear_items: List[Dict],
        unclear_items: List[Dict]
    ) -> Dict:
        """Generate overall communication assessment"""
        
        high_confidence_count = len([c for c in clear_items if c['confidence'] == 'high'])
        total_issues = len(unclear_items)
        
        # Calculate communication effectiveness
        if high_confidence_count >= 4 and total_issues <= 2:
            effectiveness = "Highly Effective"
            summary = "Resume communicates qualifications clearly and professionally."
        elif high_confidence_count >= 2:
            effectiveness = "Moderately Effective"
            summary = "Key qualifications are communicated, with room for enhanced clarity."
        else:
            effectiveness = "Needs Improvement"
            summary = "Consider restructuring to better highlight key qualifications."
        
        return {
            'effectiveness': effectiveness,
            'summary': summary,
            'clear_elements_count': len(clear_items),
            'areas_needing_attention': total_issues
        }


# Singleton instance
resume_insights = ResumeInsightsEngine()
