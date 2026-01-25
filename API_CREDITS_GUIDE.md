# API Credits & Error Handling Guide 💳

## Understanding API Credits

This application uses AI features that require **API credits** from your Emergent account. Here's what you need to know:

---

## What Happens with Zero Credits? ❌

### Resume Analysis (AI-Powered)
**If you have zero credits:**
- ❌ Resume analysis will **FAIL**
- You'll receive error: **"Insufficient credits"** (HTTP 402)
- Error message: *"You have run out of API credits. Please top up your Emergent account or add credits to continue using AI features."*

**What you CAN still do:**
- ✅ Upload resumes (PDF extraction still works)
- ✅ View uploaded resumes
- ✅ Delete resumes
- ✅ Basic ATS scoring (keyword-based, no AI)

### Job Matching (Hybrid: AI + Basic)
**If you have zero credits:**
- ⚠️ Job matching will use **FALLBACK MODE**
- Basic algorithm-based matching (50% accuracy)
- Pre-defined ATS tips (not personalized)
- Error message: *"You have run out of API credits. The job matching used basic algorithms."*

---

## Error Codes You Might See

### 1. **402 - Insufficient Credits**
```json
{
  "error": "Insufficient credits",
  "message": "You have run out of API credits. Please top up your Emergent account.",
  "code": "INSUFFICIENT_CREDITS"
}
```

**Solution:**
- Top up your Emergent account
- Get API credits from: [Your Emergent Dashboard]
- Or use a valid API key with available credits

---

### 2. **401 - Invalid API Key**
```json
{
  "error": "Authentication failed",
  "message": "Invalid API key. Please check your EMERGENT_LLM_KEY in the .env file.",
  "code": "INVALID_API_KEY"
}
```

**Solution:**
- Check your `.env` file
- Verify `EMERGENT_LLM_KEY` is correct
- Get a new key from your Emergent profile

---

### 3. **400 - Missing API Key**
```json
{
  "error": "API key not configured",
  "message": "EMERGENT_LLM_KEY is not set. Please configure your API key in the .env file.",
  "code": "MISSING_API_KEY"
}
```

**Solution:**
- Add `EMERGENT_LLM_KEY` to your `/app/backend/.env` file
- Get key from: Profile → Universal Key

---

### 4. **429 - Rate Limit Exceeded**
```json
{
  "error": "Rate limit exceeded",
  "message": "Too many requests. Please wait a moment and try again.",
  "code": "RATE_LIMIT_EXCEEDED"
}
```

**Solution:**
- Wait 30-60 seconds
- Reduce frequency of API calls
- Check your rate limits in Emergent dashboard

---

### 5. **500 - Analysis Error**
```json
{
  "error": "Analysis failed",
  "message": "Resume analysis failed: [specific error]",
  "code": "ANALYSIS_ERROR"
}
```

**Solution:**
- Check backend logs for details
- Verify your resume PDF is valid
- Try again after a moment

---

## How to Get API Credits

### Option 1: Use Emergent Universal Key (Recommended)
1. Log into your Emergent account
2. Go to **Profile** → **Universal Key**
3. Copy the key
4. Add to `.env` file:
   ```env
   EMERGENT_LLM_KEY=your-key-here
   ```

### Option 2: Use Your Own OpenAI API Key
You can modify the code to use your own OpenAI API key directly:

```python
# Instead of:
chat = LlmChat(api_key=EMERGENT_LLM_KEY, ...).with_model("openai", "gpt-5.2")

# Use:
from openai import AsyncOpenAI
client = AsyncOpenAI(api_key=YOUR_OPENAI_KEY)
```

---

## Features That Require Credits

| Feature | Credits Required | Fallback Available? |
|---------|-----------------|---------------------|
| Resume Analysis | ✅ Yes | ❌ No (will fail) |
| Job Matching (AI tips) | ✅ Yes | ✅ Yes (basic mode) |
| Bulk Matching | ✅ Yes | ✅ Yes (basic mode) |
| PDF Extraction | ❌ No | N/A (always works) |
| ATS Scoring | ❌ No | N/A (always works) |

---

## Error Handling in Frontend

When you receive an error, check the `code` field:

```javascript
try {
  const response = await fetch('/api/resumes/123/analyze');
  const data = await response.json();
} catch (error) {
  if (error.code === 'INSUFFICIENT_CREDITS') {
    // Show "Top up credits" button
    alert('Please add credits to your Emergent account');
  } else if (error.code === 'INVALID_API_KEY') {
    // Show API key setup instructions
    alert('Please configure your API key');
  }
}
```

---

## Testing Without Credits

For development/testing without credits:

### 1. **Use Mock Data**
Comment out AI calls and use mock responses:

```python
# Mock analysis data
analysis = ResumeAnalysis(
    technical_skills=["Python", "JavaScript"],
    soft_skills=["Communication"],
    certifications=[],
    tools_and_frameworks=["React", "FastAPI"],
    years_of_experience=3,
    education=[{"degree": "B.S. Computer Science", "institution": "University"}],
    domain_expertise=["Web Development"],
    summary="Experienced developer",
    ats_analysis=calculate_ats_score(raw_text, {})
)
```

### 2. **Use Free Alternative APIs**
- Use Hugging Face free tier
- Use local LLMs (Ollama)
- Use GPT-3.5-turbo (cheaper)

---

## Cost Estimation

Approximate API costs per operation:

| Operation | Tokens Used | Estimated Cost (USD) |
|-----------|-------------|---------------------|
| Resume Analysis | ~2,000 tokens | $0.01 - $0.02 |
| Job Match (AI tips) | ~500 tokens | $0.005 - $0.01 |
| Bulk Match (20 jobs) | ~10,000 tokens | $0.10 - $0.20 |

**Note:** Actual costs depend on your provider and pricing tier.

---

## Monitoring Credit Usage

### Check Remaining Credits:
1. Log into Emergent Dashboard
2. Go to **Usage** or **Billing**
3. View remaining credits and usage history

### Set Up Alerts:
- Configure low credit warnings
- Get notified at 20% remaining
- Set up auto-reload (if available)

---

## Best Practices

1. **Cache Analysis Results**
   - Don't re-analyze the same resume multiple times
   - Store analysis in database (already implemented)

2. **Batch Operations**
   - Use bulk matching instead of individual matches
   - Reduces API calls and costs

3. **Graceful Degradation**
   - App continues to work without AI features
   - Basic ATS scoring always available

4. **Error Handling**
   - Always show user-friendly error messages
   - Provide clear next steps
   - Log errors for debugging

---

## Troubleshooting

### "Analysis keeps failing"
1. Check if API key is set in `.env`
2. Verify you have credits remaining
3. Check backend logs: `tail -f /var/log/supervisor/backend.err.log`
4. Test API key manually:
   ```bash
   python -c "from emergentintegrations.llm.chat import LlmChat, UserMessage; chat = LlmChat(api_key='YOUR_KEY').with_model('openai', 'gpt-5.2'); print('Key works!')"
   ```

### "Rate limit errors"
- Wait 60 seconds between requests
- Reduce concurrent operations
- Contact Emergent support for higher limits

### "Invalid API key"
- Double-check `.env` file
- Regenerate key in Emergent dashboard
- Restart backend server after changing key

---

## Support

- **Emergent Support:** support@emergent.ai (or check your dashboard)
- **Check Status:** https://status.emergent.ai (if available)
- **Documentation:** Refer to Emergent API docs

---

**Remember:** Always handle API errors gracefully and provide clear feedback to users! 🚀
