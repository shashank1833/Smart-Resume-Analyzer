import re
import logging
from typing import Dict, List, Optional, Any
from dataclasses import dataclass, field

logger = logging.getLogger(__name__)


@dataclass
class ATSScore:
    overall: float = 0.0
    job_match: float = 0.0
    writing_quality: float = 0.0
    design_structure: float = 0.0
    details: Dict[str, Any] = field(default_factory=dict)


class ATSEngine:
    """ATS scoring engine with 3 pillars: Job Match, Writing Quality, Design & Structure."""

    EXPECTED_SECTIONS = [
        'contact', 'summary', 'experience', 'education',
        'skills', 'projects', 'certifications', 'achievements'
    ]

    SECTION_PATTERNS = {
        'contact': re.compile(r'(contact|email|phone|address|linkedin|github)', re.I),
        'summary': re.compile(r'(summary|objective|profile|about|overview|professional\s+summary)', re.I),
        'experience': re.compile(r'(experience|employment|work\s+history|professional\s+experience|career)', re.I),
        'education': re.compile(r'(education|academic|university|college|degree|school)', re.I),
        'skills': re.compile(r'(skills|technical\s+skills|competencies|technologies|proficiencies)', re.I),
        'projects': re.compile(r'(projects|portfolio|personal\s+projects|key\s+projects)', re.I),
        'certifications': re.compile(r'(certifications?|licenses?|credentials|awards)', re.I),
        'achievements': re.compile(r'(achievements?|accomplishments?|highlights?|results)', re.I),
    }

    IMPACT_VERBS = {
        'increased', 'reduced', 'improved', 'achieved', 'delivered', 'generated',
        'saved', 'grew', 'optimized', 'streamlined', 'launched', 'built', 'created',
        'developed', 'implemented', 'designed', 'architected', 'led', 'managed',
        'drove', 'accelerated', 'transformed', 'pioneered', 'spearheaded', 'scaled',
        'automated', 'migrated', 'consolidated', 'negotiated', 'secured', 'won',
    }

    FILLER_WORDS = {
        'very', 'really', 'quite', 'just', 'basically', 'actually', 'literally',
        'honestly', 'obviously', 'clearly', 'simply', 'definitely', 'certainly',
        'absolutely', 'totally', 'completely', 'entirely', 'extremely',
    }

    WEAK_VERBS = {
        'helped': ['facilitated', 'enabled', 'empowered', 'accelerated'],
        'assisted': ['supported', 'enabled', 'streamlined', 'coordinated'],
        'worked on': ['developed', 'engineered', 'built', 'implemented'],
        'was responsible for': ['managed', 'led', 'oversaw', 'directed'],
        'did': ['executed', 'accomplished', 'achieved', 'delivered'],
        'used': ['leveraged', 'utilized', 'applied', 'employed'],
        'made': ['created', 'developed', 'produced', 'engineered'],
        'gave': ['provided', 'delivered', 'presented', 'supplied'],
        'got': ['obtained', 'secured', 'acquired', 'achieved'],
        'went': ['progressed', 'advanced', 'transitioned', 'migrated'],
        'talked': ['communicated', 'collaborated', 'liaised', 'negotiated'],
        'handled': ['managed', 'administered', 'orchestrated', 'coordinated'],
        'dealt with': ['addressed', 'resolved', 'managed', 'tackled'],
        'looked at': ['analyzed', 'evaluated', 'assessed', 'examined'],
        'worked with': ['collaborated with', 'partnered with', 'coordinated with'],
        'in charge of': ['led', 'managed', 'directed', 'oversaw'],
    }

    PASSIVE_INDICATORS = re.compile(
        r'\b(was|were|been|being|is|are|am)\s+(being\s+)?\w+ed\b', re.I
    )

    # ─────────────────────────────────────────────
    # MAIN ENTRY POINT
    # ─────────────────────────────────────────────

    def analyze(self, resume_text: str, analysis_data: Dict = None,
                job_description: str = None) -> ATSScore:
        score = ATSScore()

        score.job_match = self._score_job_match(resume_text, analysis_data, job_description)
        score.writing_quality = self._score_writing_quality(resume_text)
        score.design_structure = self._score_design_structure(resume_text, analysis_data)

        weights = {'job_match': 0.35, 'writing_quality': 0.35, 'design_structure': 0.30}
        score.overall = round(
            score.job_match * weights['job_match'] +
            score.writing_quality * weights['writing_quality'] +
            score.design_structure * weights['design_structure'],
            1
        )

        score.details['job_match_details'] = self._get_job_match_details(resume_text, analysis_data, job_description)
        score.details['writing_quality_details'] = self._get_writing_quality_details(resume_text)
        score.details['design_structure_details'] = self._get_design_structure_details(resume_text, analysis_data)

        return score

    # ─────────────────────────────────────────────
    # PILLAR 1: JOB MATCH (0-100)
    # ─────────────────────────────────────────────

    def _score_job_match(self, text: str, analysis_data: Dict = None,
                         job_description: str = None) -> float:
        if not job_description:
            return self._score_keyword_density(text, analysis_data)

        scores = []
        scores.append(self._match_skills_to_job(text, analysis_data, job_description))
        scores.append(self._match_experience_to_job(text, job_description))
        scores.append(self._match_keywords_to_job(text, job_description))
        scores.append(self._match_sections_to_job(text, job_description))

        return round(sum(scores) / len(scores), 1)

    def _score_keyword_density(self, text: str, analysis_data: Dict = None) -> float:
        if not analysis_data:
            return 50.0

        all_skills = []
        for key in ['technical_skills', 'tools_and_frameworks']:
            all_skills.extend(analysis_data.get(key, []))

        if not all_skills:
            return 50.0

        text_lower = text.lower()
        found = sum(1 for skill in all_skills if skill.lower() in text_lower)
        ratio = found / len(all_skills) if all_skills else 0
        return round(min(100, ratio * 100 + 20), 1)

    def _match_skills_to_job(self, text: str, analysis_data: Dict,
                             job_description: str) -> float:
        job_skills = self._extract_skills_from_text(job_description)
        if not job_skills:
            return 70.0

        resume_skills = set()
        if analysis_data:
            for key in ['technical_skills', 'tools_and_frameworks']:
                for s in analysis_data.get(key, []):
                    resume_skills.add(s.lower().strip())

        resume_text_lower = text.lower()
        for skill in job_skills:
            resume_skills.add(skill.lower())

        matched = sum(1 for s in job_skills if s.lower() in resume_text_lower or
                      any(s.lower() in rs or rs in s.lower() for rs in resume_skills))
        ratio = matched / len(job_skills) if job_skills else 0

        if ratio >= 0.8:
            return round(85 + ratio * 15, 1)
        elif ratio >= 0.5:
            return round(60 + ratio * 40, 1)
        else:
            return round(30 + ratio * 60, 1)

    def _match_experience_to_job(self, text: str, job_description: str) -> float:
        score = 70.0

        job_lower = job_description.lower()
        text_lower = text.lower()

        experience_indicators = {
            'senior': ['senior', 'lead', 'principal', 'staff', 'architect'],
            'mid': ['mid-level', 'intermediate', 'experienced'],
            'junior': ['junior', 'entry', 'associate', 'graduate'],
        }

        detected_level = None
        for level, keywords in experience_indicators.items():
            if any(kw in job_lower for kw in keywords):
                detected_level = level
                break

        if detected_level:
            resume_experience = re.findall(r'(\d+)\+?\s*(?:years?|yrs?)', text_lower)
            if resume_experience:
                max_years = max(int(y) for y in resume_experience)
                if detected_level == 'senior' and max_years >= 5:
                    score += 15
                elif detected_level == 'mid' and 2 <= max_years <= 8:
                    score += 15
                elif detected_level == 'junior' and max_years <= 5:
                    score += 10

        quantified = len(re.findall(r'\d+%|\$\d+|\d+\+?\s*(?:users?|customers?|projects?|teams?)', text_lower))
        if quantified >= 3:
            score += 10
        elif quantified >= 1:
            score += 5

        return min(100, round(score, 1))

    def _match_keywords_to_job(self, text: str, job_description: str) -> float:
        job_words = set(re.findall(r'\b[a-zA-Z]{3,}\b', job_description.lower()))
        stop_words = {
            'the', 'and', 'for', 'with', 'this', 'that', 'are', 'was', 'were',
            'have', 'has', 'had', 'will', 'would', 'could', 'should', 'may',
            'can', 'our', 'your', 'their', 'its', 'who', 'which', 'what',
            'where', 'when', 'how', 'not', 'but', 'from', 'into', 'about',
            'than', 'then', 'also', 'such', 'only', 'over', 'more', 'most',
            'some', 'any', 'all', 'each', 'every', 'both', 'few', 'many',
        }
        job_words -= stop_words

        if not job_words:
            return 70.0

        text_lower = text.lower()
        matched = sum(1 for w in job_words if w in text_lower)
        ratio = matched / len(job_words)

        return round(min(100, 40 + ratio * 60), 1)

    def _match_sections_to_job(self, text: str, job_description: str) -> float:
        score = 60.0

        job_lower = job_description.lower()

        if re.search(r'certification|license|credential', job_lower):
            if re.search(r'certification|license|credential', text, re.I):
                score += 15
            else:
                score -= 10

        if re.search(r'portfolio|project|github', job_lower):
            if re.search(r'projects?|portfolio', text, re.I):
                score += 10

        if re.search(r'education|degree|bachelor|master|phd', job_lower):
            if re.search(r'education|degree|university|college', text, re.I):
                score += 10

        if re.search(r'leadership|manage|team|mentor', job_lower):
            leadership_count = len(re.findall(
                r'\b(led|managed|mentored|coached|directed|oversaw|supervised|guided)\b',
                text_lower if (text_lower := text.lower()) else text.lower(), re.I
            ))
            if leadership_count >= 2:
                score += 10

        return min(100, max(0, round(score, 1)))

    def _extract_skills_from_text(self, text: str) -> List[str]:
        tech_keywords = [
            'python', 'java', 'javascript', 'typescript', 'react', 'angular', 'vue',
            'node', 'express', 'django', 'flask', 'fastapi', 'spring', 'aws', 'azure',
            'gcp', 'docker', 'kubernetes', 'terraform', 'sql', 'postgresql', 'mysql',
            'mongodb', 'redis', 'graphql', 'rest', 'api', 'git', 'ci/cd', 'jenkins',
            'linux', 'nginx', 'html', 'css', 'sass', 'tailwind', 'bootstrap',
            'figma', 'sketch', 'photoshop', 'illustrator', 'sass', 'less',
            'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'nlp',
            'data analysis', 'pandas', 'numpy', 'matplotlib', 'tableau', 'power bi',
            'excel', 'google analytics', 'seo', 'sem', 'agile', 'scrum', 'jira',
            'confluence', 'notion', 'slack', 'teams', 'zoom',
            'c', 'c++', 'c#', 'go', 'rust', 'ruby', 'php', 'swift', 'kotlin',
            'scala', 'r', 'matlab', 'sas', 'spss', 'hadoop', 'spark', 'kafka',
            'airflow', 'dbt', 'snowflake', 'bigquery', 'redshift',
            'cloud', 'serverless', 'microservices', 'devops', 'security',
            'testing', 'automation', 'ci', 'cd', 'monitoring', 'logging',
        ]

        text_lower = text.lower()
        found = [kw for kw in tech_keywords if kw in text_lower]
        return found

    def _get_job_match_details(self, text: str, analysis_data: Dict,
                               job_description: str = None) -> Dict:
        details = {
            'has_job_description': bool(job_description),
            'recommendations': [],
        }

        if job_description:
            job_skills = self._extract_skills_from_text(job_description)
            text_lower = text.lower()
            matched = [s for s in job_skills if s in text_lower]
            missing = [s for s in job_skills if s not in text_lower]

            details['matched_skills'] = matched
            details['missing_skills'] = missing
            details['match_rate'] = round(len(matched) / max(len(job_skills), 1) * 100, 1)

            if missing:
                details['recommendations'].append(
                    f"Add these missing skills to your resume: {', '.join(missing[:5])}"
                )
        else:
            details['recommendations'].append(
                "Paste a job description above for a targeted match analysis"
            )

        if analysis_data:
            all_skills = analysis_data.get('technical_skills', []) + analysis_data.get('tools_and_frameworks', [])
            details['resume_skills'] = all_skills

        return details

    # ─────────────────────────────────────────────
    # PILLAR 2: WRITING QUALITY (0-100)
    # ─────────────────────────────────────────────

    def _score_writing_quality(self, text: str) -> float:
        impact_score = self._score_impact(text)
        style_score = self._score_style(text)
        brevity_score = self._score_brevity(text)

        return round(impact_score * 0.35 + style_score * 0.35 + brevity_score * 0.30, 1)

    def _score_impact(self, text: str) -> float:
        score = 60.0

        words = re.findall(r'\b[a-z]+\b', text.lower())
        total_words = max(len(words), 1)

        impact_count = sum(1 for w in words if w in self.IMPACT_VERBS)
        impact_ratio = impact_count / total_words
        if impact_ratio >= 0.03:
            score += 20
        elif impact_ratio >= 0.015:
            score += 10
        elif impact_ratio >= 0.005:
            score += 5

        numbers_used = len(re.findall(r'\b\d+\b', text))
        percentages = len(re.findall(r'\d+%', text))
        currency = len(re.findall(r'\$[\d,]+', text))
        quantified = numbers_used + percentages * 2 + currency * 2

        if quantified >= 8:
            score += 20
        elif quantified >= 4:
            score += 12
        elif quantified >= 1:
            score += 5

        return min(100, round(score, 1))

    def _score_style(self, text: str) -> float:
        score = 80.0

        passive_matches = self.PASSIVE_INDICATORS.findall(text)
        passive_count = len(passive_matches)
        words = text.split()
        total_words = max(len(words), 1)
        passive_ratio = passive_count / total_words

        if passive_ratio > 0.03:
            score -= 20
        elif passive_ratio > 0.01:
            score -= 10

        filler_count = sum(1 for w in words if w.lower() in self.FILLER_WORDS)
        filler_ratio = filler_count / total_words
        if filler_ratio > 0.02:
            score -= 15
        elif filler_ratio > 0.01:
            score -= 8

        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        if sentences:
            avg_sentence_len = sum(len(s.split()) for s in sentences) / len(sentences)
            if avg_sentence_len > 30:
                score -= 15
            elif avg_sentence_len > 25:
                score -= 8

            very_long = sum(1 for s in sentences if len(s.split()) > 35)
            if very_long > len(sentences) * 0.3:
                score -= 10

        return max(0, min(100, round(score, 1)))

    def _score_brevity(self, text: str) -> float:
        score = 80.0

        words = text.split()
        word_count = len(words)

        if word_count > 800:
            score -= 25
        elif word_count > 600:
            score -= 15
        elif word_count > 500:
            score -= 8
        elif word_count < 100:
            score -= 20

        lines = [l.strip() for l in text.split('\n') if l.strip()]
        if lines:
            avg_line_len = sum(len(l) for l in lines) / len(lines)
            if avg_line_len > 120:
                score -= 10
            elif avg_line_len > 100:
                score -= 5

        paragraphs = [p for p in text.split('\n\n') if p.strip()]
        if paragraphs:
            long_paragraphs = sum(1 for p in paragraphs if len(p.split()) > 100)
            if long_paragraphs > len(paragraphs) * 0.5:
                score -= 10

        redundancy_patterns = [
            r'\bresponsible for\b.*?\bresponsible for\b',
            r'\bexperience in\b.*?\bexperience in\b',
            r'\bskilled in\b.*?\bskilled in\b',
        ]
        for pattern in redundancy_patterns:
            if re.search(pattern, text, re.I | re.DOTALL):
                score -= 5

        return max(0, min(100, round(score, 1)))

    def _get_writing_quality_details(self, text: str) -> Dict:
        weak_verbs = self.get_weak_verbs(text)
        overused = self.get_overused_words(text)

        impact_verbs_found = [w for w in re.findall(r'\b[a-z]+\b', text.lower())
                              if w in self.IMPACT_VERBS]
        passive_count = len(self.PASSIVE_INDICATORS.findall(text))
        filler_count = sum(1 for w in text.split() if w.lower() in self.FILLER_WORDS)
        word_count = len(text.split())

        quantified = len(re.findall(r'\d+%|\$\d+|\d+\+?\s*(?:users?|customers?|projects?|teams?)', text))

        recommendations = []
        if len(impact_verbs_found) < 5:
            recommendations.append("Use more strong action verbs (increased, reduced, built, led)")
        if passive_count > 3:
            recommendations.append(f"Reduce passive voice ({passive_count} instances found)")
        if filler_count > 3:
            recommendations.append(f"Remove filler words ({filler_count} instances found)")
        if quantified < 3:
            recommendations.append("Add quantified achievements (%, $, numbers)")
        if word_count > 600:
            recommendations.append(f"Reduce word count (currently {word_count} words, aim for 400-500)")

        return {
            'impact': {
                'impact_verbs_found': impact_verbs_found[:10],
                'quantified_achievements': quantified,
                'score': self._score_impact(text),
            },
            'style': {
                'passive_voice_count': passive_count,
                'filler_word_count': filler_count,
                'weak_verbs': weak_verbs,
                'score': self._score_style(text),
            },
            'brevity': {
                'word_count': word_count,
                'line_count': len([l for l in text.split('\n') if l.strip()]),
                'overused_words': overused,
                'score': self._score_brevity(text),
            },
            'recommendations': recommendations,
        }

    # ─────────────────────────────────────────────
    # PILLAR 3: DESIGN & STRUCTURE (0-100)
    # ─────────────────────────────────────────────

    def _score_design_structure(self, text: str, analysis_data: Dict = None) -> float:
        format_score = self._score_formatting(text)
        structure_score = self._score_sections(text)
        content_score = self._score_content_quality(text, analysis_data)

        return round(format_score * 0.30 + structure_score * 0.35 + content_score * 0.35, 1)

    def _score_formatting(self, text: str) -> float:
        score = 80.0
        lines = text.split('\n')

        if len(lines) < 5:
            score -= 25

        avg_line_length = sum(len(l) for l in lines) / max(len(lines), 1)
        if avg_line_length > 100:
            score -= 10
        elif avg_line_length > 80:
            score -= 5

        if bool(re.search(r'  {3,}', text)):
            score -= 10

        caps_ratio = sum(1 for c in text if c.isupper()) / max(len(text), 1)
        if caps_ratio > 0.3:
            score -= 15
        elif caps_ratio > 0.2:
            score -= 5

        special_chars = len(re.findall(r'[^\w\s.,;:!?@#%&*()\-+/=<>[\]{}|\\\'"]+', text))
        if special_chars > 5:
            score -= 5

        bullet_styles = set()
        for line in lines:
            stripped = line.strip()
            if re.match(r'^[\u2022\u2023\u25E6\u2043]\s', stripped):
                bullet_styles.add('unicode')
            elif re.match(r'^[-*]\s', stripped):
                bullet_styles.add('dash')
            elif re.match(r'^\d+[.)]\s', stripped):
                bullet_styles.add('numbered')
        if len(bullet_styles) > 2:
            score -= 10

        return max(0, min(100, round(score, 1)))

    def _score_sections(self, text: str) -> float:
        found_sections = []
        for section_name, pattern in self.SECTION_PATTERNS.items():
            if pattern.search(text):
                found_sections.append(section_name)

        score = (len(found_sections) / len(self.EXPECTED_SECTIONS)) * 100

        essential = ['contact', 'experience', 'education', 'skills']
        essential_found = sum(1 for s in essential if s in found_sections)
        essential_ratio = essential_found / len(essential)
        if essential_ratio < 0.5:
            score -= 20

        section_order = ['contact', 'summary', 'experience', 'education', 'skills',
                         'projects', 'certifications', 'achievements']
        order_positions = []
        for section in found_sections:
            if section in section_order:
                order_positions.append(section_order.index(section))

        if order_positions == sorted(order_positions):
            score += 5

        return max(0, min(100, round(score, 1)))

    def _score_content_quality(self, text: str, analysis_data: Dict = None) -> float:
        score = 70.0

        has_email = bool(re.search(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', text))
        has_phone = bool(re.search(r'(\+?\d{1,3}[\s\-]?)?\(?\d{3}\)?[\s\-]?\d{3}[\s\-]?\d{4}', text))
        has_linkedin = bool(re.search(r'linkedin\.com', text, re.I))

        contact_score = (has_email + has_phone + has_linkedin) / 3
        score += contact_score * 10

        if analysis_data:
            skills = analysis_data.get('technical_skills', []) + analysis_data.get('tools_and_frameworks', [])
            if len(skills) >= 5:
                score += 10
            elif len(skills) >= 3:
                score += 5

            experience = analysis_data.get('experience_entries', [])
            if experience:
                has_bullets = any(
                    len(e.get('description', '').split('\n')) >= 2
                    for e in experience if isinstance(e, dict)
                )
                if has_bullets:
                    score += 5

            education = analysis_data.get('education', [])
            if education:
                score += 5

        words = text.split()
        word_count = len(words)
        if 300 <= word_count <= 600:
            score += 5
        elif word_count < 150:
            score -= 10

        return max(0, min(100, round(score, 1)))

    def _get_design_structure_details(self, text: str, analysis_data: Dict = None) -> Dict:
        found_sections = []
        missing_sections = []
        for section_name, pattern in self.SECTION_PATTERNS.items():
            if pattern.search(text):
                found_sections.append(section_name)
            else:
                missing_sections.append(section_name)

        has_email = bool(re.search(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', text))
        has_phone = bool(re.search(r'(\+?\d{1,3}[\s\-]?)?\(?\d{3}\)?[\s\-]?\d{3}[\s\-]?\d{4}', text))
        has_linkedin = bool(re.search(r'linkedin\.com', text, re.I))
        has_github = bool(re.search(r'github\.com', text, re.I))

        recommendations = []
        if missing_sections:
            for s in missing_sections:
                recommendations.append(f"Add a '{s.title()}' section to your resume")
        if not has_linkedin:
            recommendations.append("Add your LinkedIn profile URL")
        if not has_github:
            recommendations.append("Add your GitHub profile (if applicable)")

        word_count = len(text.split())
        if word_count > 600:
            recommendations.append("Consider condensing — aim for 400-500 words")
        elif word_count < 150:
            recommendations.append("Your resume seems too brief — add more detail")

        lines = text.split('\n')
        avg_line_len = sum(len(l) for l in lines) / max(len(lines), 1)
        if avg_line_len > 100:
            recommendations.append("Use shorter lines for better readability")

        return {
            'formatting': {
                'score': self._score_formatting(text),
                'line_count': len([l for l in lines if l.strip()]),
                'avg_line_length': round(avg_line_len, 1),
                'has_consistent_spacing': not bool(re.search(r'  {3,}', text)),
            },
            'sections': {
                'score': self._score_sections(text),
                'found': found_sections,
                'missing': missing_sections,
                'completeness': round(len(found_sections) / len(self.EXPECTED_SECTIONS) * 100, 1),
            },
            'content': {
                'score': self._score_content_quality(text, analysis_data),
                'contact': {
                    'email': has_email,
                    'phone': has_phone,
                    'linkedin': has_linkedin,
                    'github': has_github,
                },
                'word_count': word_count,
            },
            'recommendations': recommendations,
        }

    # ─────────────────────────────────────────────
    # SHARED UTILITIES
    # ─────────────────────────────────────────────

    def get_weak_verbs(self, text: str) -> List[Dict[str, str]]:
        found = []
        text_lower = text.lower()
        for weak, replacements in self.WEAK_VERBS.items():
            pattern = re.compile(r'\b' + re.escape(weak) + r'\b', re.I)
            for match in pattern.finditer(text_lower):
                found.append({
                    'verb': match.group(),
                    'position': match.start(),
                    'suggestion': replacements[0],
                    'alternatives': replacements
                })
        return found

    def get_overused_words(self, text: str, threshold: int = 3) -> List[Dict[str, Any]]:
        stop_words = {
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
            'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been',
            'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
            'should', 'could', 'may', 'might', 'must', 'can', 'this', 'that',
            'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they',
            'my', 'your', 'his', 'her', 'its', 'our', 'their', 'me', 'him',
            'us', 'them', 'who', 'which', 'what', 'where', 'when', 'why', 'how',
            'not', 'no', 'nor', 'if', 'then', 'than', 'so', 'just', 'also',
            'very', 'really', 'more', 'most', 'some', 'any', 'all', 'each',
            'every', 'both', 'few', 'many', 'much', 'such', 'only', 'own',
            'same', 'other', 'another', 'new', 'old', 'like', 'well', 'also',
        }
        words = re.findall(r'\b[a-z]+\b', text.lower())
        freq = {}
        for w in words:
            if w not in stop_words and len(w) > 2:
                freq[w] = freq.get(w, 0) + 1

        overused = []
        for word, count in sorted(freq.items(), key=lambda x: x[1], reverse=True):
            if count >= threshold:
                overused.append({'word': word, 'count': count})
        return overused[:10]


ats_engine = ATSEngine()
