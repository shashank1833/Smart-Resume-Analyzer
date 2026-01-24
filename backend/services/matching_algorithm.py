"""
Advanced Job Matching Algorithm
Role-weighted scoring, context-aware keyword extraction, soft-skill evaluation
"""

import re
import logging
from typing import Dict, List, Set, Tuple
from collections import Counter

logger = logging.getLogger(__name__)

class AdvancedJobMatcher:
    """Advanced job matching with role-weighted scoring"""
    
    def __init__(self):
        # Role weight categories
        self.role_weights = {
            'mandatory_skills': 0.40,      # 40% weight
            'preferred_skills': 0.20,      # 20% weight
            'experience_level': 0.15,      # 15% weight
            'soft_skills': 0.10,           # 10% weight
            'domain_expertise': 0.10,      # 10% weight
            'certifications': 0.05         # 5% weight
        }
        
        # Soft skills keywords
        self.soft_skills_keywords = {
            'leadership': ['lead', 'manage', 'mentor', 'coach', 'supervise', 'direct', 'coordinate'],
            'communication': ['present', 'communicate', 'collaborate', 'negotiate', 'liaise'],
            'problem_solving': ['solve', 'analyze', 'troubleshoot', 'debug', 'optimize', 'improve'],
            'teamwork': ['team', 'collaborate', 'cooperate', 'group', 'collective'],
            'adaptability': ['adapt', 'flexible', 'versatile', 'agile', 'dynamic'],
            'initiative': ['initiative', 'proactive', 'self-starter', 'independent', 'autonomous']
        }
        
        # Experience level indicators
        self.experience_levels = {
            'entry': ['junior', 'entry', 'associate', 'graduate', '0-2 years', '1-2 years'],
            'mid': ['mid', 'intermediate', '2-5 years', '3-5 years', '3-7 years'],
            'senior': ['senior', 'lead', 'principal', '5+ years', '5-10 years', '7+ years'],
            'expert': ['staff', 'principal', 'architect', 'director', '10+ years', 'expert']
        }
    
    def calculate_role_weighted_score(
        self,
        resume_analysis: Dict,
        job_data: Dict,
        resume_text: str
    ) -> Dict:
        """
        Calculate comprehensive role-weighted match score
        
        Returns:
            - overall_score: 0-100
            - breakdown: scores for each category
            - recommendations: actionable advice
        """
        
        # Extract job requirements
        job_skills = self._extract_job_skills(job_data)
        job_description = job_data.get('job_description', '')
        
        # Calculate individual scores
        scores = {}
        
        # 1. Mandatory Skills Match (40%)
        scores['mandatory_skills'] = self._score_mandatory_skills(
            resume_analysis,
            job_skills['mandatory']
        )
        
        # 2. Preferred Skills Match (20%)
        scores['preferred_skills'] = self._score_preferred_skills(
            resume_analysis,
            job_skills['preferred']
        )
        
        # 3. Experience Level Match (15%)
        scores['experience_level'] = self._score_experience_level(
            resume_analysis,
            job_description
        )
        
        # 4. Soft Skills Match (10%)
        scores['soft_skills'] = self._score_soft_skills(
            resume_analysis,
            resume_text,
            job_description
        )
        
        # 5. Domain Expertise Match (10%)
        scores['domain_expertise'] = self._score_domain_expertise(
            resume_analysis,
            job_description
        )
        
        # 6. Certifications Match (5%)
        scores['certifications'] = self._score_certifications(
            resume_analysis,
            job_description
        )
        
        # Calculate weighted overall score
        overall_score = sum(
            scores[category] * self.role_weights[category]
            for category in scores
        )
        
        # Generate recommendations
        recommendations = self._generate_recommendations(scores, job_skills, resume_analysis)
        
        # Identify critical gaps
        critical_gaps = self._identify_critical_gaps(
            resume_analysis,
            job_skills['mandatory'],
            job_skills['preferred']
        )
        
        return {
            'overall_score': round(overall_score, 1),
            'breakdown': {k: round(v, 1) for k, v in scores.items()},
            'recommendations': recommendations,
            'critical_gaps': critical_gaps,
            'skill_analysis': job_skills
        }
    
    def _extract_job_skills(self, job_data: Dict) -> Dict:
        """Extract and categorize job skills"""
        job_desc = job_data.get('job_description', '').lower()
        explicit_skills = [s.lower() for s in job_data.get('job_required_skills', [])]
        
        # Context-aware keyword extraction
        mandatory_keywords = ['required', 'must have', 'mandatory', 'essential']
        preferred_keywords = ['preferred', 'nice to have', 'bonus', 'plus']
        
        mandatory_skills = set(explicit_skills)
        preferred_skills = set()
        
        # Extract skills based on context
        sentences = job_desc.split('.')
        for sentence in sentences:
            sentence_lower = sentence.lower()
            
            # Check if sentence contains mandatory indicators
            is_mandatory = any(kw in sentence_lower for kw in mandatory_keywords)
            is_preferred = any(kw in sentence_lower for kw in preferred_keywords)
            
            # Extract potential skills from sentence
            words = re.findall(r'\b[a-z]+\b', sentence_lower)
            
            if is_mandatory:
                mandatory_skills.update(w for w in words if len(w) > 3)
            elif is_preferred:
                preferred_skills.update(w for w in words if len(w) > 3)
        
        return {
            'mandatory': list(mandatory_skills),
            'preferred': list(preferred_skills)
        }
    
    def _score_mandatory_skills(self, resume_analysis: Dict, mandatory_skills: List[str]) -> float:
        """Score mandatory skills match (0-100)"""
        if not mandatory_skills:
            return 90  # No specific requirements = high score
        
        resume_skills = set()
        resume_skills.update(s.lower() for s in resume_analysis.get('technical_skills', []))
        resume_skills.update(s.lower() for s in resume_analysis.get('tools_and_frameworks', []))
        
        # Count matches
        matched = sum(1 for skill in mandatory_skills if any(skill in rs for rs in resume_skills))
        
        score = (matched / len(mandatory_skills)) * 100
        return score
    
    def _score_preferred_skills(self, resume_analysis: Dict, preferred_skills: List[str]) -> float:
        """Score preferred skills match (0-100)"""
        if not preferred_skills:
            return 100  # No preferences = full score
        
        resume_skills = set()
        resume_skills.update(s.lower() for s in resume_analysis.get('technical_skills', []))
        resume_skills.update(s.lower() for s in resume_analysis.get('tools_and_frameworks', []))
        
        matched = sum(1 for skill in preferred_skills if any(skill in rs for rs in resume_skills))
        
        score = (matched / len(preferred_skills)) * 100
        return score
    
    def _score_experience_level(self, resume_analysis: Dict, job_description: str) -> float:
        """Score experience level match (0-100)"""
        resume_exp = resume_analysis.get('years_of_experience', 0)
        
        job_desc_lower = job_description.lower()
        
        # Determine required experience level
        required_level = 'mid'  # default
        for level, keywords in self.experience_levels.items():
            if any(kw in job_desc_lower for kw in keywords):
                required_level = level
                break
        
        # Score based on match
        level_ranges = {
            'entry': (0, 2),
            'mid': (2, 5),
            'senior': (5, 10),
            'expert': (10, 100)
        }
        
        req_min, req_max = level_ranges[required_level]
        
        if req_min <= resume_exp <= req_max:
            return 100
        elif resume_exp < req_min:
            # Under-qualified
            gap = req_min - resume_exp
            return max(0, 100 - (gap * 20))
        else:
            # Over-qualified
            return 85  # Still good, just overqualified
    
    def _score_soft_skills(self, resume_analysis: Dict, resume_text: str, job_description: str) -> float:
        """Score soft skills match (0-100)"""
        resume_lower = resume_text.lower()
        job_lower = job_description.lower()
        
        # Extract soft skills from resume
        resume_soft_skills = set(resume_analysis.get('soft_skills', []))
        
        # Count soft skill keyword matches
        matches = 0
        total_checks = 0
        
        for skill_category, keywords in self.soft_skills_keywords.items():
            job_requires = any(kw in job_lower for kw in keywords)
            if job_requires:
                total_checks += 1
                resume_has = any(kw in resume_lower for kw in keywords)
                if resume_has or skill_category.lower() in [s.lower() for s in resume_soft_skills]:
                    matches += 1
        
        if total_checks == 0:
            return 80  # No specific soft skills required
        
        score = (matches / total_checks) * 100
        return score
    
    def _score_domain_expertise(self, resume_analysis: Dict, job_description: str) -> float:
        """Score domain expertise match (0-100)"""
        resume_domains = set(d.lower() for d in resume_analysis.get('domain_expertise', []))
        job_lower = job_description.lower()
        
        if not resume_domains:
            return 50  # Neutral if no domains listed
        
        # Check if any resume domains appear in job description
        matches = sum(1 for domain in resume_domains if domain in job_lower)
        
        if matches > 0:
            return min(100, matches * 33)  # Up to 3 domain matches = 100
        
        return 40  # No matches but has some domain experience
    
    def _score_certifications(self, resume_analysis: Dict, job_description: str) -> float:
        """Score certifications match (0-100)"""
        certs = resume_analysis.get('certifications', [])
        
        if not certs:
            # Check if certifications are required
            job_lower = job_description.lower()
            if 'certification' in job_lower or 'certified' in job_lower:
                return 0  # Required but not present
            return 70  # Not required, not present = okay
        
        # Has certifications
        return 100
    
    def _generate_recommendations(
        self,
        scores: Dict,
        job_skills: Dict,
        resume_analysis: Dict
    ) -> List[str]:
        """Generate actionable recommendations based on scores"""
        recommendations = []
        
        # Check each category
        if scores['mandatory_skills'] < 60:
            recommendations.append(
                f"⚠️ CRITICAL: Missing key required skills. "
                f"Focus on: {', '.join(job_skills['mandatory'][:3])}"
            )
        elif scores['mandatory_skills'] < 80:
            recommendations.append(
                f"Strengthen your proficiency in: {', '.join(job_skills['mandatory'][:2])}"
            )
        
        if scores['experience_level'] < 70:
            exp = resume_analysis.get('years_of_experience', 0)
            recommendations.append(
                f"Experience mismatch detected. Consider highlighting your {exp} years "
                f"of relevant experience more prominently."
            )
        
        if scores['soft_skills'] < 60:
            recommendations.append(
                "Add more examples demonstrating soft skills like leadership, "
                "communication, and problem-solving."
            )
        
        if scores['certifications'] < 50:
            recommendations.append(
                "Consider obtaining relevant certifications mentioned in the job description."
            )
        
        # Add positive recommendations
        if scores['mandatory_skills'] >= 80:
            recommendations.append(
                "✅ Strong technical skills match! Highlight these in your application."
            )
        
        return recommendations
    
    def _identify_critical_gaps(
        self,
        resume_analysis: Dict,
        mandatory_skills: List[str],
        preferred_skills: List[str]
    ) -> List[Dict]:
        """Identify critical skill gaps with priority"""
        
        resume_skills = set()
        resume_skills.update(s.lower() for s in resume_analysis.get('technical_skills', []))
        resume_skills.update(s.lower() for s in resume_analysis.get('tools_and_frameworks', []))
        
        gaps = []
        
        # Check mandatory skills
        for skill in mandatory_skills:
            if not any(skill in rs for rs in resume_skills):
                gaps.append({
                    'skill': skill,
                    'priority': 'critical',
                    'reason': 'Required by employer',
                    'impact': 'May disqualify application if missing'
                })
        
        # Check preferred skills
        for skill in preferred_skills[:5]:  # Top 5 preferred
            if not any(skill in rs for rs in resume_skills):
                gaps.append({
                    'skill': skill,
                    'priority': 'recommended',
                    'reason': 'Preferred by employer',
                    'impact': 'Would strengthen your application'
                })
        
        return gaps[:10]  # Return top 10 gaps

# Global matcher instance
job_matcher = AdvancedJobMatcher()
