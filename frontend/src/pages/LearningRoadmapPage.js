import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { ArrowLeft, Loader2, Map, CheckCircle2, Circle, Trash2, BookOpen, ExternalLink, Video, FileText, Target, Sparkles, ChevronDown, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ROLE_OPTIONS = [
  { value: 'frontend_developer', label: 'Frontend Developer' },
  { value: 'backend_developer', label: 'Backend Developer' },
  { value: 'full_stack_developer', label: 'Full Stack Developer' },
  { value: 'ai_engineer', label: 'AI Engineer' },
  { value: 'data_scientist', label: 'Data Scientist' },
  { value: 'devops_engineer', label: 'DevOps Engineer' },
  { value: 'cloud_engineer', label: 'Cloud Engineer' },
  { value: 'mobile_developer', label: 'Mobile Developer' },
  { value: 'cybersecurity_engineer', label: 'Cybersecurity Engineer' },
];

export const LearningRoadmapPage = () => {
  const navigate = useNavigate();
  const [roadmaps, setRoadmaps] = useState([]);
  const [selectedRoadmap, setSelectedRoadmap] = useState(null);
  const [expandedSkills, setExpandedSkills] = useState({});
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showGenerate, setShowGenerate] = useState(true);
  const [targetRole, setTargetRole] = useState('');
  const [additionalContext, setAdditionalContext] = useState('');

  const loadRoadmaps = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/roadmaps`);
      setRoadmaps(res.data);
      if (res.data.length > 0) setShowGenerate(false);
    } catch (err) {
      toast.error('Failed to load roadmaps');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRoadmaps(); }, [loadRoadmaps]);

  const generateRoadmap = async () => {
    if (!targetRole) { toast.error('Please select a target role'); return; }
    setGenerating(true);
    try {
      const res = await axios.post(`${API}/roadmaps/generate`, {
        target_role: targetRole,
        additional_context: additionalContext || null,
      });
      setRoadmaps(prev => [res.data, ...prev]);
      setSelectedRoadmap(res.data);
      setShowGenerate(false);
      toast.success('Roadmap generated based on your resume!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to generate roadmap');
    } finally {
      setGenerating(false);
    }
  };

  const deleteRoadmap = async (id, e) => {
    e.stopPropagation();
    try {
      await axios.delete(`${API}/roadmaps/${id}`);
      setRoadmaps(prev => prev.filter(r => r.id !== id));
      if (selectedRoadmap?.id === id) { setSelectedRoadmap(null); setShowGenerate(true); }
      toast.success('Roadmap deleted');
    } catch (err) {
      toast.error('Failed to delete roadmap');
    }
  };

  const toggleSkillComplete = async (skillName) => {
    if (!selectedRoadmap) return;
    const completed = selectedRoadmap.progress?.completed_skills || [];
    const wasCompleted = completed.includes(skillName);
    try {
      const res = await axios.put(`${API}/roadmaps/${selectedRoadmap.id}/progress`, {
        skill_name: skillName,
        completed: !wasCompleted,
      });
      setSelectedRoadmap(prev => ({
        ...prev,
        progress: res.data.progress,
      }));
    } catch (err) {
      toast.error('Failed to update progress');
    }
  };

  const toggleSkill = (skill) => {
    setExpandedSkills(prev => ({ ...prev, [skill]: !prev[skill] }));
  };

  const isSkillCompleted = (skillName) => {
    return selectedRoadmap?.progress?.completed_skills?.includes(skillName) || false;
  };

  const renderRoadmapDetail = () => {
    if (!selectedRoadmap) return null;
    const missingSkills = selectedRoadmap.missing_skills || [];
    const existingSkills = selectedRoadmap.existing_skills || [];
    const completedSkills = selectedRoadmap.progress?.completed_skills || [];
    const pct = selectedRoadmap.progress?.percentage || 0;

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-3xl border border-cream-200/60 shadow-soft p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-2xl font-heading font-bold text-bark-800">
                {selectedRoadmap.title || `Learn ${targetRole || selectedRoadmap.target_role}`}
              </h2>
              <p className="mt-1 text-bark-400">
                {selectedRoadmap.description}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setSelectedRoadmap(null); setShowGenerate(true); }} className="text-sm text-bark-400 hover:text-bark-800 transition-colors">
              <ArrowLeft className="w-4 h-4 mr-1" /> Back
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center p-3 rounded-xl bg-cream-50 border border-cream-200/60">
              <Target className="w-5 h-5 mx-auto mb-1 text-green-500" />
              <div className="text-lg font-bold text-bark-800">{existingSkills.length}</div>
              <div className="text-xs text-bark-400">Existing Skills</div>
            </div>
            <div className="text-center p-3 rounded-xl bg-cream-50 border border-cream-200/60">
              <BookOpen className="w-5 h-5 mx-auto mb-1 text-bark-600" />
              <div className="text-lg font-bold text-bark-800">{missingSkills.length}</div>
              <div className="text-xs text-bark-400">Skills to Learn</div>
            </div>
            <div className="text-center p-3 rounded-xl bg-cream-50 border border-cream-200/60">
              <CheckCircle2 className="w-5 h-5 mx-auto mb-1 text-bark-400" />
              <div className="text-lg font-bold text-bark-800">{completedSkills.length}/{missingSkills.length}</div>
              <div className="text-xs text-bark-400">Completed</div>
            </div>
          </div>

          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-bark-400">Overall Progress</span>
            <span className="font-semibold text-bark-800">{pct}%</span>
          </div>
          <div className="w-full h-3 rounded-full overflow-hidden bg-cream-100">
            <div className="h-full bg-bark-800 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>

          {existingSkills.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-medium mb-2 text-bark-600">Your Existing Skills</p>
              <div className="flex flex-wrap gap-2">
                {existingSkills.map((skill, i) => (
                  <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-cream-100 text-bark-600 font-medium">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <h3 className="text-xl font-heading font-bold text-bark-800">
          Missing Skills — Learning Plan
        </h3>

        {missingSkills.length === 0 ? (
          <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardContent className="text-center py-12">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-4 text-green-500" />
              <p className="text-lg font-semibold text-bark-800">All skills covered!</p>
              <p className="text-sm text-bark-400">Your resume covers all required skills for this role.</p>
            </CardContent>
          </Card>
        ) : (
          missingSkills.map((skillData, idx) => {
            const skillName = skillData.skill || skillData;
            const completed = isSkillCompleted(skillName);
            const expanded = expandedSkills[skillName];

            return (
              <Card key={idx} className={`transition-all bg-white rounded-3xl border border-cream-200/60 shadow-soft ${completed ? 'opacity-75' : ''}`}>
                <button
                  onClick={() => toggleSkill(skillName)}
                  className="w-full flex items-center justify-between p-4 text-left hover:bg-cream-50 transition-colors rounded-t-3xl"
                >
                  <div className="flex items-center gap-3">
                    <button onClick={(e) => { e.stopPropagation(); toggleSkillComplete(skillName); }} className="flex-shrink-0">
                      {completed ? (
                        <CheckCircle2 className="w-6 h-6 text-green-500" />
                      ) : (
                        <Circle className="w-6 h-6 text-bark-400" />
                      )}
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className={`font-semibold ${completed ? 'line-through text-bark-400' : 'text-bark-800'}`}>
                          {skillName}
                        </h4>
                        {skillData.priority && (
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                            skillData.priority === 'high' ? 'bg-red-100 text-red-700' :
                            skillData.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-green-100 text-green-700'
                          }`}>{skillData.priority}</span>
                        )}
                      </div>
                      {skillData.reason && (
                        <p className="text-sm mt-0.5 text-bark-400">{skillData.reason}</p>
                      )}
                    </div>
                  </div>
                  {expanded ? <ChevronDown className="w-5 h-5 flex-shrink-0 text-bark-400" /> : <ChevronRight className="w-5 h-5 flex-shrink-0 text-bark-400" />}
                </button>

                {expanded && (
                  <div className="border-t border-cream-200/60 p-4 space-y-5">
                    {skillData.learning_path?.length > 0 && (
                      <div>
                        <p className="text-sm font-semibold mb-2 text-bark-600">Learning Path</p>
                        <div className="space-y-2">
                          {skillData.learning_path.map((step, si) => (
                            <div key={si} className="p-3 rounded-xl bg-cream-50 border border-cream-200/60">
                              <p className="text-sm font-medium text-bark-800">
                                Week {step.week}: {step.title}
                              </p>
                              {step.goals?.length > 0 && (
                                <ul className="mt-1 space-y-0.5">
                                  {step.goals.map((g, gi) => (
                                    <li key={gi} className="text-xs text-bark-400">• {g}</li>
                                  ))}
                                </ul>
                              )}
                              {step.practice && (
                                <p className="text-xs mt-1 italic text-bark-600">
                                  Practice: {step.practice}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {skillData.resources && (
                      <div className="space-y-4">
                        {skillData.resources.documentation?.length > 0 && (
                          <div>
                            <p className="text-sm font-semibold mb-2 flex items-center gap-1.5 text-bark-600">
                              <FileText className="w-4 h-4 text-bark-600" /> Documentation
                            </p>
                            <div className="space-y-2">
                              {skillData.resources.documentation.map((doc, di) => (
                                <a key={di} href={doc.url} target="_blank" rel="noopener noreferrer"
                                  className="block p-3 rounded-xl border border-cream-200/60 bg-white hover:border-bark-400 transition-colors">
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <p className="text-sm font-medium text-bark-800">{doc.title}</p>
                                      {doc.description && <p className="text-xs mt-0.5 text-bark-400">{doc.description}</p>}
                                    </div>
                                    <ExternalLink className="w-4 h-4 flex-shrink-0 text-bark-400" />
                                  </div>
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {skillData.resources.videos?.length > 0 && (
                          <div>
                            <p className="text-sm font-semibold mb-2 flex items-center gap-1.5 text-bark-600">
                              <Video className="w-4 h-4 text-red-500" /> Video Tutorials
                            </p>
                            <div className="space-y-2">
                              {skillData.resources.videos.map((vid, vi) => (
                                <a key={vi} href={vid.url} target="_blank" rel="noopener noreferrer"
                                  className="block p-3 rounded-xl border border-cream-200/60 bg-white hover:border-bark-400 transition-colors">
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <p className="text-sm font-medium text-bark-800">{vid.title}</p>
                                      <div className="flex items-center gap-2 mt-0.5">
                                        {vid.channel && <span className="text-xs text-bark-400">{vid.channel}</span>}
                                        {vid.duration && <span className="text-xs px-1.5 py-0.5 rounded-full bg-cream-100 text-bark-600 font-medium">{vid.duration}</span>}
                                      </div>
                                    </div>
                                    <Video className="w-4 h-4 flex-shrink-0 text-red-500" />
                                  </div>
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {skillData.resources.practice?.length > 0 && (
                          <div>
                            <p className="text-sm font-semibold mb-2 flex items-center gap-1.5 text-bark-600">
                              <Target className="w-4 h-4 text-green-500" /> Practice
                            </p>
                            <div className="space-y-2">
                              {skillData.resources.practice.map((p, pi) => (
                                <a key={pi} href={p.url} target="_blank" rel="noopener noreferrer"
                                  className="block p-3 rounded-xl border border-cream-200/60 bg-white hover:border-bark-400 transition-colors">
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <p className="text-sm font-medium text-bark-800">{p.title}</p>
                                      {p.type && <span className="text-xs text-bark-400">{p.type}</span>}
                                    </div>
                                    <ExternalLink className="w-4 h-4 flex-shrink-0 text-green-500" />
                                  </div>
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-100">
        <Loader2 className="w-8 h-8 animate-spin text-bark-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 mb-6 text-sm text-bark-400 hover:text-bark-800 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-heading font-bold flex items-center gap-3 text-bark-800">
            <Map className="w-8 h-8 text-bark-600" /> Learning Roadmap
          </h1>
          <p className="mt-2 text-bark-400">
            AI-generated learning plan based on your resume — focus only on missing skills
          </p>
        </div>

        {showGenerate && !selectedRoadmap ? (
          <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-bark-800">
                <Sparkles className="w-5 h-5 text-bark-600" /> Generate Your Roadmap
              </CardTitle>
              <CardDescription className="text-bark-400">
                We'll analyze your resume to identify missing skills and create a personalized learning plan
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-xl bg-cream-50 border border-cream-200/60">
                <p className="text-sm text-bark-600">
                  <strong>How it works:</strong> Select your target role. We'll compare your current skills from your resume against the required skills for that role and generate a roadmap for only the missing skills — with top documentation and video resources for each.
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-bark-600">Target Role</label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full mt-1 bg-cream-50 border border-cream-200 rounded-xl h-11 px-3 text-sm text-bark-800 focus:border-bark-400 focus:ring-bark-400/20 focus:outline-none focus:ring-2"
                >
                  <option value="">Select a role...</option>
                  {ROLE_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-bark-600">Additional Context (optional)</label>
                <textarea
                  value={additionalContext}
                  onChange={(e) => setAdditionalContext(e.target.value)}
                  placeholder="e.g., I prefer self-paced learning, want to focus on React, have 2 hours daily..."
                  rows={3}
                  className="w-full mt-1 bg-cream-50 border border-cream-200 rounded-xl p-3 text-sm resize-none text-bark-800 focus:border-bark-400 focus:ring-bark-400/20 focus:outline-none focus:ring-2"
                />
              </div>
              <Button onClick={generateRoadmap} disabled={generating || !targetRole} size="lg" className="w-full bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]">
                {generating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                {generating ? 'Analyzing your resume & generating roadmap...' : 'Generate Roadmap from My Resume'}
              </Button>
            </CardContent>
          </Card>
        ) : selectedRoadmap ? (
          renderRoadmapDetail()
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-heading font-semibold text-bark-800">Your Roadmaps</h2>
              <Button onClick={() => setShowGenerate(true)} size="sm" className="bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]">
                <Map className="w-4 h-4 mr-2" /> New Roadmap
              </Button>
            </div>
            {roadmaps.length === 0 ? (
              <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
                <CardContent className="text-center py-12">
                  <Map className="w-12 h-12 mx-auto mb-4 text-bark-400" />
                  <p className="text-bark-400">No roadmaps yet. Generate your first one!</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {roadmaps.map(roadmap => {
                  const pct = roadmap.progress?.percentage || 0;
                  const missingCount = roadmap.missing_skills?.length || 0;
                  return (
                    <Card key={roadmap.id} className="cursor-pointer transition-all hover:shadow-soft-md bg-white rounded-3xl border border-cream-200/60 shadow-soft"
                      onClick={() => { setSelectedRoadmap(roadmap); setShowGenerate(false); }}>
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <CardTitle className="text-lg text-bark-800">
                            {roadmap.title || `Learn ${roadmap.target_role}`}
                          </CardTitle>
                          <button onClick={(e) => deleteRoadmap(roadmap.id, e)}
                            className="text-bark-400 hover:text-red-500 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <CardDescription className="line-clamp-2 text-bark-400">{roadmap.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-4 text-sm mb-3">
                          <span className="text-bark-400">
                            <Target className="w-3.5 h-3.5 inline mr-1" />{missingCount} missing skills
                          </span>
                          <span className="text-bark-400">
                            <span className="w-3.5 h-3.5 inline mr-1">⏱</span>{roadmap.total_weeks || '?'} weeks
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full overflow-hidden bg-cream-100">
                          <div className="h-full bg-bark-800 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <p className="text-xs mt-1 text-right text-bark-400">{pct}% complete</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
