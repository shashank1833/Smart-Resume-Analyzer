import logging
import json
from datetime import datetime
from typing import Dict, Any, List, Optional
from bson import ObjectId

logger = logging.getLogger(__name__)


class LearningRoadmapGenerator:
    SYSTEM_PROMPT = """You are an expert learning roadmap generator. Create a concise, actionable learning plan for missing skills.

Respond with ONLY valid JSON (no markdown, no code fences). Schema:
{
  "title": "string",
  "description": "string - 1-2 sentences",
  "target_role": "string",
  "existing_skills": ["string"],
  "missing_skills": [
    {
      "skill": "string",
      "priority": "high|medium|low",
      "reason": "string - one sentence why needed",
      "learning_path": [
        {"week": number, "title": "string", "goals": ["string - 2-3 goals"], "practice": "string - one activity"}
      ],
      "resources": {
        "documentation": [{"title": "string", "url": "string", "description": "string"}],
        "videos": [{"title": "string", "url": "string", "channel": "string", "duration": "string"}],
        "practice": [{"title": "string", "url": "string", "type": "string"}]
      }
    }
  ],
  "total_weeks": number,
  "estimated_daily_hours": number,
  "completion_message": "string"
}

Rules:
- Provide exactly 2 documentation links and 2 video links per missing skill
- Use real URLs from: MDN, official docs, freeCodeCamp, YouTube (Traversy Media, Fireship, Net Ninja)
- Keep learning paths to 1-2 weeks each
- Be concise - this must fit in a compact JSON response"""

    ROLE_REQUIRED_SKILLS = {
        "frontend_developer": ["HTML", "CSS", "JavaScript", "React", "TypeScript", "Git", "Responsive Design", "REST APIs", "Testing"],
        "backend_developer": ["Python", "SQL", "REST APIs", "Git", "Docker", "Cloud", "Authentication", "Caching", "Testing"],
        "full_stack_developer": ["HTML", "CSS", "JavaScript", "React", "Node.js", "SQL", "Git", "REST APIs", "Docker", "Testing"],
        "ai_engineer": ["Python", "Linear Algebra", "Statistics", "Machine Learning", "Deep Learning", "NLP", "TensorFlow", "Data Processing"],
        "data_scientist": ["Python", "SQL", "Statistics", "Pandas", "NumPy", "Visualization", "Machine Learning", "Jupyter"],
        "devops_engineer": ["Linux", "Git", "Docker", "CI/CD", "Cloud (AWS/Azure/GCP)", "Terraform", "Monitoring", "Scripting"],
        "cloud_engineer": ["Linux", "Networking", "AWS/Azure/GCP", "Terraform", "Docker", "Security", "Load Balancing", "Storage"],
        "mobile_developer": ["Dart/React Native", "UI/UX", "State Management", "REST APIs", "Testing", "App Store Deployment"],
        "cybersecurity_engineer": ["Networking", "Linux", "Security Tools", "Scripting", "Cryptography", "Compliance", "Penetration Testing"],
    }

    def _find_missing_skills(self, current_skills: List[str], target_role: str) -> List[str]:
        required = self.ROLE_REQUIRED_SKILLS.get(target_role, [])
        current_lower = {s.lower().strip() for s in current_skills}
        missing = []
        for req in required:
            found = False
            for cs in current_lower:
                if req.lower() in cs or cs in req.lower():
                    found = True
                    break
            if not found:
                missing.append(req)
        return missing

    async def generate_roadmap(
        self,
        target_role: str,
        resume_data: Optional[Dict] = None,
        additional_context: Optional[str] = None,
    ) -> Dict[str, Any]:
        from services.llm_client import llm_client

        current_skills = []
        experience = []
        education = []

        if resume_data:
            current_skills = resume_data.get("skills", [])
            experience = resume_data.get("experience", [])
            education = resume_data.get("education", [])

        missing_skills = self._find_missing_skills(current_skills, target_role)

        context_parts = [
            f"Target Role: {target_role}",
            f"\nUser's EXISTING Skills (DO NOT include as missing): {', '.join(current_skills[:20]) if current_skills else 'None'}",
            f"\nMISSING Skills (limit to top 3 most important): {', '.join(missing_skills[:5])}",
        ]

        if experience:
            exp_summary = "; ".join([f"{e.get('title', e.get('position', ''))} at {e.get('company', '')}" for e in experience[:3]])
            context_parts.append(f"\nUser's Experience: {exp_summary}")

        if education:
            degrees = [e.get("degree", "") for e in education[:2]]
            context_parts.append(f"Education: {', '.join(degrees)}")

        if additional_context:
            context_parts.append(f"\nAdditional context from user: {additional_context}")

        context_parts.append(f"\nIMPORTANT: The user already knows: {', '.join(current_skills[:20]) if current_skills else 'basic fundamentals'}. Focus ONLY on the top 3 most important missing skills. For each skill provide 1 doc link, 1 video link, 1 practice link. Be very concise.")

        messages = [
            {"role": "system", "content": self.SYSTEM_PROMPT},
            {"role": "user", "content": "\n".join(context_parts)},
        ]

        response = await llm_client.chat_completion(messages, max_tokens=4000)

        try:
            cleaned = response.strip()
            if cleaned.startswith("```"):
                lines = cleaned.split("\n")
                lines = [l for l in lines if not l.strip().startswith("```")]
                cleaned = "\n".join(lines)
            roadmap_data = json.loads(cleaned)
        except json.JSONDecodeError:
            start = response.find("{")
            end = response.rfind("}") + 1
            if start != -1 and end > start:
                fragment = response[start:end]
                try:
                    roadmap_data = json.loads(fragment)
                except json.JSONDecodeError:
                    try:
                        roadmap_data = json.loads(fragment.rstrip().rstrip(","))
                        if "missing_skills" in roadmap_data:
                            for skill in roadmap_data["missing_skills"]:
                                if "learning_path" not in skill:
                                    skill["learning_path"] = []
                                if "resources" not in skill:
                                    skill["resources"] = {"documentation": [], "videos": [], "practice": []}
                    except json.JSONDecodeError:
                        raise ValueError(f"LLM returned invalid JSON roadmap (truncated at {len(response)} chars)")
            else:
                raise ValueError("LLM did not return valid JSON roadmap")

        roadmap_data["id"] = str(ObjectId())
        roadmap_data["target_role"] = target_role
        roadmap_data["existing_skills"] = current_skills
        roadmap_data["missing_skills_input"] = missing_skills
        roadmap_data["created_at"] = datetime.utcnow().isoformat()
        roadmap_data["updated_at"] = datetime.utcnow().isoformat()
        roadmap_data["progress"] = {
            "completed_skills": [],
            "percentage": 0,
        }

        return roadmap_data


learning_roadmap_generator = LearningRoadmapGenerator()
