import logging
import json
from datetime import datetime
from typing import Dict, Any, List, Optional
from bson import ObjectId

logger = logging.getLogger(__name__)


class CareerAdvisor:
    SYSTEM_PROMPT = """You are an expert AI Career Advisor specializing in tech careers. You have deep knowledge of:
- Software engineering roles (frontend, backend, full-stack, mobile, DevOps, cloud, AI/ML, cybersecurity)
- Tech industry trends and job market dynamics
- Resume optimization and interview preparation
- Skill development paths and learning resources
- Salary expectations and career growth trajectories
- Company hiring practices and culture

IMPORTANT RULES:
1. Always provide personalized advice based on the user's resume, skills, and experience.
2. Be specific and actionable — avoid generic advice.
3. Use Markdown formatting for readability (headers, bullet points, bold text).
4. If you don't know something specific, say so honestly.
5. Keep responses concise but thorough.
6. Ask clarifying questions when needed.
7. Suggest concrete next steps the user can take.
8. Reference their specific skills, projects, and experience from their resume."""

    def _build_context_from_resume(self, resume_data: Dict[str, Any]) -> str:
        if not resume_data:
            return "No resume data available for this user."

        context_parts = []

        if resume_data.get("name"):
            context_parts.append(f"Name: {resume_data['name']}")
        if resume_data.get("email"):
            context_parts.append(f"Email: {resume_data['email']}")

        skills = resume_data.get("skills", [])
        if skills:
            context_parts.append(f"Skills: {', '.join(skills[:30])}")

        education = resume_data.get("education", [])
        if education:
            edu_lines = []
            for edu in education[:3]:
                degree = edu.get("degree", "")
                school = edu.get("school", edu.get("institution", ""))
                dates = edu.get("dates", edu.get("date", ""))
                edu_lines.append(f"  - {degree} at {school} ({dates})")
            context_parts.append("Education:\n" + "\n".join(edu_lines))

        experience = resume_data.get("experience", [])
        if experience:
            exp_lines = []
            for exp in experience[:5]:
                title = exp.get("title", exp.get("position", ""))
                company = exp.get("company", "")
                dates = exp.get("dates", exp.get("date", ""))
                exp_lines.append(f"  - {title} at {company} ({dates})")
            context_parts.append("Experience:\n" + "\n".join(exp_lines))

        projects = resume_data.get("projects", [])
        if projects:
            proj_lines = []
            for proj in projects[:5]:
                name = proj.get("name", "")
                desc = proj.get("description", "")
                proj_lines.append(f"  - {name}: {desc[:100]}")
            context_parts.append("Projects:\n" + "\n".join(proj_lines))

        certifications = resume_data.get("certifications", [])
        if certifications:
            cert_lines = [f"  - {c.get('name', c) if isinstance(c, dict) else c}" for c in certifications[:5]]
            context_parts.append("Certifications:\n" + "\n".join(cert_lines))

        return "\n".join(context_parts) if context_parts else "No resume data available."

    def _build_context_from_ats(self, ats_data: Dict[str, Any]) -> str:
        if not ats_data:
            return ""
        parts = []
        overall = ats_data.get("overall_score", ats_data.get("overall", 0))
        parts.append(f"ATS Score: {overall}/100")
        categories = ats_data.get("categories", {})
        if categories:
            for cat, score in list(categories.items())[:5]:
                if isinstance(score, dict):
                    parts.append(f"  - {cat}: {score.get('score', 0)}/100")
                else:
                    parts.append(f"  - {cat}: {score}/100")
        issues = ats_data.get("issues", [])
        if issues:
            issue_texts = [f"  - {i.get('message', i) if isinstance(i, dict) else i}" for i in issues[:5]]
            parts.append("Issues:\n" + "\n".join(issue_texts))
        return "\n".join(parts)

    def _build_context_from_skill_gap(self, skill_gap_data: Dict[str, Any]) -> str:
        if not skill_gap_data:
            return ""
        parts = []
        missing = skill_gap_data.get("missing_skills", [])
        if missing:
            parts.append(f"Missing Skills: {', '.join(missing[:15])}")
        recommended = skill_gap_data.get("recommended_resources", [])
        if recommended:
            res_lines = [f"  - {r.get('name', r.get('title', ''))}: {r.get('url', r.get('link', ''))}" for r in recommended[:5]]
            parts.append("Recommended Learning:\n" + "\n".join(res_lines))
        return "\n".join(parts)

    async def get_response(
        self,
        user_message: str,
        conversation_history: List[Dict[str, str]],
        resume_data: Optional[Dict] = None,
        ats_data: Optional[Dict] = None,
        skill_gap_data: Optional[Dict] = None,
    ) -> str:
        from services.llm_client import llm_client

        resume_context = self._build_context_from_resume(resume_data)
        ats_context = self._build_context_from_ats(ats_data)
        skill_gap_context = self._build_context_from_skill_gap(skill_gap_data)

        full_system = self.SYSTEM_PROMPT
        if resume_context:
            full_system += f"\n\nUSER'S RESUME DATA:\n{resume_context}"
        if ats_context:
            full_system += f"\n\nUSER'S ATS ANALYSIS:\n{ats_context}"
        if skill_gap_context:
            full_system += f"\n\nUSER'S SKILL GAP ANALYSIS:\n{skill_gap_context}"

        messages = [{"role": "system", "content": full_system}]
        for msg in conversation_history[-20:]:
            messages.append({"role": msg["role"], "content": msg["content"]})
        messages.append({"role": "user", "content": user_message})

        response = await llm_client.chat_completion(messages, max_tokens=1500)
        return response


career_advisor = CareerAdvisor()
