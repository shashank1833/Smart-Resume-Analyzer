"""
Job Alignment Engine
Provides transparent, explanatory analysis of resume-job alignment
Replaces ATS scoring with defensible, insight-driven evaluation
"""

import re
import logging
from typing import Dict, List, Optional, Tuple
from enum import Enum

logger = logging.getLogger(__name__)


class ConfidenceLevel(str, Enum):
    HIGH = "high"
    MODERATE = "moderate"
    LOW = "low"


class SkillMatchType(str, Enum):
    MATCHED = "matched"
    PARTIAL = "partial"
    MISSING = "missing"


class ExperienceSignal(str, Enum):
    STRONG = "strongly_supported"
    MODERATE = "moderately_supported"
    WEAK = "weakly_supported"
    VAGUE = "vague_or_unclear"


class AlignmentEngine:
    """
    Generates transparent, explanatory analysis of resume-job alignment.
    Focuses on defensible insights rather than arbitrary scores.
    """
    
    def __init__(self):
        # Experience level indicators for context
        self.experience_indicators = {
            'entry': ['junior', 'entry', 'associate', 'graduate', 'intern', 'trainee'],
            'mid': ['mid-level', 'intermediate', '3-5 years', '2-5 years'],
            'senior': ['senior', 'lead', 'principal', '5+ years', '7+ years'],
            'expert': ['staff', 'architect', 'director', '10+ years', 'expert']
        }
        
        # Soft skills categories for detection
        self.soft_skill_patterns = {
            'leadership': ['lead', 'manage', 'mentor', 'direct', 'supervise', 'coordinate', 'oversee'],
            'communication': ['communicate', 'present', 'collaborate', 'negotiate', 'articulate'],
            'problem_solving': ['solve', 'analyze', 'troubleshoot', 'debug', 'optimize', 'improve'],
            'teamwork': ['team', 'collaborate', 'cross-functional', 'stakeholder'],
            'initiative': ['initiative', 'proactive', 'self-starter', 'independent', 'autonomous']
        }
    
    def analyze_alignment(
        self,
        resume_analysis: Dict,
        job_data: Dict,
        resume_text: str
    ) -> Dict:
        """
        Generate comprehensive alignment analysis between resume and job.
        
        Returns a dictionary with:
        - skill_coverage: Analysis of skill matches
        - experience_evaluation: Assessment of experience signals
        - role_fit_summary: Plain-English explanation of fit
        - alignment_confidence: Overall confidence assessment
        - actionable_insights: Specific recommendations
        """
        
        # Extract job requirements
        job_skills = self._extract_job_skills(job_data)
        job_description = job_data.get('job_description', '')
        
        # 1. Skill Coverage Analysis
        skill_coverage = self._analyze_skill_coverage(
            resume_analysis,
            job_skills,
            job_description
        )
        
        # 2. Experience Signal Evaluation
        experience_evaluation = self._evaluate_experience_signals(
            resume_analysis,
            resume_text,
            job_description
        )
        
        # 3. Role Fit Summary
        role_fit = self._generate_role_fit_summary(
            skill_coverage,
            experience_evaluation,
            job_data,
            resume_analysis
        )
        
        # 4. Overall Alignment Assessment
        alignment_assessment = self._assess_overall_alignment(
            skill_coverage,
            experience_evaluation
        )
        
        # 5. Actionable Insights
        insights = self._generate_actionable_insights(
            skill_coverage,
            experience_evaluation,
            job_data
        )
        
        return {
            'skill_coverage': skill_coverage,
            'experience_evaluation': experience_evaluation,
            'role_fit_summary': role_fit,
            'alignment_assessment': alignment_assessment,
            'actionable_insights': insights,
            'job_title': job_data.get('job_title', 'Unknown Position'),
            'employer': job_data.get('employer_name', 'Unknown Company')
        }
    
    def _extract_job_skills(self, job_data: Dict) -> Dict:
        """Extract and categorize skills from job posting"""
        job_desc = job_data.get('job_description', '').lower()
        explicit_skills = [s.lower() for s in job_data.get('job_required_skills', [])]
        
        # Context-aware extraction
        critical_indicators = ['required', 'must have', 'mandatory', 'essential', 'need']
        preferred_indicators = ['preferred', 'nice to have', 'bonus', 'plus', 'ideal']
        
        critical_skills = set(explicit_skills)
        preferred_skills = set()
        
        sentences = job_desc.split('.')
        for sentence in sentences:
            sentence_lower = sentence.lower()
            
            is_critical = any(ind in sentence_lower for ind in critical_indicators)
            is_preferred = any(ind in sentence_lower for ind in preferred_indicators)
            
            # Extract potential technical terms (simplified)
            words = re.findall(r'\b[a-z][a-z0-9+#.-]*\b', sentence_lower)
            tech_terms = [w for w in words if len(w) > 2]
            
            if is_critical:
                critical_skills.update(tech_terms[:5])  # Limit extraction
            elif is_preferred:
                preferred_skills.update(tech_terms[:3])
        
        return {
            'critical': list(critical_skills)[:20],
            'preferred': list(preferred_skills)[:10]
        }
    
    def _analyze_skill_coverage(
        self,
        resume_analysis: Dict,
        job_skills: Dict,
        job_description: str
    ) -> Dict:
        """Analyze how well resume skills cover job requirements"""
        
        # Gather all resume skills
        resume_skills = set()
        resume_skills.update(s.lower() for s in resume_analysis.get('technical_skills', []))
        resume_skills.update(s.lower() for s in resume_analysis.get('tools_and_frameworks', []))
        resume_skills.update(s.lower() for s in resume_analysis.get('soft_skills', []))
        
        # Categorize skill matches
        matched_skills = []
        partial_matches = []
        missing_critical = []
        
        for skill in job_skills['critical']:
            match_found = self._find_skill_match(skill, resume_skills)
            if match_found['type'] == 'exact':
                matched_skills.append({
                    'skill': skill,
                    'resume_skill': match_found['match'],
                    'confidence': ConfidenceLevel.HIGH.value,
                    'explanation': f"Direct match found: '{match_found['match']}'"
                })
            elif match_found['type'] == 'partial':
                partial_matches.append({
                    'skill': skill,
                    'resume_skill': match_found['match'],
                    'confidence': ConfidenceLevel.MODERATE.value,
                    'explanation': f"Related skill found: '{match_found['match']}' may indicate familiarity"
                })
            else:
                missing_critical.append({
                    'skill': skill,
                    'confidence': ConfidenceLevel.HIGH.value,
                    'explanation': f"No evidence of '{skill}' experience in resume",
                    'impact': 'critical' if skill in job_skills['critical'][:5] else 'important'
                })
        
        # Calculate coverage narrative
        total_critical = len(job_skills['critical'])
        coverage_ratio = len(matched_skills) / max(total_critical, 1)
        
        if coverage_ratio >= 0.8:
            coverage_assessment = "Strong skill alignment"
            coverage_explanation = "Your skills closely match most critical requirements for this role."
        elif coverage_ratio >= 0.5:
            coverage_assessment = "Moderate skill alignment"
            coverage_explanation = "You have several relevant skills, but some key requirements may need development."
        else:
            coverage_assessment = "Limited skill alignment"
            coverage_explanation = "Significant upskilling may be needed for this specific role."
        
        return {
            'matched_skills': matched_skills,
            'partial_matches': partial_matches,
            'missing_critical': missing_critical,
            'coverage_assessment': coverage_assessment,
            'coverage_explanation': coverage_explanation,
            'match_count': len(matched_skills),
            'partial_count': len(partial_matches),
            'gap_count': len(missing_critical)
        }
    
    def _find_skill_match(self, target_skill: str, resume_skills: set) -> Dict:
        """Find exact or partial skill matches"""
        target = target_skill.lower().strip()
        
        # Exact match
        if target in resume_skills:
            return {'type': 'exact', 'match': target}
        
        # Partial match (skill contains target or vice versa)
        for rs in resume_skills:
            if target in rs or rs in target:
                return {'type': 'partial', 'match': rs}
            # Check for common variations
            if self._are_skills_related(target, rs):
                return {'type': 'partial', 'match': rs}
        
        return {'type': 'none', 'match': None}
    
    def _are_skills_related(self, skill1: str, skill2: str) -> bool:
        """Check if two skills are related (common variations)"""
        skill_relations = {
            'javascript': ['js', 'node', 'nodejs', 'typescript', 'ts'],
            'python': ['django', 'flask', 'fastapi', 'pytorch', 'tensorflow'],
            'react': ['reactjs', 'react.js', 'redux', 'next.js', 'nextjs'],
            'aws': ['amazon web services', 'ec2', 's3', 'lambda'],
            'sql': ['mysql', 'postgresql', 'postgres', 'database'],
            'machine learning': ['ml', 'ai', 'deep learning', 'neural network'],
            'devops': ['ci/cd', 'docker', 'kubernetes', 'k8s'],
        }
        
        for base, related in skill_relations.items():
            if skill1 == base and skill2 in related:
                return True
            if skill2 == base and skill1 in related:
                return True
            if skill1 in related and skill2 in related:
                return True
        
        return False
    
    def _evaluate_experience_signals(
        self,
        resume_analysis: Dict,
        resume_text: str,
        job_description: str
    ) -> Dict:
        """Evaluate how experience signals align with job requirements"""
        
        resume_years = resume_analysis.get('years_of_experience', 0) or 0
        job_desc_lower = job_description.lower()
        resume_lower = resume_text.lower()
        
        # Determine job's expected experience level
        job_level = self._detect_experience_level(job_desc_lower)
        resume_level = self._categorize_experience(resume_years)
        
        # Evaluate specific experience signals
        signals = []
        
        # Check for quantified achievements
        has_metrics = bool(re.search(r'\d+[%$]|\$\d+|increased|reduced|improved|saved', resume_lower))
        if has_metrics:
            signals.append({
                'type': ExperienceSignal.STRONG.value,
                'area': 'Quantified achievements',
                'explanation': 'Resume includes measurable outcomes and metrics, which demonstrates impact.'
            })
        else:
            signals.append({
                'type': ExperienceSignal.WEAK.value,
                'area': 'Quantified achievements',
                'explanation': 'Resume lacks quantifiable results. Adding metrics would strengthen the application.'
            })
        
        # Check for relevant project/role descriptions
        domains = resume_analysis.get('domain_expertise', [])
        if domains:
            signals.append({
                'type': ExperienceSignal.MODERATE.value,
                'area': 'Domain experience',
                'explanation': f"Experience in: {', '.join(domains[:3])}"
            })
        
        # Experience level alignment
        level_match = self._compare_experience_levels(job_level, resume_level)
        signals.append({
            'type': level_match['signal'],
            'area': 'Experience level',
            'explanation': level_match['explanation']
        })
        
        # Overall experience assessment
        strong_count = sum(1 for s in signals if s['type'] == ExperienceSignal.STRONG.value)
        moderate_count = sum(1 for s in signals if s['type'] == ExperienceSignal.MODERATE.value)
        
        if strong_count >= 2:
            overall = "Strong experience alignment"
            overall_explanation = "Your experience clearly demonstrates relevant qualifications for this role."
        elif strong_count >= 1 or moderate_count >= 2:
            overall = "Moderate experience alignment"
            overall_explanation = "Your experience is relevant but could be more explicitly connected to role requirements."
        else:
            overall = "Experience needs clarification"
            overall_explanation = "Consider highlighting specific experiences that relate to this role's requirements."
        
        return {
            'signals': signals,
            'job_expected_level': job_level,
            'resume_level': resume_level,
            'years_of_experience': resume_years,
            'overall_assessment': overall,
            'overall_explanation': overall_explanation
        }
    
    def _detect_experience_level(self, job_desc: str) -> str:
        """Detect expected experience level from job description"""
        for level, indicators in self.experience_indicators.items():
            if any(ind in job_desc for ind in indicators):
                return level
        return 'mid'  # Default assumption
    
    def _categorize_experience(self, years: float) -> str:
        """Categorize years of experience into level"""
        if years <= 2:
            return 'entry'
        elif years <= 5:
            return 'mid'
        elif years <= 10:
            return 'senior'
        else:
            return 'expert'
    
    def _compare_experience_levels(self, job_level: str, resume_level: str) -> Dict:
        """Compare job and resume experience levels"""
        levels = ['entry', 'mid', 'senior', 'expert']
        job_idx = levels.index(job_level) if job_level in levels else 1
        resume_idx = levels.index(resume_level) if resume_level in levels else 1
        
        diff = resume_idx - job_idx
        
        if diff == 0:
            return {
                'signal': ExperienceSignal.STRONG.value,
                'explanation': f"Experience level ({resume_level}) aligns well with role expectations ({job_level})."
            }
        elif diff == 1:
            return {
                'signal': ExperienceSignal.STRONG.value,
                'explanation': f"You may be slightly more experienced ({resume_level}) than the role requires ({job_level}), which could be advantageous."
            }
        elif diff == -1:
            return {
                'signal': ExperienceSignal.MODERATE.value,
                'explanation': f"Role expects {job_level}-level experience; your {resume_level} background may require emphasizing relevant achievements."
            }
        elif diff > 1:
            return {
                'signal': ExperienceSignal.MODERATE.value,
                'explanation': f"You appear significantly more experienced ({resume_level}) than the role requires ({job_level}). Consider if the role matches your career goals."
            }
        else:
            return {
                'signal': ExperienceSignal.WEAK.value,
                'explanation': f"Role seeks {job_level}-level experience, which may exceed your current {resume_level} experience. Consider highlighting transferable skills."
            }
    
    def _generate_role_fit_summary(
        self,
        skill_coverage: Dict,
        experience_evaluation: Dict,
        job_data: Dict,
        resume_analysis: Dict
    ) -> Dict:
        """Generate plain-English role fit summary"""
        
        job_title = job_data.get('job_title', 'this position')
        employer = job_data.get('employer_name', 'the company')
        
        # What the resume communicates
        communicates = []
        if skill_coverage['match_count'] > 0:
            top_matches = [s['skill'] for s in skill_coverage['matched_skills'][:3]]
            communicates.append(f"Strong technical foundation in {', '.join(top_matches)}")
        
        years = experience_evaluation.get('years_of_experience', 0)
        if years > 0:
            communicates.append(f"Approximately {years} years of professional experience")
        
        domains = resume_analysis.get('domain_expertise', [])
        if domains:
            communicates.append(f"Domain knowledge in {', '.join(domains[:2])}")
        
        # What it fails to communicate
        fails_to_communicate = []
        if skill_coverage['gap_count'] > 3:
            critical_gaps = [s['skill'] for s in skill_coverage['missing_critical'][:3]]
            fails_to_communicate.append(f"Experience with {', '.join(critical_gaps)}")
        
        weak_signals = [s for s in experience_evaluation['signals'] if s['type'] in [ExperienceSignal.WEAK.value, ExperienceSignal.VAGUE.value]]
        for signal in weak_signals[:2]:
            fails_to_communicate.append(signal['area'])
        
        # Recruiter inference
        if skill_coverage['match_count'] >= skill_coverage['gap_count']:
            recruiter_likely_view = f"A recruiter reviewing this resume for {job_title} would likely see you as a viable candidate with relevant skills."
            if skill_coverage['gap_count'] > 0:
                recruiter_likely_view += f" However, they may question your experience with some specific requirements."
        else:
            recruiter_likely_view = f"A recruiter may perceive a skills gap between your background and the specific requirements for {job_title}."
        
        # Overall fit statement
        if skill_coverage['coverage_assessment'] == "Strong skill alignment" and experience_evaluation['overall_assessment'] == "Strong experience alignment":
            fit_statement = f"Overall, you appear to be a strong potential fit for {job_title} at {employer}."
        elif "Strong" in skill_coverage['coverage_assessment'] or "Strong" in experience_evaluation['overall_assessment']:
            fit_statement = f"You show promise for {job_title}, though some areas could be strengthened."
        else:
            fit_statement = f"This role may require additional preparation or skill development for optimal alignment."
        
        return {
            'what_resume_communicates': communicates,
            'what_it_fails_to_communicate': fails_to_communicate,
            'recruiter_inference': recruiter_likely_view,
            'fit_statement': fit_statement
        }
    
    def _assess_overall_alignment(
        self,
        skill_coverage: Dict,
        experience_evaluation: Dict
    ) -> Dict:
        """Generate overall alignment assessment with confidence level"""
        
        # Determine confidence based on match quality
        match_ratio = skill_coverage['match_count'] / max(skill_coverage['match_count'] + skill_coverage['gap_count'], 1)
        experience_strong = sum(1 for s in experience_evaluation['signals'] if s['type'] == ExperienceSignal.STRONG.value)
        
        if match_ratio >= 0.7 and experience_strong >= 2:
            confidence = ConfidenceLevel.HIGH.value
            assessment = "Strong Alignment"
            explanation = "High confidence in role fit based on skill matches and experience signals."
        elif match_ratio >= 0.4 or experience_strong >= 1:
            confidence = ConfidenceLevel.MODERATE.value
            assessment = "Moderate Alignment"
            explanation = "Reasonable fit with some areas for improvement or clarification."
        else:
            confidence = ConfidenceLevel.LOW.value
            assessment = "Limited Alignment"
            explanation = "Significant gaps between resume profile and role requirements."
        
        return {
            'assessment': assessment,
            'confidence': confidence,
            'explanation': explanation
        }
    
    def _generate_actionable_insights(
        self,
        skill_coverage: Dict,
        experience_evaluation: Dict,
        job_data: Dict
    ) -> List[Dict]:
        """Generate specific, actionable insights for the candidate"""
        
        insights = []
        
        # Skill-based insights
        if skill_coverage['missing_critical']:
            top_gaps = skill_coverage['missing_critical'][:3]
            for gap in top_gaps:
                insights.append({
                    'type': 'skill_gap',
                    'priority': gap['impact'],
                    'insight': f"Consider adding '{gap['skill']}' to your skillset",
                    'action': f"Take a course, complete a project, or gain practical experience with {gap['skill']}"
                })
        
        # Experience-based insights
        weak_signals = [s for s in experience_evaluation['signals'] if s['type'] == ExperienceSignal.WEAK.value]
        for signal in weak_signals:
            insights.append({
                'type': 'experience',
                'priority': 'important',
                'insight': f"Strengthen: {signal['area']}",
                'action': signal['explanation']
            })
        
        # Positive reinforcement
        if skill_coverage['matched_skills']:
            insights.append({
                'type': 'strength',
                'priority': 'highlight',
                'insight': f"Emphasize your strong matches: {', '.join([s['skill'] for s in skill_coverage['matched_skills'][:3]])}",
                'action': "Make these skills prominent in your cover letter and interview talking points"
            })
        
        return insights[:10]  # Limit to top 10 insights


# Singleton instance
alignment_engine = AlignmentEngine()
