import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Textarea } from '../components/ui/textarea';
import { ArrowLeft, Loader2, Target, PenTool, Layout, CheckCircle2, AlertTriangle, AlertCircle,
  Lightbulb, RefreshCw, Briefcase, FileText, Type, Mail, Sparkles, TrendingUp,
  Search, BarChart3, Eye, Clock, Zap } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ScoreCircle = ({ score, size = 'lg', color }) => {
  const radius = size === 'lg' ? 45 : size === 'md' ? 35 : 25;
  const stroke = size === 'lg' ? 8 : size === 'md' ? 6 : 4;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const viewBox = `0 0 ${(radius + stroke) * 2} ${(radius + stroke) * 2}`;
  const center = radius + stroke;

  const getColor = (s) => {
    if (s >= 80) return '#22c55e';
    if (s >= 60) return '#eab308';
    if (s >= 40) return '#f97316';
    return '#ef4444';
  };
  const fillColor = color || getColor(score);
  const textSize = size === 'lg' ? 'text-3xl' : size === 'md' ? 'text-xl' : 'text-sm';

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: (radius + stroke) * 2, height: (radius + stroke) * 2 }}>
        <svg className="w-full h-full transform -rotate-90" viewBox={viewBox}>
          <circle cx={center} cy={center} r={radius} fill="none" stroke="#e5e7eb" strokeWidth={stroke} />
          <circle cx={center} cy={center} r={radius} fill="none" stroke={fillColor} strokeWidth={stroke}
            strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
            className="transition-all duration-1000 ease-out" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`font-bold ${textSize}`} style={{ color: fillColor }}>{Math.round(score)}</span>
        </div>
      </div>
    </div>
  );
};

const PillarCard = ({ icon: Icon, title, score, subtitle, color, children, expanded, onToggle }) => {
  const getColor = (s) => {
    if (s >= 80) return 'text-green-500';
    if (s >= 60) return 'text-yellow-500';
    if (s >= 40) return 'text-orange-500';
    return 'text-red-500';
  };

  return (
    <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft overflow-hidden">
      <CardContent className="pt-6 pb-4">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="w-6 h-6 text-cream-100" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-bark-800">{title}</h3>
            <p className="text-sm text-bark-400">{subtitle}</p>
          </div>
          <div className="text-right">
            <div className={`text-3xl font-bold ${getColor(score)}`}>{Math.round(score)}</div>
            <div className="text-xs text-bark-400">/100</div>
          </div>
        </div>
        {children}
      </CardContent>
    </Card>
  );
};

const IssueItem = ({ icon: Icon, text, type = 'warning' }) => (
  <div className="flex items-start gap-2 text-sm text-bark-600">
    <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${type === 'error' ? 'text-red-500' : type === 'success' ? 'text-green-500' : 'text-yellow-500'}`} />
    <span>{text}</span>
  </div>
);

const SkillBadge = ({ skill, matched }) => (
  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
    matched ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
  }`}>
    {matched ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
    {skill}
  </span>
);

const BarMeter = ({ label, value, max = 100, color = '#8b7355' }) => (
  <div className="space-y-1">
    <div className="flex justify-between text-xs">
      <span className="text-bark-400">{label}</span>
      <span className="font-medium text-bark-600">{Math.round(value)}%</span>
    </div>
    <div className="h-2 bg-cream-100 rounded-full overflow-hidden">
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(value, 100)}%`, backgroundColor: color }} />
    </div>
  </div>
);

export const ATSScorePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [expandedPillar, setExpandedPillar] = useState(null);

  const fetchAnalysis = useCallback(async (jd = null) => {
    setLoading(true);
    try {
      const payload = jd ? { job_description: jd } : {};
      const response = await axios.post(`${API}/resumes/${id}/ats-analysis`, payload);
      setResult(response.data);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to load ATS analysis');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchAnalysis(); }, [fetchAnalysis]);

  const handleAnalyzeWithJob = async () => {
    if (!jobDescription.trim()) {
      toast.error('Please paste a job description first');
      return;
    }
    setAnalyzing(true);
    try {
      await fetchAnalysis(jobDescription);
      toast.success('Analysis updated with job description');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleReanalyze = async () => {
    setAnalyzing(true);
    try {
      await fetchAnalysis(jobDescription || null);
      toast.success('Analysis refreshed');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-bark-400" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="min-h-screen bg-cream-100 flex items-center justify-center">
        <p className="text-bark-400">No analysis data available</p>
      </div>
    );
  }

  const { ats_score, issues, weak_verbs, overused_words } = result;
  const jobMatchDetails = issues?.job_match_details || {};
  const writingDetails = issues?.writing_quality_details || {};
  const designDetails = issues?.design_structure_details || {};

  return (
    <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <button onClick={() => navigate(`/resume/${id}`)}
          className="flex items-center gap-2 mb-6 text-sm text-bark-400 hover:text-bark-800 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Resume Analysis
        </button>

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-heading font-bold text-bark-800">
              ATS Score Analysis
            </h1>
            <p className="mt-2 text-bark-400">
              Three-pillar evaluation: Job Match, Writing Quality, and Design & Structure
            </p>
          </div>
          <Button onClick={handleReanalyze} disabled={analyzing} variant="outline"
            className="border-cream-300 hover:bg-cream-50 text-bark-600 rounded-xl">
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Refresh
          </Button>
        </div>

        {/* Job Description Input */}
        <Card className="mb-8 bg-white rounded-3xl border border-cream-200/60 shadow-soft">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 bg-bark-800 rounded-lg flex items-center justify-center flex-shrink-0">
                <Briefcase className="w-5 h-5 text-cream-100" />
              </div>
              <div>
                <h3 className="font-semibold text-bark-800">Job Description Matching</h3>
                <p className="text-sm text-bark-400">Paste a job description to get a targeted match rate</p>
              </div>
            </div>
            <Textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description here... (optional but recommended for accurate match scoring)"
              className="bg-cream-50 border-cream-200 rounded-xl min-h-[120px] focus:border-bark-400 focus:ring-bark-400/20"
            />
            <div className="flex justify-end mt-3">
              <Button onClick={handleAnalyzeWithJob} disabled={analyzing}
                className="bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all">
                {analyzing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Search className="w-4 h-4 mr-2" />}
                Analyze with Job Description
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Overall Score */}
        <Card className="mb-8 bg-white rounded-3xl border border-cream-200/60 shadow-soft">
          <CardContent className="pt-8 pb-6">
            <div className="flex flex-col items-center">
              <ScoreCircle score={ats_score.overall} />
              <h2 className="mt-4 text-xl font-heading font-bold text-bark-800">Overall ATS Score</h2>
              <p className="mt-2 text-sm max-w-md text-center text-bark-400">
                {ats_score.overall >= 80 ? 'Excellent! Your resume is highly optimized for ATS systems.' :
                 ats_score.overall >= 60 ? 'Good foundation. Some targeted improvements will boost your score.' :
                 'Needs improvement. Focus on the pillars below to increase your ATS compatibility.'}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Three Pillars */}
        <div className="space-y-6 mb-8">

          {/* Pillar 1: Job Match */}
          <PillarCard
            icon={Target}
            title="Job Match"
            score={ats_score.job_match}
            subtitle={jobDescription ? 'Matched against provided job description' : 'Keyword density analysis (add job description for better scoring)'}
            color="bg-blue-600"
          >
            <div className="mt-4 space-y-3">
              {jobMatchDetails.has_job_description && jobMatchDetails.matched_skills && (
                <>
                  <div className="p-3 rounded-xl bg-cream-50">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-bark-800">Skill Match Rate</span>
                      <span className="text-lg font-bold text-blue-600">{jobMatchDetails.match_rate}%</span>
                    </div>
                    <BarMeter label="Skills Matched" value={jobMatchDetails.match_rate} color="#3b82f6" />
                  </div>
                  {jobMatchDetails.matched_skills?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-bark-400 mb-2 uppercase tracking-wide">Matched Skills</p>
                      <div className="flex flex-wrap gap-2">
                        {jobMatchDetails.matched_skills.map((skill, i) => (
                          <SkillBadge key={i} skill={skill} matched={true} />
                        ))}
                      </div>
                    </div>
                  )}
                  {jobMatchDetails.missing_skills?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-bark-400 mb-2 uppercase tracking-wide">Missing Skills</p>
                      <div className="flex flex-wrap gap-2">
                        {jobMatchDetails.missing_skills.map((skill, i) => (
                          <SkillBadge key={i} skill={skill} matched={false} />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
              {jobMatchDetails.recommendations?.map((rec, i) => (
                <IssueItem key={i} icon={Lightbulb} text={rec} type="info" />
              ))}
            </div>
          </PillarCard>

          {/* Pillar 2: Writing Quality */}
          <PillarCard
            icon={PenTool}
            title="Writing Quality"
            score={ats_score.writing_quality}
            subtitle="Impact, style, and brevity based on recruiter feedback patterns"
            color="bg-purple-600"
          >
            <div className="mt-4 space-y-4">
              {/* Impact */}
              <div className="p-3 rounded-xl bg-cream-50">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-purple-500" />
                  <span className="text-sm font-medium text-bark-800">Impact</span>
                  <span className="ml-auto text-sm font-bold text-purple-600">{Math.round(writingDetails.impact?.score || 0)}/100</span>
                </div>
                <BarMeter label="Impact Score" value={writingDetails.impact?.score || 0} color="#9333ea" />
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-bark-400">
                    Action verbs found: <span className="font-medium text-bark-600">{writingDetails.impact?.impact_verbs_found?.length || 0}</span>
                  </p>
                  <p className="text-xs text-bark-400">
                    Quantified achievements: <span className="font-medium text-bark-600">{writingDetails.impact?.quantified_achievements || 0}</span>
                  </p>
                </div>
              </div>

              {/* Style */}
              <div className="p-3 rounded-xl bg-cream-50">
                <div className="flex items-center gap-2 mb-2">
                  <Eye className="w-4 h-4 text-purple-500" />
                  <span className="text-sm font-medium text-bark-800">Style</span>
                  <span className="ml-auto text-sm font-bold text-purple-600">{Math.round(writingDetails.style?.score || 0)}/100</span>
                </div>
                <BarMeter label="Style Score" value={writingDetails.style?.score || 0} color="#9333ea" />
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-bark-400">
                    Passive voice instances: <span className="font-medium text-bark-600">{writingDetails.style?.passive_voice_count || 0}</span>
                  </p>
                  <p className="text-xs text-bark-400">
                    Filler words: <span className="font-medium text-bark-600">{writingDetails.style?.filler_word_count || 0}</span>
                  </p>
                </div>
              </div>

              {/* Brevity */}
              <div className="p-3 rounded-xl bg-cream-50">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-purple-500" />
                  <span className="text-sm font-medium text-bark-800">Brevity</span>
                  <span className="ml-auto text-sm font-bold text-purple-600">{Math.round(writingDetails.brevity?.score || 0)}/100</span>
                </div>
                <BarMeter label="Brevity Score" value={writingDetails.brevity?.score || 0} color="#9333ea" />
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-bark-400">
                    Word count: <span className="font-medium text-bark-600">{writingDetails.brevity?.word_count || 0}</span>
                    {(writingDetails.brevity?.word_count || 0) > 600 && (
                      <span className="text-yellow-500 ml-1">(aim for 400-500)</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Writing Recommendations */}
              {writingDetails.recommendations?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-bark-400 uppercase tracking-wide">Recommendations</p>
                  {writingDetails.recommendations.map((rec, i) => (
                    <IssueItem key={i} icon={Lightbulb} text={rec} type="info" />
                  ))}
                </div>
              )}
            </div>
          </PillarCard>

          {/* Pillar 3: Design & Structure */}
          <PillarCard
            icon={Layout}
            title="Design & Structure"
            score={ats_score.design_structure}
            subtitle="Formatting, section completeness, and content quality"
            color="bg-emerald-600"
          >
            <div className="mt-4 space-y-4">
              {/* Formatting */}
              <div className="p-3 rounded-xl bg-cream-50">
                <div className="flex items-center gap-2 mb-2">
                  <Type className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm font-medium text-bark-800">Formatting</span>
                  <span className="ml-auto text-sm font-bold text-emerald-600">{Math.round(designDetails.formatting?.score || 0)}/100</span>
                </div>
                <BarMeter label="Formatting Score" value={designDetails.formatting?.score || 0} color="#059669" />
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-bark-400">
                    Lines: <span className="font-medium text-bark-600">{designDetails.formatting?.line_count || 0}</span>
                  </p>
                  <p className="text-xs text-bark-400">
                    Avg line length: <span className="font-medium text-bark-600">{designDetails.formatting?.avg_line_length || 0}</span> chars
                  </p>
                </div>
              </div>

              {/* Sections */}
              <div className="p-3 rounded-xl bg-cream-50">
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm font-medium text-bark-800">Sections</span>
                  <span className="ml-auto text-sm font-bold text-emerald-600">{Math.round(designDetails.sections?.score || 0)}/100</span>
                </div>
                <BarMeter label="Section Completeness" value={designDetails.sections?.completeness || 0} color="#059669" />
                {designDetails.sections?.found?.length > 0 && (
                  <div className="mt-2">
                    <p className="text-xs text-bark-400 mb-1">Found: {designDetails.sections.found.join(', ')}</p>
                  </div>
                )}
                {designDetails.sections?.missing?.length > 0 && (
                  <div className="mt-1">
                    <p className="text-xs text-red-400">Missing: {designDetails.sections.missing.join(', ')}</p>
                  </div>
                )}
              </div>

              {/* Content Quality */}
              <div className="p-3 rounded-xl bg-cream-50">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm font-medium text-bark-800">Content Quality</span>
                  <span className="ml-auto text-sm font-bold text-emerald-600">{Math.round(designDetails.content?.score || 0)}/100</span>
                </div>
                <BarMeter label="Content Score" value={designDetails.content?.score || 0} color="#059669" />
                <div className="mt-2 flex flex-wrap gap-2">
                  {[
                    { label: 'Email', has: designDetails.content?.contact?.email },
                    { label: 'Phone', has: designDetails.content?.contact?.phone },
                    { label: 'LinkedIn', has: designDetails.content?.contact?.linkedin },
                    { label: 'GitHub', has: designDetails.content?.contact?.github },
                  ].map((item, i) => (
                    <span key={i} className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
                      item.has ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
                    }`}>
                      {item.has ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Design Recommendations */}
              {designDetails.recommendations?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-bark-400 uppercase tracking-wide">Recommendations</p>
                  {designDetails.recommendations.map((rec, i) => (
                    <IssueItem key={i} icon={Lightbulb} text={rec} type="info" />
                  ))}
                </div>
              )}
            </div>
          </PillarCard>
        </div>

        {/* Weak Verbs */}
        {weak_verbs && weak_verbs.length > 0 && (
          <Card className="mb-6 bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-bark-800">
                <Sparkles className="w-5 h-5 text-orange-500" />
                Weak Action Verbs
              </CardTitle>
              <CardDescription>Replace these with stronger alternatives to boost impact</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {weak_verbs.map((item, i) => (
                  <div key={i} className="p-3 rounded-xl bg-cream-100">
                    <div className="flex items-center gap-3">
                      <span className="text-red-400 line-through">{item.verb}</span>
                      <span className="text-bark-400">&rarr;</span>
                      <span className="text-green-500 font-medium">{item.suggestion}</span>
                    </div>
                    {item.alternatives && (
                      <p className="text-xs mt-1 text-bark-400">
                        Also consider: {item.alternatives.slice(1).join(', ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Overused Words */}
        {overused_words && overused_words.length > 0 && (
          <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-bark-800">
                <RefreshCw className="w-5 h-5 text-blue-500" />
                Overused Words
              </CardTitle>
              <CardDescription>Vary your vocabulary for more engaging writing</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {overused_words.map((item, i) => (
                  <div key={i} className="px-3 py-2 rounded-xl flex items-center gap-2 bg-cream-100">
                    <span className="font-medium text-bark-800">{item.word}</span>
                    <span className="bg-cream-200 text-bark-600 rounded-full px-2.5 py-0.5 text-xs font-medium">{item.count}x</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
