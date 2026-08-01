import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Search, MapPin, Building, Loader2, Target, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Helper function to extract error message from API response
const getErrorMessage = (error, defaultMessage) => {
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') {
    return detail;
  }
  if (detail && typeof detail === 'object') {
    return detail.message || detail.error || defaultMessage;
  }
  return defaultMessage;
};

export const JobsPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('software engineer');
  const [loading, setLoading] = useState(false);
  const [matching, setMatching] = useState(null);
  const [resumeData, setResumeData] = useState(null);
  const resumeId = searchParams.get('resume');

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const initializePage = async () => {
      if (searchQuery) {
        await searchJobs();
      }
      if (resumeId) {
        await fetchResumeData();
      }
    };
    initializePage();
  }, [resumeId]);

  const fetchResumeData = async () => {
    try {
      const response = await axios.get(`${API}/resumes/${resumeId}`);
      setResumeData(response.data);
    } catch (error) {
      console.error('Failed to fetch resume data');
    }
  };

  const searchJobs = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/jobs/search`, {
        params: { query: searchQuery, num_pages: 1 }
      });
      setJobs(response.data.data || []);
    } catch (error) {
      toast.error('Failed to fetch jobs');
    } finally {
      setLoading(false);
    }
  };

  const getSkillMatchInfo = (job) => {
    if (!resumeData?.analysis_data) return null;

    const analysis = resumeData.analysis_data;
    const resumeSkills = new Set([
      ...(analysis.technical_skills || []).map(s => s.toLowerCase()),
      ...(analysis.soft_skills || []).map(s => s.toLowerCase()),
      ...(analysis.tools_and_frameworks || []).map(s => s.toLowerCase())
    ]);

    const jobSkills = (job.job_required_skills || []).map(s => s.toLowerCase());
    const matched = jobSkills.filter(skill => resumeSkills.has(skill));
    const missing = jobSkills.filter(skill => !resumeSkills.has(skill));

    return {
      matched: matched.length,
      missing: missing.length,
      matchedSkills: matched,
      missingSkills: missing,
      totalSkills: jobSkills.length,
      matchPercentage: jobSkills.length > 0 ? Math.round((matched.length / jobSkills.length) * 100) : 0
    };
  };

  const handleMatch = async (job) => {
    if (!resumeId) {
      toast.error('Please select a resume first');
      navigate('/dashboard');
      return;
    }

    setMatching(job.job_id);
    try {
      const jobData = {
        job_id: job.job_id,
        job_title: job.job_title,
        employer_name: job.employer_name,
        job_description: job.job_description,
        job_required_skills: job.job_required_skills || [],
        job_city: job.job_city,
        job_country: job.job_country
      };

      const response = await axios.post(`${API}/jobs/match?resume_id=${resumeId}`, jobData);

      navigate(`/match/${resumeId}`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to match job'));
    } finally {
      setMatching(null);
    }
  };

  return (
    <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8" data-testid="jobs-page">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-heading font-bold text-bark-800 mb-2">Job Listings</h1>
          <p className="text-bark-400">Discover opportunities that match your skills</p>
          {resumeId && resumeData && (
            <div className="mt-4 p-4 bg-cream-100 rounded-xl border border-cream-200">
              <p className="text-sm font-medium flex items-center gap-2 text-bark-800">
                <Target className="w-4 h-4 text-bark-600" />
                Analyzing matches for: <span className="text-bark-600">{resumeData.filename}</span>
              </p>
            </div>
          )}
        </div>

        <Card className="mb-8 bg-white rounded-3xl border border-cream-200/60 shadow-soft">
          <CardContent className="pt-6">
            <div className="flex gap-4" data-testid="search-bar">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-bark-400 w-4 h-4" />
                <Input
                  placeholder="Search jobs (e.g., software engineer, data scientist)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && searchJobs()}
                  className="pl-10 bg-cream-50 border-cream-200 rounded-xl h-11 focus:border-bark-400 focus:ring-bark-400/20 text-bark-800"
                  data-testid="search-input"
                />
              </div>
              <Button onClick={searchJobs} disabled={loading} data-testid="search-btn" className="bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-12 h-12 animate-spin text-bark-400" />
          </div>
        ) : jobs.length === 0 ? (
          <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardContent className="py-20 text-center">
              <Target className="w-16 h-16 text-cream-300 mx-auto mb-4" />
              <p className="text-bark-400">No jobs found. Try a different search query.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6" data-testid="jobs-list">
            {jobs.map((job, idx) => {
              const matchInfo = resumeId ? getSkillMatchInfo(job) : null;
              
              return (
                <Card key={job.job_id || idx} className="bg-white rounded-3xl border border-cream-200/60 shadow-soft transition-all duration-300" data-testid={`job-card-${idx}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <CardTitle className="text-xl font-heading mb-2 text-bark-800">{job.job_title}</CardTitle>
                        <div className="flex items-center gap-4 text-sm text-bark-400 mb-3">
                          <div className="flex items-center gap-1">
                            <Building className="w-4 h-4" />
                            <span>{job.employer_name}</span>
                          </div>
                          {job.job_city && (
                            <div className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              <span>{job.job_city}, {job.job_country}</span>
                            </div>
                          )}
                        </div>

                        {/* Skill Match Preview */}
                        {matchInfo && (
                          <div className="mb-3 p-3 bg-cream-100 rounded-xl border border-cream-200">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-semibold text-bark-800">Your Match</span>
                              <span className={`text-lg font-bold ${
                                matchInfo.matchPercentage >= 70 ? 'text-bark-800' : 
                                matchInfo.matchPercentage >= 50 ? 'text-bark-600' : 'text-bark-400'
                              }`}>
                                {matchInfo.matchPercentage}%
                              </span>
                            </div>
                            <div className="flex gap-4 text-xs">
                              <div className="flex items-center gap-1 text-bark-800">
                                <CheckCircle2 className="w-3 h-3" />
                                <span className="font-medium">{matchInfo.matched} matched</span>
                              </div>
                              <div className="flex items-center gap-1 text-bark-400">
                                <XCircle className="w-3 h-3" />
                                <span className="font-medium">{matchInfo.missing} missing</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {resumeId && (
                        <Button
                          onClick={() => handleMatch(job)}
                          disabled={matching === job.job_id}
                          data-testid={`match-btn-${idx}`}
                          className="shrink-0 bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]"
                        >
                          {matching === job.job_id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          {matching === job.job_id ? 'Matching...' : 'View Details'}
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-bark-400 mb-4 line-clamp-3">
                      {job.job_description}
                    </p>
                    
                    {/* Required Skills with Highlighting */}
                    {job.job_required_skills && job.job_required_skills.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-bark-400 mb-2 uppercase tracking-wide">Required Skills</h4>
                        <div className="flex flex-wrap gap-2">
                          {job.job_required_skills.slice(0, 12).map((skill, skillIdx) => {
                            const hasSkill = matchInfo && matchInfo.matchedSkills.includes(skill.toLowerCase());
                            const isMissing = matchInfo && matchInfo.missingSkills.includes(skill.toLowerCase());
                            
                            return (
                              <Badge
                                key={skillIdx}
                                variant={hasSkill ? "default" : isMissing ? "destructive" : "secondary"}
                                className={`
                                  ${hasSkill ? 'bg-cream-100 text-bark-800 border-cream-200 hover:bg-cream-200' : ''}
                                  ${isMissing ? 'bg-cream-50 text-bark-400 border-cream-200 hover:bg-cream-100' : ''}
                                  ${!hasSkill && !isMissing ? 'bg-cream-100 text-bark-600 border-cream-200' : ''}
                                  transition-all duration-300 border rounded-full px-3 py-1 text-xs font-medium
                                `}
                                data-testid={`job-skill-${idx}-${skillIdx}`}
                              >
                                {hasSkill && <CheckCircle2 className="w-3 h-3 mr-1" />}
                                {isMissing && <AlertTriangle className="w-3 h-3 mr-1" />}
                                {skill}
                              </Badge>
                            );
                          })}
                        </div>
                        
                        {/* Missing Skills Alert */}
                        {matchInfo && matchInfo.missing > 0 && (
                          <div className="mt-3 p-3 bg-cream-100 border border-cream-200 rounded-xl">
                            <p className="text-xs text-bark-400 flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4" />
                              <span className="font-semibold">You're missing {matchInfo.missing} required skill{matchInfo.missing > 1 ? 's' : ''}</span>
                              - Click "View Details" to see how to improve your match
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};