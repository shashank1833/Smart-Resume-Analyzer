import re
import logging
from typing import Dict, List, Any, Optional
from dataclasses import dataclass, field

logger = logging.getLogger(__name__)


@dataclass
class ResumeSection:
    name: str
    content: str
    start_pos: int
    end_pos: int


@dataclass
class ParsedResume:
    name: str = ''
    email: str = ''
    phone: str = ''
    linkedin: str = ''
    github: str = ''
    location: str = ''
    summary: str = ''
    skills: List[str] = field(default_factory=list)
    experience_entries: List[Dict[str, Any]] = field(default_factory=list)
    education_entries: List[Dict[str, Any]] = field(default_factory=list)
    projects: List[Dict[str, Any]] = field(default_factory=list)
    certifications: List[str] = field(default_factory=list)
    achievements: List[str] = field(default_factory=list)
    sections: List[ResumeSection] = field(default_factory=list)
    raw_text: str = ''


class ResumeParser:
    """Rule-based resume parser for extracting structured information."""

    SECTION_HEADERS = re.compile(
        r'^(contact|summary|objective|profile|about|overview|professional summary|'
        r'experience|employment|work history|professional experience|career|'
        r'education|academic|university|college|degree|school|'
        r'skills|technical skills|competencies|technologies|proficiencies|'
        r'projects|portfolio|personal projects|key projects|'
        r'certifications?|licenses?|credentials|'
        r'achievements?|accomplishments?|highlights?|results?)\s*$',
        re.I | re.MULTILINE
    )

    EMAIL_PATTERN = re.compile(r'[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}')
    PHONE_PATTERN = re.compile(r'(\+?\d{1,3}[\s\-]?)?\(?\d{3}\)?[\s\-]?\d{3}[\s\-]?\d{4}')
    LINKEDIN_PATTERN = re.compile(r'linkedin\.com/in/[a-zA-Z0-9\-_]+', re.I)
    GITHUB_PATTERN = re.compile(r'github\.com/[a-zA-Z0-9\-_]+', re.I)

    DATE_PATTERN = re.compile(
        r'((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\.?\s+\d{4})'
        r'|(\d{1,2}/\d{4})'
        r'|(\d{4})'
        r'|(?:Present|Current)',
        re.I
    )

    EXPERIENCE_PATTERN = re.compile(
        r'(?:(?:Senior|Junior|Lead|Principal|Staff|Chief|Head|Director|Manager))?\s*'
        r'(?:Software|Data|DevOps|Cloud|Full[\s\-]Stack|Front[\s\-]End|Back[\s\-]End|'
        r'Machine Learning|AI|ML|Site Reliability|Security|Platform|Infrastructure)?\s*'
        r'(?:Engineer|Developer|Architect|Analyst|Scientist|Manager|Director|'
        r'Consultant|Specialist|Administrator|Designer|Lead)',
        re.I
    )

    def parse(self, text: str) -> ParsedResume:
        parsed = ParsedResume(raw_text=text)
        parsed.sections = self._extract_sections(text)
        parsed.name = self._extract_name(text)
        parsed.email = self._extract_email(text)
        parsed.phone = self._extract_phone(text)
        parsed.linkedin = self._extract_linkedin(text)
        parsed.github = self._extract_github(text)
        parsed.location = self._extract_location(text)
        parsed.skills = self._extract_skills(text)
        parsed.summary = self._extract_section_text(parsed.sections, ['summary', 'objective', 'profile', 'about'])
        parsed.education_entries = self._extract_education(text)
        parsed.experience_entries = self._extract_experience(text)
        parsed.projects = self._extract_projects(text)
        parsed.certifications = self._extract_certifications(text)
        parsed.achievements = self._extract_achievements(text)
        return parsed

    def _extract_sections(self, text: str) -> List[ResumeSection]:
        sections = []
        matches = list(self.SECTION_HEADERS.finditer(text))

        for i, match in enumerate(matches):
            start = match.end()
            end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
            content = text[start:end].strip()
            sections.append(ResumeSection(
                name=match.group(1).strip().lower(),
                content=content,
                start_pos=match.start(),
                end_pos=end
            ))
        return sections

    def _extract_name(self, text: str) -> str:
        lines = [l.strip() for l in text.split('\n') if l.strip()]
        if not lines:
            return ''

        for line in lines[:3]:
            if self.EMAIL_PATTERN.search(line) or self.PHONE_PATTERN.search(line):
                continue
            if re.search(r'@|linkedin|github|phone|email|tel', line, re.I):
                continue
            words = line.split()
            if 2 <= len(words) <= 5:
                if all(w[0].isupper() or not w[0].isalpha() for w in words if w):
                    return line
        return lines[0] if lines else ''

    def _extract_email(self, text: str) -> str:
        match = self.EMAIL_PATTERN.search(text)
        return match.group(0) if match else ''

    def _extract_phone(self, text: str) -> str:
        match = self.PHONE_PATTERN.search(text)
        return match.group(0) if match else ''

    def _extract_linkedin(self, text: str) -> str:
        match = self.LINKEDIN_PATTERN.search(text)
        return match.group(0) if match else ''

    def _extract_github(self, text: str) -> str:
        match = self.GITHUB_PATTERN.search(text)
        return match.group(0) if match else ''

    def _extract_location(self, text: str) -> str:
        lines = [l.strip() for l in text.split('\n') if l.strip()]
        for line in lines[:5]:
            if re.search(r',\s*[A-Z]{2}\b', line):
                return line
            city_state = re.match(r'^[A-Z][a-z]+(?:\s[A-Z][a-z]+)*,\s*[A-Z]{2}$', line)
            if city_state:
                return line
        return ''

    def _extract_section_text(self, sections: List[ResumeSection], names: List[str]) -> str:
        for section in sections:
            if section.name in names:
                return section.content
        return ''

    def _extract_skills(self, text: str) -> List[str]:
        sections = self._extract_sections(text)
        skill_section = None
        for section in sections:
            if section.name in ['skills', 'technical skills', 'competencies', 'technologies', 'proficiencies']:
                skill_section = section
                break

        if skill_section:
            skills = []
            lines = skill_section.content.split('\n')
            for line in lines:
                line = line.strip()
                if not line:
                    continue
                parts = re.split(r'[,;|]', line)
                for part in parts:
                    part = part.strip()
                    if part and len(part) < 50:
                        skills.append(part)
            return list(dict.fromkeys(skills))

        tech_keywords = [
            'Python', 'JavaScript', 'TypeScript', 'Java', 'C\\+\\+', 'C#', 'Go', 'Rust', 'Ruby',
            'React', 'Angular', 'Vue', 'Next\\.?js', 'Node\\.?js', 'Express', 'Django', 'Flask',
            'FastAPI', 'Spring', 'ASP\\.NET', 'Laravel', 'Ruby on Rails',
            'AWS', 'Azure', 'GCP', 'Google Cloud', 'DigitalOcean', 'Heroku', 'Vercel',
            'Docker', 'Kubernetes', 'Terraform', 'Ansible', 'Jenkins', 'GitHub Actions',
            'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch', 'DynamoDB', 'Cassandra',
            'GraphQL', 'REST', 'gRPC', 'WebSocket',
            'TensorFlow', 'PyTorch', 'scikit-learn', 'Pandas', 'NumPy',
            'Git', 'Linux', 'Bash', 'PowerShell',
            'HTML', 'CSS', 'SASS', 'Tailwind', 'Bootstrap',
            'Jest', 'Mocha', 'Pytest', 'Selenium', 'Cypress',
            'Kafka', 'RabbitMQ', 'Celery',
            'Nginx', 'Apache', 'IIS',
            'Figma', 'Photoshop', 'Illustrator',
        ]

        found = []
        text_lower = text.lower()
        for keyword in tech_keywords:
            pattern = re.compile(r'\b' + keyword + r'\b', re.I)
            if pattern.search(text):
                clean = keyword.replace('\\', '')
                if clean not in found:
                    found.append(clean)
        return found

    def _extract_education(self, text: str) -> List[Dict[str, Any]]:
        entries = []
        sections = self._extract_sections(text)
        edu_section = None
        for section in sections:
            if section.name in ['education', 'academic', 'university', 'college']:
                edu_section = section
                break

        if edu_section:
            blocks = re.split(r'\n\s*\n', edu_section.content)
            for block in blocks:
                block = block.strip()
                if not block:
                    continue
                entry = {'raw': block, 'degree': '', 'institution': '', 'dates': ''}
                lines = block.split('\n')
                if lines:
                    entry['institution'] = lines[0].strip()
                if len(lines) > 1:
                    entry['degree'] = lines[1].strip()
                dates = self.DATE_PATTERN.search(block)
                if dates:
                    entry['dates'] = dates.group(0)
                entries.append(entry)
        return entries

    def _extract_experience(self, text: str) -> List[Dict[str, Any]]:
        entries = []
        sections = self._extract_sections(text)
        exp_section = None
        for section in sections:
            if section.name in ['experience', 'employment', 'work history', 'professional experience', 'career']:
                exp_section = section
                break

        if exp_section:
            blocks = re.split(r'\n\s*\n', exp_section.content)
            for block in blocks:
                block = block.strip()
                if not block or len(block) < 20:
                    continue
                entry = {'raw': block, 'title': '', 'company': '', 'dates': '', 'bullets': []}
                lines = block.split('\n')
                if lines:
                    title_match = self.EXPERIENCE_PATTERN.search(lines[0])
                    if title_match:
                        entry['title'] = lines[0].strip()
                    else:
                        entry['title'] = lines[0].strip()
                if len(lines) > 1:
                    entry['company'] = lines[1].strip()
                dates = self.DATE_PATTERN.findall(block)
                if dates:
                    date_strs = [d[0] or d[1] or d[2] for d in dates if any(d)]
                    entry['dates'] = ' - '.join(date_strs[:2])
                bullets = re.findall(r'[•\-\*]\s*(.+)', block)
                entry['bullets'] = [b.strip() for b in bullets if len(b.strip()) > 10]
                entries.append(entry)
        return entries

    def _extract_projects(self, text: str) -> List[Dict[str, Any]]:
        entries = []
        sections = self._extract_sections(text)
        proj_section = None
        for section in sections:
            if section.name in ['projects', 'portfolio', 'personal projects', 'key projects']:
                proj_section = section
                break

        if proj_section:
            blocks = re.split(r'\n\s*\n', proj_section.content)
            for block in blocks:
                block = block.strip()
                if not block or len(block) < 10:
                    continue
                entry = {'raw': block, 'name': '', 'description': '', 'technologies': []}
                lines = block.split('\n')
                if lines:
                    entry['name'] = lines[0].strip()
                if len(lines) > 1:
                    entry['description'] = ' '.join(l.strip() for l in lines[1:])
                tech_match = re.search(r'(?:tech|stack|built with|using)[:\s]*(.+)', block, re.I)
                if tech_match:
                    entry['technologies'] = [t.strip() for t in re.split(r'[,;|]', tech_match.group(1))]
                entries.append(entry)
        return entries

    def _extract_certifications(self, text: str) -> List[str]:
        sections = self._extract_sections(text)
        cert_section = None
        for section in sections:
            if section.name in ['certifications', 'certification', 'licenses', 'credentials', 'awards']:
                cert_section = section
                break

        if cert_section:
            certs = []
            for line in cert_section.content.split('\n'):
                line = line.strip()
                if line and len(line) > 3:
                    certs.append(line.lstrip('•-* '))
            return certs
        return []

    def _extract_achievements(self, text: str) -> List[str]:
        achievements = []
        achievement_pattern = re.compile(
            r'(?:increased|decreased|improved|reduced|achieved|delivered|saved|generated|'
            r'led|managed|built|launched|grew|optimized|streamlined|automated)\s+.{20,100}',
            re.I
        )
        for match in achievement_pattern.finditer(text):
            achievements.append(match.group(0).strip())
        return achievements[:10]


resume_parser = ResumeParser()
