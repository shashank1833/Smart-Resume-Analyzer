import os
import logging
import json
import httpx

logger = logging.getLogger(__name__)

OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "")
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
EMERGENT_URL = "https://integrations.emergentagent.com/llm/v1/chat/completions"


class LLMClient:
    MODEL = "openai/gpt-4.1"

    def _get_config(self):
        if EMERGENT_LLM_KEY:
            return EMERGENT_URL, EMERGENT_LLM_KEY, "gpt-4.1"
        elif OPENROUTER_API_KEY:
            return OPENROUTER_URL, OPENROUTER_API_KEY, self.MODEL
        else:
            raise ValueError("No LLM API key configured (set EMERGENT_LLM_KEY or OPENROUTER_API_KEY)")

    async def chat_completion(
        self,
        messages: list,
        max_tokens: int = 1500,
        temperature: float = 0.7,
    ) -> str:
        url, api_key, model = self._get_config()

        try:
            async with httpx.AsyncClient(timeout=120) as client:
                response = await client.post(
                    url,
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                        "HTTP-Referer": "http://localhost:3000",
                        "X-Title": "Smart Resume Analyzer",
                    },
                    json={
                        "model": model,
                        "messages": messages,
                        "max_tokens": max_tokens,
                        "temperature": temperature,
                    },
                )
                data = response.json()
                if response.status_code != 200:
                    logger.error(f"LLM API error ({response.status_code}): {data}")
                    raise ValueError(f"LLM API error: {data}")
                logger.debug(f"LLM raw response: {json.dumps(data)[:500]}")
                choices = data.get("choices", [])
                if choices:
                    msg = choices[0].get("message", {})
                    return msg.get("content") or msg.get("text") or ""
                return ""
        except httpx.HTTPStatusError as e:
            error_body = e.response.text
            logger.error(f"LLM API error ({e.response.status_code}): {error_body}")
            raise
        except Exception as e:
            logger.error(f"LLM API error: {e}")
            raise


llm_client = LLMClient()
