import logging
import json
from datetime import datetime
from typing import Dict, Any, List, Optional
from bson import ObjectId

logger = logging.getLogger(__name__)


class MockInterviewer:
    INTERVIEW_TYPES = {
        "hr": {
            "title": "HR Interview",
            "description": "General HR questions about culture fit, motivation, and behavioral topics",
            "question_count": 10,
        },
        "technical": {
            "title": "Technical Interview",
            "description": "Technical questions based on your resume and target role",
            "question_count": 8,
        },
        "behavioral": {
            "title": "Behavioral Interview",
            "description": "STAR method questions about past experiences and soft skills",
            "question_count": 8,
        },
        "resume_based": {
            "title": "Resume-Based Interview",
            "description": "Questions directly derived from your resume content",
            "question_count": 8,
        },
        "jd_based": {
            "title": "Job Description-Based Interview",
            "description": "Questions tailored to a specific job description",
            "question_count": 8,
        },
        "dsa": {
            "title": "DSA Interview",
            "description": "Data structures and algorithms problem-solving",
            "question_count": 6,
        },
        "system_design": {
            "title": "System Design Interview",
            "description": "Architecture and system design questions",
            "question_count": 5,
        },
    }

    DIFFICULTY_LEVELS = {
        "easy": {"label": "Easy", "multiplier": 0.8},
        "medium": {"label": "Medium", "multiplier": 1.0},
        "hard": {"label": "Hard", "multiplier": 1.2},
    }

    QUESTION_GENERATION_PROMPT = """You are an expert technical interviewer. Generate interview questions based on the context.

You MUST respond with valid JSON (no markdown, no code fences). Schema:
{{
  "questions": [
    {{
      "id": "q1",
      "question": "string",
      "category": "string - e.g. technical, behavioral, problem-solving",
      "difficulty": "easy|medium|hard",
      "expected_topics": ["string - key topics a good answer should cover"],
      "tips": "string - brief hint on approach"
    }}
  ]
}}

Rules:
- Generate exactly {count} questions
- Questions should be {difficulty} difficulty
- Tailor to the interview type: {interview_type}
- If resume data is provided, reference specific experience/projects
- If job description is provided, align questions to the role
- Mix theoretical and practical questions
- Include follow-up probes for each question"""

    EVALUATION_PROMPT = """You are an expert interview evaluator. Score the candidate's answer and provide detailed feedback.

You MUST respond with valid JSON (no markdown, no code fences). Schema:
{{
  "score": number (0-100),
  "communication_score": number (0-100),
  "technical_score": number (0-100),
  "confidence_score": number (0-100),
  "strengths": ["string"],
  "weaknesses": ["string"],
  "improvement_suggestions": ["string"],
  "better_answer_example": "string - a model answer for comparison",
  "follow_up_probes": ["string - deeper questions to test understanding"],
  "category_feedback": {{
    "relevance": "string",
    "depth": "string",
    "clarity": "string"
  }}
}}

Rules:
- Score based on: relevance, depth, clarity, technical accuracy, communication
- Be constructive but honest
- Provide a concrete model answer
- Suggest specific improvements
- Consider the difficulty level of the question"""

    REPORT_PROMPT = """Generate a comprehensive interview performance report based on all answers.

You MUST respond with valid JSON (no markdown, no code fences). Schema:
{
  "overall_score": number (0-100),
  "communication_score": number (0-100),
  "technical_score": number (0-100),
  "confidence_score": number (0-100),
  "grade": "A+|A|B+|B|C+|C|D|F",
  "summary": "string - 2-3 sentence overall assessment",
  "top_strengths": ["string - top 3 strengths"],
  "areas_for_improvement": ["string - top 3 areas"],
  "detailed_feedback": {
    "communication": "string",
    "technical_knowledge": "string",
    "problem_solving": "string",
    "confidence": "string"
  },
  "action_items": [
    {"priority": "high|medium|low", "action": "string", "resource": "string or null"}
  ],
  "recommended_resources": [
    {"title": "string", "url": "string", "type": "youtube|docs|practice"}
  ]
}"""

    async def generate_questions(
        self,
        interview_type: str,
        difficulty: str,
        count: int,
        resume_data: Optional[Dict] = None,
        job_description: Optional[str] = None,
        company: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        from services.llm_client import llm_client

        type_info = self.INTERVIEW_TYPES.get(interview_type, self.INTERVIEW_TYPES["technical"])
        diff_info = self.DIFFICULTY_LEVELS.get(difficulty, self.DIFFICULTY_LEVELS["medium"])

        context_parts = [f"Interview Type: {type_info['title']} ({type_info['description']})"]
        context_parts.append(f"Difficulty: {diff_info['label']}")
        context_parts.append(f"Number of questions: {count}")

        if company:
            context_parts.append(f"Target Company: {company}")

        if resume_data:
            skills = resume_data.get("skills", [])
            experience = resume_data.get("experience", [])
            context_parts.append(f"Candidate Skills: {', '.join(skills[:20])}")
            if experience:
                exp_summary = "; ".join([f"{e.get('title', '')} at {e.get('company', '')}" for e in experience[:3]])
                context_parts.append(f"Experience: {exp_summary}")

        if job_description:
            context_parts.append(f"\nJob Description:\n{job_description[:2000]}")

        prompt = self.QUESTION_GENERATION_PROMPT.format(
            count=count,
            difficulty=diff_info["label"],
            interview_type=type_info["title"],
        )

        messages = [
            {"role": "system", "content": prompt},
            {"role": "user", "content": "\n".join(context_parts)},
        ]

        response = await llm_client.chat_completion(messages, max_tokens=2000)

        try:
            cleaned = response.strip()
            if cleaned.startswith("```"):
                lines = cleaned.split("\n")
                lines = [l for l in lines if not l.strip().startswith("```")]
                cleaned = "\n".join(lines)
            cleaned = cleaned.strip()
            data = json.loads(cleaned)
            questions = data.get("questions", [])
        except json.JSONDecodeError:
            import re
            json_match = re.search(r'\{[\s\S]*"questions"[\s\S]*\}', response)
            if json_match:
                try:
                    data = json.loads(json_match.group())
                    questions = data.get("questions", [])
                except json.JSONDecodeError:
                    questions = []
            else:
                start = response.find("{")
                end = response.rfind("}") + 1
                if start != -1 and end > start:
                    try:
                        data = json.loads(response[start:end])
                        questions = data.get("questions", [])
                    except json.JSONDecodeError:
                        questions = []
                else:
                    questions = []

        if not questions:
            questions = [
                {"id": "q1", "question": "Tell me about yourself and your background.", "category": "behavioral", "difficulty": "easy", "expected_topics": ["background", "experience"], "tips": "Be concise and relevant"}
            ]

        return questions

    async def evaluate_answer(
        self,
        question: Dict[str, Any],
        answer: str,
        interview_type: str,
        difficulty: str,
    ) -> Dict[str, Any]:
        from services.llm_client import llm_client

        messages = [
            {"role": "system", "content": self.EVALUATION_PROMPT},
            {
                "role": "user",
                "content": f"Question: {question.get('question', '')}\n"
                f"Expected Topics: {json.dumps(question.get('expected_topics', []))}\n"
                f"Difficulty: {difficulty}\n"
                f"Interview Type: {interview_type}\n"
                f"Candidate's Answer: {answer}",
            },
        ]

        response = await llm_client.chat_completion(messages, max_tokens=2000)

        try:
            cleaned = response.strip()
            if cleaned.startswith("```"):
                lines = cleaned.split("\n")
                lines = [l for l in lines if not l.strip().startswith("```")]
                cleaned = "\n".join(lines)
            return json.loads(cleaned)
        except json.JSONDecodeError:
            start = response.find("{")
            end = response.rfind("}") + 1
            if start != -1 and end > start:
                return json.loads(response[start:end])
            return {
                "score": 50,
                "communication_score": 50,
                "technical_score": 50,
                "confidence_score": 50,
                "strengths": [],
                "weaknesses": ["Could not fully evaluate the answer"],
                "improvement_suggestions": ["Try providing more structured answers"],
                "better_answer_example": "",
                "follow_up_probes": [],
                "category_feedback": {},
            }

    async def generate_report(
        self,
        session_data: Dict[str, Any],
        answers: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        from services.llm_client import llm_client

        qa_summary = []
        for i, answer_data in enumerate(answers):
            q = answer_data.get("question", {})
            qa_summary.append(
                {
                    "question": q.get("question", ""),
                    "answer": answer_data.get("answer", ""),
                    "score": answer_data.get("evaluation", {}).get("score", 0),
                    "strengths": answer_data.get("evaluation", {}).get("strengths", []),
                    "weaknesses": answer_data.get("evaluation", {}).get("weaknesses", []),
                }
            )

        messages = [
            {"role": "system", "content": self.REPORT_PROMPT},
            {
                "role": "user",
                "content": f"Interview Type: {session_data.get('interview_type', '')}\n"
                f"Difficulty: {session_data.get('difficulty', '')}\n"
                f"Company: {session_data.get('company', 'N/A')}\n"
                f"Questions and Answers:\n{json.dumps(qa_summary, indent=2)}",
            },
        ]

        response = await llm_client.chat_completion(messages, max_tokens=2000)

        try:
            cleaned = response.strip()
            if cleaned.startswith("```"):
                lines = cleaned.split("\n")
                lines = [l for l in lines if not l.strip().startswith("```")]
                cleaned = "\n".join(lines)
            return json.loads(cleaned)
        except json.JSONDecodeError:
            start = response.find("{")
            end = response.rfind("}") + 1
            if start != -1 and end > start:
                return json.loads(response[start:end])
            scores = [a.get("evaluation", {}).get("score", 50) for a in answers]
            avg = sum(scores) // len(scores) if scores else 50
            return {
                "overall_score": avg,
                "communication_score": avg,
                "technical_score": avg,
                "confidence_score": avg,
                "grade": "B" if avg >= 70 else "C" if avg >= 50 else "D",
                "summary": "Interview completed. Review individual question feedback for details.",
                "top_strengths": [],
                "areas_for_improvement": [],
                "detailed_feedback": {},
                "action_items": [],
                "recommended_resources": [],
            }


mock_interviewer = MockInterviewer()
