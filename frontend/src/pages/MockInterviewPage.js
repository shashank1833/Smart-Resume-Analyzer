import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { ArrowLeft, Loader2, Mic, MicOff, Clock, ChevronRight, SkipForward, CheckCircle2, AlertCircle, BarChart3, Target, MessageSquare, Brain, Sparkles, Trash2, History, Play } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const INTERVIEW_TYPES = [
  { value: 'hr', label: 'HR Interview', icon: '👔', desc: 'Culture fit, motivation, behavioral' },
  { value: 'technical', label: 'Technical Interview', icon: '💻', desc: 'Technical knowledge & problem solving' },
  { value: 'behavioral', label: 'Behavioral Interview', icon: '🤝', desc: 'STAR method, past experiences' },
  { value: 'resume_based', label: 'Resume-Based', icon: '📄', desc: 'Questions from your resume' },
  { value: 'dsa', label: 'DSA Interview', icon: '🧮', desc: 'Data structures & algorithms' },
  { value: 'system_design', label: 'System Design', icon: '🏗️', desc: 'Architecture & system design' },
];

const DIFFICULTIES = [
  { value: 'easy', label: 'Easy', color: 'text-green-500' },
  { value: 'medium', label: 'Medium', color: 'text-yellow-500' },
  { value: 'hard', label: 'Hard', color: 'text-red-500' },
];

export const MockInterviewPage = () => {
  const navigate = useNavigate();
  const [view, setView] = useState('setup');
  const [interviewType, setInterviewType] = useState('technical');
  const [difficulty, setDifficulty] = useState('medium');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [session, setSession] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [answer, setAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [report, setReport] = useState(null);
  const [timer, setTimer] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const timerRef = useRef(null);
  const textareaRef = useRef(null);

  const loadHistory = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/interviews`);
      setHistory(res.data);
    } catch (err) { /* ignore */ } finally { setLoadingHistory(false); }
  }, []);

  useEffect(() => { loadHistory(); }, [loadHistory]);
  useEffect(() => {
    if (view === 'interview' && !evaluating) {
      timerRef.current = setInterval(() => setTimer(prev => prev + 1), 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [view, evaluating]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const startInterview = async () => {
    try {
      const res = await axios.post(`${API}/interviews/start`, {
        interview_type: interviewType,
        difficulty,
        company: company || null,
        job_description: jobDescription || null,
      });
      setSession(res.data);
      setCurrentQuestion(res.data.questions[0]);
      setView('interview');
      setTimer(0);
      setAnswer('');
      setEvaluation(null);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to start interview');
    }
  };

  const submitAnswer = async () => {
    if (!answer.trim()) { toast.error('Please provide an answer'); return; }
    setEvaluating(true);
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      const res = await axios.post(`${API}/interviews/${session.id}/answer`, {
        question_id: currentQuestion.id,
        answer: answer.trim(),
      });
      setEvaluation(res.data.evaluation);

      if (res.data.status === 'completed') {
        setTimeout(() => finishInterview(), 2000);
      }
    } catch (err) {
      toast.error('Failed to evaluate answer');
    } finally {
      setEvaluating(false);
    }
  };

  const nextQuestion = () => {
    const nextIdx = session.current_question_index + 1;
    if (nextIdx < session.questions.length) {
      setCurrentQuestion(session.questions[nextIdx]);
      setAnswer('');
      setEvaluation(null);
      setTimer(0);
      setSession(prev => ({ ...prev, current_question_index: nextIdx }));
      textareaRef.current?.focus();
    }
  };

  const skipQuestion = () => {
    const nextIdx = session.current_question_index + 1;
    if (nextIdx < session.questions.length) {
      setCurrentQuestion(session.questions[nextIdx]);
      setAnswer('');
      setEvaluation(null);
      setTimer(0);
      setSession(prev => ({ ...prev, current_question_index: nextIdx }));
      textareaRef.current?.focus();
    }
  };

  const finishInterview = async () => {
    try {
      const res = await axios.post(`${API}/interviews/${session.id}/finish`);
      setReport(res.data);
      setView('report');
      loadHistory();
    } catch (err) {
      toast.error('Failed to generate report');
    }
  };

  const deleteInterview = async (id, e) => {
    e.stopPropagation();
    try {
      await axios.delete(`${API}/interviews/${id}`);
      setHistory(prev => prev.filter(h => h.id !== id));
    } catch (err) { /* ignore */ }
  };

  const toggleVoice = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      toast.error('Speech recognition not supported in this browser');
      return;
    }
    if (isRecording) {
      setIsRecording(false);
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map(r => r[0].transcript).join(' ');
      setAnswer(prev => prev + ' ' + transcript);
    };
    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);
    recognition.start();
    setIsRecording(true);
    window._recognition = recognition;
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getGradeColor = (grade) => {
    if (grade?.startsWith('A')) return 'bg-green-500';
    if (grade?.startsWith('B')) return 'bg-bark-600';
    if (grade?.startsWith('C')) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  // --- Setup View ---
  if (view === 'setup') {
    return (
      <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 mb-6 text-sm text-bark-400 hover:text-bark-800 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="mb-8">
            <h1 className="text-3xl font-heading font-bold flex items-center gap-3 text-bark-800">
              <Target className="w-8 h-8 text-bark-600" /> AI Mock Interview
            </h1>
            <p className="mt-2 text-bark-400">
              Practice interviews with AI-powered evaluation and feedback
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
              <CardHeader>
                <CardTitle className="text-bark-800">Interview Setup</CardTitle>
                <CardDescription className="text-bark-400">Configure your mock interview</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div>
                  <Label className="text-bark-600">Interview Type</Label>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {INTERVIEW_TYPES.map(t => (
                      <button key={t.value} onClick={() => setInterviewType(t.value)}
                        className={`p-3 rounded-xl border text-left text-sm transition-all ${
                          interviewType === t.value
                            ? 'border-bark-800 bg-cream-100'
                            : 'border-cream-200 hover:border-bark-400'
                        }`}>
                        <span className="text-lg">{t.icon}</span>
                        <p className="font-medium mt-1 text-bark-800">{t.label}</p>
                        <p className="text-xs text-bark-400">{t.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="text-bark-600">Difficulty</Label>
                  <div className="flex gap-2 mt-2">
                    {DIFFICULTIES.map(d => (
                      <button key={d.value} onClick={() => setDifficulty(d.value)}
                        className={`flex-1 p-2.5 rounded-xl border text-sm font-medium transition-all ${
                          difficulty === d.value
                            ? 'border-bark-800 bg-cream-100'
                            : 'border-cream-200 hover:border-bark-400'
                        } ${d.color}`}>
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="text-bark-600">Target Company (optional)</Label>
                  <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g., Google, Meta, Amazon"
                    className="mt-1 bg-cream-50 border-cream-200 rounded-xl h-11 focus:border-bark-400 focus:ring-bark-400/20" />
                </div>
                <div>
                  <Label className="text-bark-600">Job Description (optional)</Label>
                  <textarea value={jobDescription} onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the job description for tailored questions..." rows={4}
                    className="w-full mt-1 bg-cream-50 border border-cream-200 rounded-xl p-3 text-sm resize-none text-bark-800 focus:border-bark-400 focus:ring-bark-400/20 focus:outline-none focus:ring-2" />
                </div>
                <Button onClick={startInterview} className="w-full bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]" size="lg">
                  <Play className="w-4 h-4 mr-2" /> Start Interview
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-bark-800">
                  <History className="w-5 h-5" /> Past Interviews
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingHistory ? (
                  <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-bark-400" /></div>
                ) : history.length === 0 ? (
                  <p className="text-center py-8 text-sm text-bark-400">No past interviews</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {history.slice(0, 10).map(h => (
                      <div key={h.id} className="flex items-center justify-between p-3 rounded-xl text-sm bg-cream-50 border border-cream-200/60">
                        <div>
                          <p className="font-medium text-bark-800">
                            {INTERVIEW_TYPES.find(t => t.value === h.interview_type)?.label || h.interview_type}
                          </p>
                          <p className="text-xs text-bark-400">
                            {h.difficulty} • {new Date(h.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {h.report && (
                            <span className={`font-bold ${getScoreColor(h.report.overall_score)}`}>
                              {h.report.overall_score}
                            </span>
                          )}
                          <button onClick={(e) => deleteInterview(h.id, e)} className="text-bark-400 hover:text-red-500">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // --- Interview View ---
  if (view === 'interview' && currentQuestion) {
    const qIdx = session.current_question_index;
    const totalQ = session.questions.length;

    return (
      <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium px-3 py-1 rounded-full bg-cream-100 text-bark-600">
                {INTERVIEW_TYPES.find(t => t.value === interviewType)?.label}
              </span>
              <span className="text-sm text-bark-400">
                {difficulty} difficulty
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1 text-sm font-mono text-bark-600">
                <Clock className="w-4 h-4" /> {formatTime(timer)}
              </span>
              <span className="text-sm font-medium text-bark-600">
                {qIdx + 1}/{totalQ}
              </span>
            </div>
          </div>

          <div className="w-full h-2 rounded-full mb-6 overflow-hidden bg-cream-200">
            <div className="h-full bg-bark-800 rounded-full transition-all"
              style={{ width: `${((qIdx + 1) / totalQ) * 100}%` }} />
          </div>

          <Card className="mb-4 bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardHeader>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                  currentQuestion.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                  currentQuestion.difficulty === 'hard' ? 'bg-red-100 text-red-700' :
                  'bg-yellow-100 text-yellow-700'
                }`}>{currentQuestion.difficulty}</span>
                <span className="text-xs text-bark-400">{currentQuestion.category}</span>
              </div>
              <CardTitle className="text-lg mt-2 text-bark-800">
                {currentQuestion.question}
              </CardTitle>
              {currentQuestion.tips && (
                <CardDescription className="text-sm mt-1 text-bark-400">
                  💡 {currentQuestion.tips}
                </CardDescription>
              )}
            </CardHeader>
          </Card>

          {!evaluation ? (
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
              <CardContent className="pt-6">
                <Label className="text-bark-600">Your Answer</Label>
                <textarea
                  ref={textareaRef}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your answer here... Be as detailed as possible."
                  rows={8}
                  className="w-full mt-2 bg-cream-50 border border-cream-200 rounded-xl p-3 text-sm resize-none text-bark-800 placeholder-bark-400 focus:border-bark-400 focus:ring-bark-400/20 focus:outline-none focus:ring-2"
                />
                <div className="flex gap-2 mt-4">
                  <Button onClick={submitAnswer} disabled={!answer.trim() || evaluating} className="flex-1 bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]">
                    {evaluating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                    {evaluating ? 'Evaluating...' : 'Submit Answer'}
                  </Button>
                  <Button onClick={toggleVoice} variant={isRecording ? "destructive" : "outline"} size="icon" className={isRecording ? '' : 'border-cream-300 hover:bg-cream-50 text-bark-600 rounded-xl'}>
                    {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </Button>
                  <Button onClick={skipQuestion} variant="outline" size="icon" className="border-cream-300 hover:bg-cream-50 text-bark-600 rounded-xl">
                    <SkipForward className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-bark-800">
                    <Sparkles className="w-5 h-5 text-bark-600" /> AI Evaluation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-4 gap-3">
                    {[
                      { label: 'Overall', score: evaluation.score },
                      { label: 'Communication', score: evaluation.communication_score },
                      { label: 'Technical', score: evaluation.technical_score },
                      { label: 'Confidence', score: evaluation.confidence_score },
                    ].map((s, i) => (
                      <div key={i} className="text-center p-3 rounded-xl bg-cream-50 border border-cream-200/60">
                        <div className={`text-2xl font-bold ${getScoreColor(s.score)}`}>{s.score}</div>
                        <div className="text-xs text-bark-400">{s.label}</div>
                      </div>
                    ))}
                  </div>

                  {evaluation.strengths?.length > 0 && (
                    <div className="p-3 rounded-xl bg-cream-50 border border-cream-200/60">
                      <p className="text-sm font-medium mb-1 text-bark-600">Strengths</p>
                      <ul className="space-y-0.5">
                        {evaluation.strengths.map((s, i) => (
                          <li key={i} className="text-sm text-bark-600">✓ {s}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {evaluation.weaknesses?.length > 0 && (
                    <div className="p-3 rounded-xl bg-cream-50 border border-cream-200/60">
                      <p className="text-sm font-medium mb-1 text-bark-600">Areas for Improvement</p>
                      <ul className="space-y-0.5">
                        {evaluation.weaknesses.map((w, i) => (
                          <li key={i} className="text-sm text-bark-600">✗ {w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {evaluation.improvement_suggestions?.length > 0 && (
                    <div className="p-3 rounded-xl bg-cream-50 border border-cream-200/60">
                      <p className="text-sm font-medium mb-1 text-bark-600">Suggestions</p>
                      <ul className="space-y-0.5">
                        {evaluation.improvement_suggestions.map((s, i) => (
                          <li key={i} className="text-sm text-bark-600">→ {s}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {evaluation.better_answer_example && (
                    <div className="p-3 rounded-xl bg-cream-50 border border-cream-200/60">
                      <p className="text-sm font-medium mb-1 text-bark-600">Model Answer</p>
                      <p className="text-sm text-bark-400">{evaluation.better_answer_example}</p>
                    </div>
                  )}

                  {evaluation.follow_up_probes?.length > 0 && (
                    <div className="p-3 rounded-xl bg-cream-50 border border-cream-200/60">
                      <p className="text-sm font-medium mb-1 text-bark-600">Follow-up Probes</p>
                      <ul className="space-y-0.5">
                        {evaluation.follow_up_probes.map((p, i) => (
                          <li key={i} className="text-sm text-bark-600">? {p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <Button onClick={nextQuestion} className="w-full bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]" size="lg">
                    {qIdx + 1 < totalQ ? (
                      <><ChevronRight className="w-4 h-4 mr-2" /> Next Question</>
                    ) : (
                      <><CheckCircle2 className="w-4 h-4 mr-2" /> Finish Interview</>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- Report View ---
  if (view === 'report' && report) {
    return (
      <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <button onClick={() => { setView('setup'); setSession(null); setReport(null); }}
            className="flex items-center gap-2 mb-6 text-sm text-bark-400 hover:text-bark-800 transition-colors">
            <ArrowLeft className="w-4 h-4" /> New Interview
          </button>

          <div className="mb-8 text-center">
            <h1 className="text-3xl font-heading font-bold text-bark-800">Interview Report</h1>
            <p className="mt-2 text-bark-400">{report.summary}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-4 mb-6">
            {[
              { label: 'Overall', score: report.overall_score, icon: Target },
              { label: 'Communication', score: report.communication_score, icon: MessageSquare },
              { label: 'Technical', score: report.technical_score, icon: Brain },
              { label: 'Confidence', score: report.confidence_score, icon: BarChart3 },
            ].map((s, i) => (
              <Card key={i} className="text-center bg-white rounded-3xl border border-cream-200/60 shadow-soft">
                <CardContent className="pt-6">
                  <s.icon className={`w-6 h-6 mx-auto mb-2 ${getScoreColor(s.score)}`} />
                  <div className={`text-3xl font-bold ${getScoreColor(s.score)}`}>{s.score}</div>
                  <div className="text-sm text-bark-400">{s.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {report.grade && (
            <div className="text-center mb-6">
              <span className={`inline-block px-6 py-3 rounded-xl text-white text-3xl font-bold ${getGradeColor(report.grade)}`}>
                {report.grade}
              </span>
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            {report.top_strengths?.length > 0 && (
              <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
                <CardHeader><CardTitle className="text-lg text-bark-800">Top Strengths</CardTitle></CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {report.top_strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-bark-600">
                        <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" /> {s}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {report.areas_for_improvement?.length > 0 && (
              <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
                <CardHeader><CardTitle className="text-lg text-bark-800">Areas for Improvement</CardTitle></CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {report.areas_for_improvement.map((a, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-bark-600">
                        <AlertCircle className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" /> {a}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {report.action_items?.length > 0 && (
              <Card className="md:col-span-2 bg-white rounded-3xl border border-cream-200/60 shadow-soft">
                <CardHeader><CardTitle className="text-lg text-bark-800">Action Items</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {report.action_items.map((item, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-xl text-sm bg-cream-50 border border-cream-200/60">
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                          item.priority === 'high' ? 'bg-red-100 text-red-700' :
                          item.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-green-100 text-green-700'
                        }`}>{item.priority}</span>
                        <span className="text-bark-600">{item.action}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="text-center mt-8">
            <Button onClick={() => { setView('setup'); setSession(null); setReport(null); }} size="lg" className="bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]">
              <Play className="w-4 h-4 mr-2" /> Start New Interview
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream-100">
      <Loader2 className="w-8 h-8 animate-spin text-bark-400" />
    </div>
  );
};
