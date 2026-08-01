import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { ArrowLeft, Loader2, Target, BookOpen, Clock, ChevronRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const SkillGapPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [resume, setResume] = useState(null);
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResume();
  }, [id]);

  const fetchResume = async () => {
    try {
      const response = await axios.get(`${API}/resumes/${id}`);
      setResume(response.data);
    } catch (error) {
      toast.error('Failed to fetch resume');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();

    if (!jobTitle || !jobDescription) {
      toast.error('Please fill in job title and description');
      return;
    }

    setAnalyzing(true);
    try {
      const skills = requiredSkills.split(',').map(s => s.trim()).filter(s => s);
      const response = await axios.post(`${API}/resumes/${id}/skill-gap`, {
        job_id: 'manual',
        job_title: jobTitle,
        employer_name: '',
        job_description: jobDescription,
        job_required_skills: skills
      });
      setResult(response.data);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to analyze skill gap');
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

  return (
    <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <button
          onClick={() => navigate(`/resume/${id}`)}
          className="flex items-center gap-2 mb-6 text-sm text-bark-400 hover:text-bark-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Resume Analysis
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-heading font-bold text-bark-800">
            Skill Gap Analysis
          </h1>
          <p className="mt-2 text-bark-400">
            Analyze gaps between your resume and a target job description
          </p>
        </div>

        <Card className="mb-8 bg-white rounded-3xl border border-cream-200/60 shadow-soft">
          <CardHeader>
            <CardTitle className="text-bark-800">Job Description</CardTitle>
            <CardDescription>Paste the job description to analyze skill gaps</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAnalyze} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="job-title" className="text-bark-600">Job Title *</Label>
                <Input
                  id="job-title"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g., Senior Software Engineer"
                  className="border-cream-300 focus-visible:ring-bark-400"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="job-desc" className="text-bark-600">Job Description *</Label>
                <textarea
                  id="job-desc"
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the full job description here..."
                  rows={8}
                  className="w-full rounded-xl border border-cream-300 px-3 py-2 text-sm focus-visible:ring-bark-400 focus-visible:outline-none"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="skills" className="text-bark-600">Required Skills (comma-separated)</Label>
                <Input
                  id="skills"
                  value={requiredSkills}
                  onChange={(e) => setRequiredSkills(e.target.value)}
                  placeholder="e.g., Python, React, AWS, Docker"
                  className="border-cream-300 focus-visible:ring-bark-400"
                />
              </div>
              <Button
                type="submit"
                disabled={analyzing}
                className="bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]"
              >
                {analyzing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <Target className="w-4 h-4 mr-2" />
                Analyze Skill Gap
              </Button>
            </form>
          </CardContent>
        </Card>

        {result && (
          <div className="space-y-6">
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
              <CardHeader>
                <CardTitle className="text-bark-800">Analysis Results</CardTitle>
                <CardDescription>For: {result.job_title}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4 mb-6">
                  <div className="p-4 rounded-xl bg-cream-100">
                    <p className="text-sm text-bark-400">Match Rate</p>
                    <p className="text-3xl font-bold text-bark-800">{result.match_percentage}%</p>
                  </div>
                  <div className="p-4 rounded-xl bg-cream-100">
                    <p className="text-sm text-bark-400">Matched Skills</p>
                    <p className="text-3xl font-bold text-green-500">{result.matched_count}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-cream-100">
                    <p className="text-sm text-bark-400">Missing Skills</p>
                    <p className="text-3xl font-bold text-red-500">{result.missing_count}</p>
                  </div>
                </div>

                {result.matched_skills.length > 0 && (
                  <div className="mb-6">
                    <h3 className="font-semibold mb-3 flex items-center gap-2 text-bark-800">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      Matched Skills
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {result.matched_skills.map((skill, i) => (
                        <span key={i} className="bg-cream-100 text-bark-600 rounded-full px-3 py-1 text-xs font-medium">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {result.missing_skills.length > 0 && (
                  <div className="mb-6">
                    <h3 className="font-semibold mb-3 flex items-center gap-2 text-bark-800">
                      <AlertCircle className="w-5 h-5 text-red-500" />
                      Missing Skills
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {result.missing_skills.map((skill, i) => (
                        <span key={i} className="bg-cream-100 text-bark-600 rounded-full px-3 py-1 text-xs font-medium">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {result.learning_roadmap && result.learning_roadmap.length > 0 && (
              <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-bark-800">
                    <BookOpen className="w-5 h-5 text-bark-400" />
                    Learning Roadmap
                  </CardTitle>
                  <CardDescription>Recommended courses to fill your skill gaps</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {result.learning_roadmap.map((item, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-xl border border-cream-200/60 bg-cream-100"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="font-semibold text-bark-800">
                              {item.skill}
                            </h4>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="bg-cream-100 text-bark-600 rounded-full px-3 py-1 text-xs font-medium">
                                {item.priority} priority
                              </span>
                              <span className="text-xs flex items-center gap-1 text-bark-400">
                                <Clock className="w-3 h-3" />
                                {item.estimated_time}
                              </span>
                              <span className="text-xs text-bark-400">
                                {item.difficulty}
                              </span>
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-bark-400" />
                        </div>
                        {item.recommended_courses && (
                          <div className="mt-3">
                            <p className="text-sm text-bark-400">
                              Recommended: {item.recommended_courses.join(', ')}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
