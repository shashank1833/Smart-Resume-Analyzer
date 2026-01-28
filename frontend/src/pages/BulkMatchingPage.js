import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { 
  ArrowLeft, Zap, Target, Clock, TrendingUp, 
  Star, RefreshCw, CheckCircle2, Search, Loader2,
  Award, Briefcase
} from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const BulkMatchingPage = () => {
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState('');
  const [jobQuery, setJobQuery] = useState('');
  const [numJobs, setNumJobs] = useState(20);
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState(null);
  const [polling, setPolling] = useState(false);
  const navigate = useNavigate();

  const fetchResumes = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/resumes`);
      const analyzed = response.data.filter(r => r.analysis_data);
      setResumes(analyzed);
      if (analyzed.length > 0 && !selectedResume) {
        setSelectedResume(analyzed[0].id);
      }
    } catch (error) {
      toast.error('Failed to fetch resumes');
    }
  }, [selectedResume]);

  const checkSessionStatus = useCallback(async () => {
    if (!session) return;

    try {
      const response = await axios.get(`${API}/jobs/bulk-match/${session.session_id}`);
      setSession(response.data);

      if (response.data.status === 'completed') {
        setPolling(false);
        toast.success(`Bulk matching complete! Matched ${response.data.total_jobs} jobs`);
      } else if (response.data.status === 'failed') {
        setPolling(false);
        toast.error('Bulk matching failed. Please try again.');
      }
    } catch (error) {
      console.error('Failed to check session status:', error);
    }
  }, [session]);

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  useEffect(() => {
    let interval;
    if (session && session.status === 'processing' && polling) {
      interval = setInterval(() => checkSessionStatus(), 2000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [session, polling, checkSessionStatus]);

  const handleStartBulkMatch = async () => {
    if (!selectedResume) {
      toast.error('Please select a resume');
      return;
    }

    if (!jobQuery.trim()) {
      toast.error('Please enter a job search query');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/jobs/bulk-match`, {
        resume_id: selectedResume,
        job_query: jobQuery,
        num_jobs: numJobs
      });

      setSession(response.data);
      setPolling(true);
      toast.success('Bulk matching started! This may take a few moments...');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to start bulk matching');
    } finally {
      setLoading(false);
    }
  };

  const getProgressPercentage = () => {
    if (!session) return 0;
    if (session.status === 'completed') return 100;
    if (session.status === 'processing') return 50;
    return 0;
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-black">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="mb-4 text-gray-400 hover:text-white hover:bg-gray-900"
          >
            <ArrowLeft className="mr-2 w-4 h-4" />
            Back to Dashboard
          </Button>
          
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-heading font-bold text-white">Bulk Job Matching</h1>
              <p className="text-gray-500">Match your resume against multiple jobs at once</p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Configuration Panel */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Search className="w-5 h-5 text-indigo-400" />
                  Configure Bulk Match
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Select your resume and enter job search criteria
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Resume Selection */}
                <div>
                  <label className="text-sm font-medium mb-2 block text-white">
                    Select Resume
                  </label>
                  <select
                    value={selectedResume}
                    onChange={(e) => setSelectedResume(e.target.value)}
                    className="w-full p-3 border border-gray-700 bg-gray-900 text-white rounded-lg focus:ring-2 focus:ring-indigo-500"
                    disabled={loading || polling}
                  >
                    <option value="">Choose a resume...</option>
                    {resumes.map(resume => (
                      <option key={resume.id} value={resume.id}>
                        {resume.filename} (v{resume.current_version || 1})
                      </option>
                    ))}
                  </select>
                  {resumes.length === 0 && (
                    <p className="text-sm text-gray-500 mt-2">
                      No analyzed resumes found. Please analyze a resume first.
                    </p>
                  )}
                </div>

                {/* Job Query */}
                <div>
                  <label className="text-sm font-medium mb-2 block text-white">
                    Job Search Query
                  </label>
                  <Input
                    placeholder="e.g., Software Engineer Python Remote"
                    value={jobQuery}
                    onChange={(e) => setJobQuery(e.target.value)}
                    disabled={loading || polling}
                    className="text-lg bg-gray-900 border-gray-700 text-white"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Use keywords like job title, skills, or location
                  </p>
                </div>

                {/* Number of Jobs */}
                <div>
                  <label className="text-sm font-medium mb-2 block text-white">
                    Number of Jobs (Max: 50)
                  </label>
                  <Input
                    type="number"
                    min="5"
                    max="50"
                    value={numJobs}
                    onChange={(e) => setNumJobs(Math.min(50, Math.max(5, parseInt(e.target.value) || 20)))}
                    disabled={loading || polling}
                    className="bg-gray-900 border-gray-700 text-white"
                  />
                </div>

                {/* Start Button */}
                <Button
                  onClick={handleStartBulkMatch}
                  disabled={loading || polling || !selectedResume || !jobQuery.trim()}
                  className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
                  size="lg"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="mr-2 w-5 h-5 animate-spin" />
                      Starting Bulk Match...
                    </>
                  ) : (
                    <>
                      <Zap className="mr-2 w-5 h-5" />
                      Start Bulk Matching
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Progress Card */}
            {session && (
              <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    {session.status === 'completed' ? (
                      <CheckCircle2 className="w-5 h-5 text-green-400" />
                    ) : (
                      <Clock className="w-5 h-5 text-blue-400" />
                    )}
                    Matching Progress
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-white">
                        {session.status === 'processing' && 'Processing...'}
                        {session.status === 'completed' && 'Completed!'}
                        {session.status === 'failed' && 'Failed'}
                      </span>
                      <span className="text-gray-500">
                        {session.status === 'completed' 
                          ? `${session.matches?.length || 0}/${session.total_jobs} jobs matched`
                          : `${session.total_jobs} jobs queued`
                        }
                      </span>
                    </div>
                    <div className="w-full bg-gray-800 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full transition-all duration-500 ${
                          session.status === 'completed'
                            ? 'bg-green-500'
                            : 'bg-indigo-500 animate-pulse'
                        }`}
                        style={{ width: `${getProgressPercentage()}%` }}
                      />
                    </div>
                  </div>

                  {session.status === 'processing' && (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Analyzing job postings and calculating match scores...</span>
                    </div>
                  )}

                  {session.status === 'completed' && (
                    <Button
                      onClick={() => navigate('/jobs')}
                      className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
                    >
                      View All Matches
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Top Matches Sidebar */}
          <div>
            <Card className="sticky top-4 backdrop-blur-xl bg-black/60 border-gray-900">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Star className="w-5 h-5 text-yellow-500" />
                  Top Matches
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Best matching jobs from this session
                </CardDescription>
              </CardHeader>
              <CardContent>
                {session?.top_matches && session.top_matches.length > 0 ? (
                  <div className="space-y-4">
                    {session.top_matches.map((match, index) => (
                      <div
                        key={match.match_id}
                        className="p-4 border border-gray-800 rounded-lg hover:bg-gray-900/50 hover:border-indigo-500/50 transition cursor-pointer"
                        onClick={() => navigate('/jobs')}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                              index === 0 ? 'bg-yellow-500 text-yellow-900' :
                              index === 1 ? 'bg-gray-400 text-gray-800' :
                              index === 2 ? 'bg-orange-400 text-orange-900' :
                              'bg-blue-500/20 text-blue-300'
                            }`}>
                              {index + 1}
                            </div>
                            {index < 3 && (
                              <Award className={`w-5 h-5 ${
                                index === 0 ? 'text-yellow-500' :
                                index === 1 ? 'text-gray-400' :
                                'text-orange-500'
                              }`} />
                            )}
                          </div>
                          <Badge variant="default" className="bg-green-600">
                            {match.match_score.toFixed(1)}%
                          </Badge>
                        </div>

                        <h4 className="font-semibold text-sm mb-1 line-clamp-2 text-white">
                          {match.job_title}
                        </h4>
                        <p className="text-xs text-gray-500 flex items-center gap-1">
                          <Briefcase className="w-3 h-3" />
                          {match.employer}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Target className="w-12 h-12 text-gray-700 mx-auto mb-3 opacity-50" />
                    <p className="text-sm text-gray-500">
                      {session 
                        ? 'Calculating top matches...' 
                        : 'Top matches will appear here after bulk matching'
                      }
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Stats */}
            {session && session.status === 'completed' && (
              <Card className="mt-4 backdrop-blur-xl bg-black/60 border-gray-900">
                <CardHeader>
                  <CardTitle className="text-lg text-white">Session Statistics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-500">Total Jobs</span>
                    <span className="font-bold text-white">{session.total_jobs}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-500">Matches Found</span>
                    <span className="font-bold text-green-400">{session.matches?.length || 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-500">Avg Score</span>
                    <span className="font-bold text-white">
                      {session.top_matches && session.top_matches.length > 0
                        ? (session.top_matches.reduce((sum, m) => sum + m.match_score, 0) / session.top_matches.length).toFixed(1)
                        : 'N/A'
                      }%
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* How It Works */}
        <Card className="mt-8 backdrop-blur-xl bg-black/60 border-gray-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <TrendingUp className="w-5 h-5 text-indigo-400" />
              How Bulk Matching Works
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-500/20 text-blue-300 rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold border border-blue-500/30">
                  1
                </div>
                <h4 className="font-semibold mb-1 text-white">Select Resume</h4>
                <p className="text-sm text-gray-500">
                  Choose an analyzed resume from your portfolio
                </p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-green-500/20 text-green-300 rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold border border-green-500/30">
                  2
                </div>
                <h4 className="font-semibold mb-1 text-white">Enter Query</h4>
                <p className="text-sm text-gray-500">
                  Specify job title, skills, or keywords
                </p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-purple-500/20 text-purple-300 rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold border border-purple-500/30">
                  3
                </div>
                <h4 className="font-semibold mb-1 text-white">AI Processing</h4>
                <p className="text-sm text-gray-500">
                  Advanced algorithm matches your profile to jobs
                </p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-yellow-500/20 text-yellow-300 rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold border border-yellow-500/30">
                  4
                </div>
                <h4 className="font-semibold mb-1 text-white">Get Results</h4>
                <p className="text-sm text-gray-500">
                  Receive ranked matches with detailed insights
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
