import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { JobAlignmentCard } from '../components/JobAlignmentCard';
import { ArrowLeft, Target, AlertCircle, CheckCircle, TrendingUp, Award, Lightbulb, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const JobMatchPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMatch = async () => {
      await fetchMatch();
    };
    loadMatch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchMatch = async () => {
    try {
      const response = await axios.get(`${API}/matches/${id}`);
      if (response.data.length > 0) {
        setMatch(response.data[0]);
      }
    } catch (error) {
      toast.error('Failed to load alignment data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mx-auto"></div>
          <p className="text-gray-400">Analyzing job alignment...</p>
        </div>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <Card className="max-w-md backdrop-blur-xl bg-black/60 border-gray-900">
          <CardContent className="pt-6 text-center">
            <p className="text-gray-400">Alignment data not found</p>
            <Button onClick={() => navigate('/jobs')} className="mt-4 bg-gradient-to-r from-indigo-500 to-purple-600">
              Browse Jobs
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if we have new alignment data structure
  const hasAlignmentData = match.skill_coverage || match.alignment_assessment;

  return (
    <div className="min-h-screen bg-black py-12 px-4 sm:px-6 lg:px-8" data-testid="job-match-page">
      <div className="max-w-4xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate('/jobs')}
          className="mb-6 text-gray-400 hover:text-white hover:bg-gray-900"
          data-testid="back-to-jobs-btn"
        >
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Jobs
        </Button>

        <div className="mb-8 backdrop-blur-xl bg-black/60 rounded-2xl border border-gray-900 p-8">
          <h1 className="text-3xl font-heading font-bold text-white mb-2" data-testid="job-title">
            {match.job_data?.job_title || 'Job Position'}
          </h1>
          <p className="text-gray-400 flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-400" />
            {match.job_data?.employer_name || 'Company'} • {match.job_data?.job_city}, {match.job_data?.job_country}
          </p>
        </div>

        {/* Use new alignment card if we have alignment data */}
        {hasAlignmentData ? (
          <JobAlignmentCard alignment={match} />
        ) : (
          /* Legacy display for older match data */
          <div className="space-y-6">
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
              <CardHeader>
                <CardTitle className="text-white">Match Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  {match.matched_skills?.length > 0 && (
                    <div>
                      <h4 className="text-green-400 font-medium mb-2 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        Matched Skills
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {match.matched_skills.map((skill, idx) => (
                          <Badge key={idx} className="bg-green-500/20 text-green-300">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {match.skill_gaps?.length > 0 && (
                    <div>
                      <h4 className="text-amber-400 font-medium mb-2 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        Skills to Develop
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {match.skill_gaps.map((skill, idx) => (
                          <Badge key={idx} className="bg-amber-500/20 text-amber-300">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {match.recommendations?.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-indigo-400 font-medium mb-2 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4" />
                      Recommendations
                    </h4>
                    <ul className="space-y-2">
                      {match.recommendations.map((rec, idx) => (
                        <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                          <TrendingUp className="w-4 h-4 text-indigo-400 mt-0.5 flex-shrink-0" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};
  };

  const getScoreBg = (score) => {
    if (score >= 80) return 'bg-green-500/20';
    if (score >= 60) return 'bg-yellow-500/20';
    return 'bg-red-500/20';
  };

  const getPriorityColor = (priority) => {
    if (priority === 'mandatory') return 'bg-red-500/20 text-red-300 border-red-500/30';
    if (priority === 'recommended') return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
    return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
  };

  const getPriorityIcon = (priority) => {
    if (priority === 'mandatory') return <AlertTriangle className="w-4 h-4" />;
    if (priority === 'recommended') return <AlertCircle className="w-4 h-4" />;
    return <Lightbulb className="w-4 h-4" />;
  };

  const skill_gap_details = match.skill_gap_details || [];
  const mandatory_gaps = skill_gap_details.filter(s => s.priority === 'mandatory');
  const recommended_gaps = skill_gap_details.filter(s => s.priority === 'recommended');
  const optional_gaps = skill_gap_details.filter(s => s.priority === 'optional');

  return (
    <div className="min-h-screen bg-black py-12 px-4 sm:px-6 lg:px-8" data-testid="job-match-page">
      <div className="max-w-7xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate('/jobs')}
          className="mb-6 text-gray-400 hover:text-white hover:bg-gray-900"
          data-testid="back-to-jobs-btn"
        >
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Jobs
        </Button>

        <div className="mb-8 backdrop-blur-xl bg-black/60 rounded-2xl border border-gray-900 p-8">
          <h1 className="text-3xl font-heading font-bold text-white mb-2" data-testid="job-title">
            {match.job_data.job_title}
          </h1>
          <p className="text-gray-400 flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-400" />
            {match.job_data.employer_name} • {match.job_data.job_city}, {match.job_data.job_country}
          </p>
        </div>

        {/* Score Overview */}
        <div className="grid lg:grid-cols-3 gap-6 mb-6">
          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-indigo-500/50 hover:shadow-xl transition-all" data-testid="match-score-card">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className={`w-32 h-32 rounded-full ${getScoreBg(match.match_score)} mx-auto mb-4 flex items-center justify-center border-4 ${match.match_score >= 80 ? 'border-green-500' : match.match_score >= 60 ? 'border-yellow-500' : 'border-red-500'}`}>
                  <div>
                    <span className={`text-4xl font-bold ${getScoreColor(match.match_score)}`}>
                      {Math.round(match.match_score)}%
                    </span>
                    <div className="text-xs text-gray-500">Match</div>
                  </div>
                </div>
                <p className="text-sm font-medium text-white">Overall Match Score</p>
                <p className="text-xs text-gray-500 mt-1">
                  {match.match_score >= 80 ? 'Excellent fit!' : match.match_score >= 60 ? 'Good match' : 'Needs improvement'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-purple-500/50 hover:shadow-xl transition-all" data-testid="ats-score-card">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className={`w-32 h-32 rounded-full ${getScoreBg(match.ats_score)} mx-auto mb-4 flex items-center justify-center border-4 ${match.ats_score >= 80 ? 'border-green-500' : match.ats_score >= 60 ? 'border-yellow-500' : 'border-red-500'}`}>
                  <div>
                    <span className={`text-4xl font-bold ${getScoreColor(match.ats_score)}`}>
                      {Math.round(match.ats_score)}
                    </span>
                    <div className="text-xs text-gray-500">ATS</div>
                  </div>
                </div>
                <p className="text-sm font-medium text-white">ATS Compatibility</p>
                <p className="text-xs text-gray-500 mt-1">
                  {match.ats_score >= 80 ? 'System-friendly' : match.ats_score >= 60 ? 'Acceptable' : 'Needs optimization'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-fuchsia-500/50 hover:shadow-xl transition-all" data-testid="skills-summary-card">
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium flex items-center gap-2 text-white">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      Matched
                    </span>
                    <span className="text-sm font-bold text-green-400">{match.matched_skills.length}</span>
                  </div>
                  <Progress value={(match.matched_skills.length / (match.matched_skills.length + match.skill_gaps.length)) * 100} className="h-2 bg-gray-800" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium flex items-center gap-2 text-white">
                      <AlertCircle className="w-4 h-4 text-red-400" />
                      Gaps
                    </span>
                    <span className="text-sm font-bold text-red-400">{match.skill_gaps.length}</span>
                  </div>
                  <Progress value={(match.skill_gaps.length / (match.matched_skills.length + match.skill_gaps.length)) * 100} className="h-2 bg-gray-800" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Missing Skills Spotlight - NEW PROMINENT SECTION */}
          {match.skill_gaps.length > 0 && (
            <Card className="lg:col-span-2 backdrop-blur-xl bg-black/60 border-red-500/30 shadow-xl shadow-red-500/10" data-testid="missing-skills-spotlight">
              <CardHeader className="bg-gradient-to-r from-red-500/10 to-rose-500/10 border-b border-red-500/30">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center font-heading text-red-300">
                    <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center mr-3">
                      <AlertCircle className="w-6 h-6 text-white" />
                    </div>
                    Missing Skills Spotlight
                  </CardTitle>
                  <Badge variant="destructive" className="text-lg px-4 py-2 bg-red-500">
                    {match.skill_gaps.length} Gap{match.skill_gaps.length > 1 ? 's' : ''}
                  </Badge>
                </div>
                <CardDescription className="text-red-300/80 font-medium mt-2">
                  Focus on these skills to dramatically improve your chances for this role
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {/* Priority-based missing skills with enhanced visuals */}
                  {mandatory_gaps.length > 0 && (
                    <div className="bg-red-500/10 p-4 rounded-xl border border-red-500/30">
                      <div className="flex items-center gap-2 mb-3">
                        <AlertTriangle className="w-5 h-5 text-red-400" />
                        <h4 className="text-base font-bold text-red-300 uppercase tracking-wide">
                          Critical - Must Learn ({mandatory_gaps.length})
                        </h4>
                      </div>
                      <div className="space-y-3">
                        {mandatory_gaps.map((gap, idx) => (
                          <div key={idx} className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 hover:border-red-500/50 transition-all">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                                    <span className="text-white font-bold text-sm">{idx + 1}</span>
                                  </div>
                                  <h5 className="text-lg font-bold text-red-200">{gap.skill}</h5>
                                  <Badge className="bg-red-500 text-white">REQUIRED</Badge>
                                </div>
                                <p className="text-sm text-red-200/70 font-medium mb-2 pl-10">{gap.reason}</p>
                                {gap.learning_resources && (
                                  <div className="flex items-start gap-2 pl-10 mt-2 p-2 bg-red-500/10 rounded border border-red-500/20">
                                    <BookOpen className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                                    <p className="text-sm text-red-200"><span className="font-semibold">Learn:</span> {gap.learning_resources}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {recommended_gaps.length > 0 && (
                    <div className="bg-yellow-500/10 p-4 rounded-xl border border-yellow-500/30">
                      <div className="flex items-center gap-2 mb-3">
                        <AlertCircle className="w-5 h-5 text-yellow-400" />
                        <h4 className="text-base font-bold text-yellow-300 uppercase tracking-wide">
                          Important - Highly Recommended ({recommended_gaps.length})
                        </h4>
                      </div>
                      <div className="space-y-3">
                        {recommended_gaps.map((gap, idx) => (
                          <div key={idx} className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30 hover:border-yellow-500/50 transition-all">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <div className="w-7 h-7 bg-yellow-500 rounded-full flex items-center justify-center">
                                    <AlertCircle className="w-4 h-4 text-white" />
                                  </div>
                                  <h5 className="text-base font-bold text-yellow-200">{gap.skill}</h5>
                                  <Badge className="bg-yellow-500 text-white">IMPORTANT</Badge>
                                </div>
                                <p className="text-sm text-yellow-200/70 mb-2 pl-9">{gap.reason}</p>
                                {gap.learning_resources && (
                                  <div className="flex items-start gap-2 pl-9 mt-2 p-2 bg-yellow-500/10 rounded border border-yellow-500/20">
                                    <BookOpen className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                                    <p className="text-sm text-yellow-200"><span className="font-semibold">Learn:</span> {gap.learning_resources}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {optional_gaps.length > 0 && (
                    <div className="bg-blue-500/10 p-4 rounded-xl border border-blue-500/30">
                      <div className="flex items-center gap-2 mb-3">
                        <Lightbulb className="w-5 h-5 text-blue-400" />
                        <h4 className="text-sm font-bold text-blue-300 uppercase tracking-wide">
                          Nice to Have - Bonus Skills ({optional_gaps.length})
                        </h4>
                      </div>
                      <div className="grid md:grid-cols-2 gap-2">
                        {optional_gaps.map((gap, idx) => (
                          <div key={idx} className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                            <h5 className="text-sm font-semibold text-blue-200">{gap.skill}</h5>
                            <p className="text-xs text-blue-300/70 mt-1">{gap.reason}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Fallback: Show simple list if no detailed data */}
                  {skill_gap_details.length === 0 && match.skill_gaps.map((skill, idx) => (
                    <Badge key={idx} variant="destructive" className="mr-2 mb-2" data-testid={`skill-gap-${idx}`}>
                      {skill}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Matched Skills */}
          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-green-500/50 hover:shadow-xl transition-all" data-testid="matched-skills-card">
            <CardHeader className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-b border-gray-800">
              <CardTitle className="flex items-center font-heading text-white">
                <CheckCircle className="mr-2 w-5 h-5 text-green-400" />
                Your Matched Skills ({match.matched_skills.length})
              </CardTitle>
              <CardDescription className="text-gray-400">Skills you have that match this job</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {match.matched_skills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {match.matched_skills.map((skill, idx) => (
                    <Badge key={idx} className="bg-green-500/20 text-green-300 border border-green-500/30 hover:bg-green-500/30 px-3 py-1.5" data-testid={`matched-skill-${idx}`}>
                      <CheckCircle className="w-3 h-3 mr-1" />
                      {skill}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">No matching skills found</p>
              )}
            </CardContent>
          </Card>

          {/* Skill Gaps with Priorities */}
          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-red-500/50 hover:shadow-xl transition-all" data-testid="skill-gaps-card">
            <CardHeader className="bg-gradient-to-r from-red-500/10 to-rose-500/10 border-b border-gray-800">
              <CardTitle className="flex items-center font-heading text-white">
                <AlertCircle className="mr-2 w-5 h-5 text-red-400" />
                Skill Gaps Analysis ({match.skill_gaps.length})
              </CardTitle>
              <CardDescription className="text-gray-400">Skills you need to develop</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {match.skill_gaps.length > 0 ? (
                <div className="space-y-3">
                  {/* Priority-based missing skills with enhanced visuals */}
                  {mandatory_gaps.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-red-400 mb-2 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        Mandatory ({mandatory_gaps.length})
                      </h4>
                      <div className="space-y-2">
                        {mandatory_gaps.map((gap, idx) => (
                          <div key={idx} className="p-3 rounded-lg border border-red-500/30 bg-red-500/10">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1">
                                <div className="font-semibold text-red-200">{gap.skill}</div>
                                <p className="text-xs text-red-300/70 mt-1">{gap.reason}</p>
                                {gap.learning_resources && (
                                  <p className="text-xs text-red-300/70 mt-2 flex items-center gap-1">
                                    <BookOpen className="w-3 h-3" />
                                    {gap.learning_resources}
                                  </p>
                                )}
                              </div>
                              <Badge variant="destructive" className="text-xs bg-red-500">Required</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommended Skills */}
                  {recommended_gaps.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-yellow-400 mb-2 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        Recommended ({recommended_gaps.length})
                      </h4>
                      <div className="space-y-2">
                        {recommended_gaps.map((gap, idx) => (
                          <div key={idx} className="p-3 rounded-lg border border-yellow-500/30 bg-yellow-500/10">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1">
                                <div className="font-medium text-yellow-200">{gap.skill}</div>
                                <p className="text-xs text-yellow-300/70 mt-1">{gap.reason}</p>
                                {gap.learning_resources && (
                                  <p className="text-xs text-yellow-300/70 mt-2 flex items-center gap-1">
                                    <BookOpen className="w-3 h-3" />
                                    {gap.learning_resources}
                                  </p>
                                )}
                              </div>
                              <Badge className="bg-yellow-500 text-white text-xs">Important</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Optional Skills */}
                  {optional_gaps.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-blue-400 mb-2 flex items-center gap-2">
                        <Lightbulb className="w-4 h-4" />
                        Nice to Have ({optional_gaps.length})
                      </h4>
                      <div className="space-y-2">
                        {optional_gaps.map((gap, idx) => (
                          <div key={idx} className="p-3 rounded-lg border border-blue-500/30 bg-blue-500/10">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1">
                                <div className="font-medium text-blue-200">{gap.skill}</div>
                                <p className="text-xs text-blue-300/70 mt-1">{gap.reason}</p>
                              </div>
                              <Badge className="bg-blue-500 text-white text-xs">Optional</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Fallback: Show simple list if no detailed data */}
                  {skill_gap_details.length === 0 && match.skill_gaps.map((skill, idx) => (
                    <Badge key={idx} variant="destructive" className="mr-2 mb-2" data-testid={`skill-gap-${idx}`}>
                      {skill}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">No skill gaps - you meet all requirements!</p>
              )}
            </CardContent>
          </Card>

          {/* Recommendations */}
          <Card className="lg:col-span-2 backdrop-blur-xl bg-black/60 border-gray-900 hover:border-indigo-500/50 hover:shadow-xl transition-all" data-testid="recommendations-card">
            <CardHeader className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border-b border-gray-800">
              <CardTitle className="flex items-center font-heading text-white">
                <TrendingUp className="mr-2 w-5 h-5 text-indigo-400" />
                Personalized Recommendations ({match.recommendations.length})
              </CardTitle>
              <CardDescription className="text-gray-400">Action steps to improve your candidacy</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid md:grid-cols-2 gap-3">
                {match.recommendations.map((rec, idx) => (
                  <div key={idx} className="flex items-start space-x-3 p-4 bg-indigo-500/10 rounded-lg border border-indigo-500/20 hover:border-indigo-500/40 transition-all" data-testid={`recommendation-${idx}`}>
                    <div className="w-6 h-6 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-white text-xs font-bold">{idx + 1}</span>
                    </div>
                    <p className="text-sm font-medium text-gray-300">{rec}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* ATS Tips */}
          {match.ats_tips && match.ats_tips.length > 0 && (
            <Card className="lg:col-span-2 backdrop-blur-xl bg-black/60 border-gray-900 hover:border-green-500/50 hover:shadow-xl transition-all" data-testid="ats-tips-card">
              <CardHeader className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-b border-gray-800">
                <CardTitle className="flex items-center font-heading text-white">
                  <Target className="mr-2 w-5 h-5 text-green-400" />
                  ATS Optimization Tips for This Job
                </CardTitle>
                <CardDescription className="text-gray-400">Make your application system-friendly</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-3">
                  {match.ats_tips.map((tip, idx) => (
                    <div key={idx} className="flex items-start space-x-3 p-3 bg-green-500/10 rounded-lg border border-green-500/20" data-testid={`ats-tip-${idx}`}>
                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <CheckCircle className="w-4 h-4 text-white" />
                      </div>
                      <p className="text-sm text-green-200">{tip}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};