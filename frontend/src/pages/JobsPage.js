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
      toast.error(error.response?.data?.detail || 'Failed to match job');
    } finally {
      setMatching(null);
    }
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-black" data-testid="jobs-page">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-heading font-bold text-white mb-2">Job Listings</h1>
          <p className="text-gray-500">Discover opportunities that match your skills</p>
          {resumeId && resumeData && (
            <div className="mt-4 p-4 bg-indigo-500/10 rounded-lg border border-indigo-500/30">
              <p className="text-sm font-medium flex items-center gap-2 text-white">
                <Target className="w-4 h-4 text-indigo-400" />
                Analyzing matches for: <span className="text-indigo-400">{resumeData.filename}</span>
              </p>
            </div>
          )}
        </div>

        <Card className="mb-8 backdrop-blur-xl bg-black/60 border-gray-900">
          <CardContent className="pt-6">
            <div className="flex gap-4" data-testid="search-bar">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 w-4 h-4" />
                <Input
                  placeholder="Search jobs (e.g., software engineer, data scientist)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && searchJobs()}
                  className="pl-10 bg-gray-900/50 border-gray-800 text-white"
                  data-testid="search-input"
                />
              </div>
              <Button onClick={searchJobs} disabled={loading} data-testid="search-btn" className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-12 h-12 animate-spin text-indigo-500" />
          </div>
        ) : jobs.length === 0 ? (
          <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
            <CardContent className="py-20 text-center">
              <Target className="w-16 h-16 text-gray-700 mx-auto mb-4" />
              <p className="text-gray-500">No jobs found. Try a different search query.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6" data-testid="jobs-list">
            {jobs.map((job, idx) => {
              const matchInfo = resumeId ? getSkillMatchInfo(job) : null;
              
              return (
                <Card key={job.job_id || idx} className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-indigo-500/50 hover:shadow-xl hover:shadow-indigo-500/20 transition-all duration-300" data-testid={`job-card-${idx}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <CardTitle className="text-xl font-heading mb-2 text-white">{job.job_title}</CardTitle>
                        <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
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
                          <div className="mb-3 p-3 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 rounded-lg border border-indigo-500/30">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-semibold text-white">Your Match</span>
                              <span className={`text-lg font-bold ${
                                matchInfo.matchPercentage >= 70 ? 'text-green-400' : 
                                matchInfo.matchPercentage >= 50 ? 'text-yellow-400' : 'text-red-400'
                              }`}>
                                {matchInfo.matchPercentage}%
                              </span>
                            </div>
                            <div className="flex gap-4 text-xs">
                              <div className="flex items-center gap-1 text-green-400">
                                <CheckCircle2 className="w-3 h-3" />
                                <span className="font-medium">{matchInfo.matched} matched</span>
                              </div>
                              <div className="flex items-center gap-1 text-red-400">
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
                          className="shrink-0 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
                        >
                          {matching === job.job_id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          {matching === job.job_id ? 'Matching...' : 'View Details'}
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-400 mb-4 line-clamp-3">
                      {job.job_description}
                    </p>
                    
                    {/* Required Skills with Highlighting */}
                    {job.job_required_skills && job.job_required_skills.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Required Skills</h4>
                        <div className="flex flex-wrap gap-2">
                          {job.job_required_skills.slice(0, 12).map((skill, skillIdx) => {
                            const hasSkill = matchInfo && matchInfo.matchedSkills.includes(skill.toLowerCase());
                            const isMissing = matchInfo && matchInfo.missingSkills.includes(skill.toLowerCase());
                            
                            return (
                              <Badge
                                key={skillIdx}
                                variant={hasSkill ? "default" : isMissing ? "destructive" : "secondary"}
                                className={`
                                  ${hasSkill ? 'bg-green-500/20 text-green-300 border-green-500/30 hover:bg-green-500/30' : ''}
                                  ${isMissing ? 'bg-red-500/20 text-red-300 border-red-500/30 hover:bg-red-500/30' : ''}
                                  ${!hasSkill && !isMissing ? 'bg-gray-800 text-gray-300 border-gray-700' : ''}
                                  transition-all duration-300 border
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
                          <div className="mt-3 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                            <p className="text-xs text-red-300 flex items-center gap-2">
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