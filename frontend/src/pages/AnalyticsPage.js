import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  Area, AreaChart
} from 'recharts';
import { 
  TrendingUp, Award, Target, Calendar, BarChart3, 
  ArrowLeft, Star, Zap, Users, Clock, Activity
} from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const COLORS = ['#8b7355', '#a69070', '#c4a882', '#d4b896', '#6b5b4a', '#9c8b7a'];

export const AnalyticsPage = () => {
  const [resumes, setResumes] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const fetchAnalyticsData = async () => {
    try {
      const [resumesRes] = await Promise.all([
        axios.get(`${API}/resumes`)
      ]);
      
      setResumes(resumesRes.data);

      const allMatches = [];
      for (const resume of resumesRes.data) {
        try {
          const matchesRes = await axios.get(`${API}/matches/${resume.id}`);
          allMatches.push(...matchesRes.data);
        } catch (err) {
          // Skip if no matches found
        }
      }
      setMatches(allMatches);
      
    } catch (error) {
      toast.error('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const getSkillsOverview = () => {
    const analyzed = resumes.filter(r => r.analysis_data);
    return analyzed.map(r => ({
      name: r.filename.slice(0, 15) + '...',
      technical: r.analysis_data.technical_skills?.length || 0,
      soft: r.analysis_data.soft_skills?.length || 0,
      tools: r.analysis_data.tools_and_frameworks?.length || 0,
      experience: r.analysis_data.years_of_experience || 0,
      date: new Date(r.upload_date).toLocaleDateString()
    }));
  };

  const getSkillDensity = () => {
    const allSkills = {};
    resumes.forEach(r => {
      if (r.analysis_data) {
        const skills = [
          ...(r.analysis_data.technical_skills || []),
          ...(r.analysis_data.tools_and_frameworks || [])
        ];
        skills.forEach(skill => {
          allSkills[skill] = (allSkills[skill] || 0) + 1;
        });
      }
    });

    return Object.entries(allSkills)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({ name, count }));
  };

  const getAlignmentDistribution = () => {
    const distribution = {
      'Strong Alignment': 0,
      'Moderate Alignment': 0,
      'Limited Alignment': 0,
      'Not Evaluated': 0
    };

    matches.forEach(match => {
      const assessment = match.alignment_assessment?.assessment;
      if (assessment?.includes('Strong')) distribution['Strong Alignment']++;
      else if (assessment?.includes('Moderate')) distribution['Moderate Alignment']++;
      else if (assessment?.includes('Limited')) distribution['Limited Alignment']++;
      else distribution['Not Evaluated']++;
    });

    return Object.entries(distribution).map(([name, value]) => ({ name, value }));
  };

  const getCommunicationStrengths = () => {
    if (resumes.length === 0) return [];

    const latestResume = resumes
      .filter(r => r.analysis_data?.communication_insights)
      .sort((a, b) => new Date(b.upload_date) - new Date(a.upload_date))[0];

    if (!latestResume || !latestResume.analysis_data?.communication_insights) {
      return [
        { category: 'Technical Skills', value: 0, fullMark: 100 },
        { category: 'Experience', value: 0, fullMark: 100 },
        { category: 'Education', value: 0, fullMark: 100 },
        { category: 'Certifications', value: 0, fullMark: 100 }
      ];
    }

    const insights = latestResume.analysis_data.communication_insights;
    const clearCount = insights.clearly_communicates?.length || 0;
    const unclearCount = insights.unclear_or_missing?.length || 0;
    
    return [
      { category: 'Clear Communication', value: clearCount * 20, fullMark: 100 },
      { category: 'Areas to Improve', value: Math.max(0, 100 - unclearCount * 15), fullMark: 100 },
      { category: 'Strengths', value: (insights.communication_strengths?.length || 0) * 20, fullMark: 100 },
      { category: 'Overall', value: insights.overall_assessment?.effectiveness === 'Highly Effective' ? 90 : 
                            insights.overall_assessment?.effectiveness === 'Moderately Effective' ? 60 : 30, fullMark: 100 }
    ];
  };

  const getAverageMatchScore = () => {
    if (matches.length === 0) return 0;
    return (matches.reduce((sum, m) => sum + m.match_score, 0) / matches.length).toFixed(1);
  };

  const getBestMatch = () => {
    if (matches.length === 0) return null;
    return matches.reduce((best, m) => m.match_score > best.match_score ? m : best);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-100">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-bark-800 mx-auto"></div>
          <p className="text-bark-400">Loading analytics...</p>
        </div>
      </div>
    );
  }

  const skillsOverview = getSkillsOverview();
  const skillDensity = getSkillDensity();
  const alignmentDistribution = getAlignmentDistribution();
  const communicationStrengths = getCommunicationStrengths();
  const avgMatchScore = getAverageMatchScore();
  const bestMatch = getBestMatch();

  return (
    <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/dashboard')}
            className="mb-4 text-sm text-bark-400 hover:text-bark-800 transition-colors inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-bark-800 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-cream-100" />
            </div>
            <div>
              <h1 className="text-4xl font-heading font-bold text-bark-800">Portfolio Analytics</h1>
              <p className="text-bark-400">Comprehensive insights into your resume performance</p>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-bark-400 font-medium">Total Resumes</p>
                  <p className="text-3xl font-bold text-bark-800">{resumes.length}</p>
                </div>
                <Target className="w-10 h-10 text-bark-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-bark-400 font-medium">Avg Match Score</p>
                  <p className="text-3xl font-bold text-bark-800">{avgMatchScore}%</p>
                </div>
                <Star className="w-10 h-10 text-bark-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-bark-400 font-medium">Job Matches</p>
                  <p className="text-3xl font-bold text-bark-800">{matches.length}</p>
                </div>
                <Zap className="w-10 h-10 text-bark-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-bark-400 font-medium">Analyzed</p>
                  <p className="text-3xl font-bold text-bark-800">
                    {resumes.filter(r => r.analysis_data).length}
                  </p>
                </div>
                <Activity className="w-10 h-10 text-bark-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Analytics */}
        <Tabs defaultValue="skills-overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-cream-100 border border-cream-200/60">
            <TabsTrigger value="skills-overview" className="data-[state=active]:bg-bark-800 data-[state=active]:text-cream-100 rounded-xl">Resume Overview</TabsTrigger>
            <TabsTrigger value="skills" className="data-[state=active]:bg-bark-800 data-[state=active]:text-cream-100 rounded-xl">Skills Analysis</TabsTrigger>
            <TabsTrigger value="alignments" className="data-[state=active]:bg-bark-800 data-[state=active]:text-cream-100 rounded-xl">Job Alignments</TabsTrigger>
            <TabsTrigger value="communication" className="data-[state=active]:bg-bark-800 data-[state=active]:text-cream-100 rounded-xl">Communication</TabsTrigger>
          </TabsList>

          {/* Skills Overview Chart */}
          <TabsContent value="skills-overview" className="space-y-4">
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-bark-800">
                  <TrendingUp className="w-5 h-5 text-bark-400" />
                  Resume Evolution
                </CardTitle>
                <CardDescription className="text-bark-400">
                  Track how your skills and experience develop across resume versions
                </CardDescription>
              </CardHeader>
              <CardContent>
                {skillsOverview.length > 0 ? (
                  <ResponsiveContainer width="100%" height={400}>
                    <AreaChart data={skillsOverview}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5ddd3" />
                      <XAxis dataKey="date" stroke="#a69070" />
                      <YAxis stroke="#a69070" />
                      <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5ddd3', borderRadius: '12px' }} />
                      <Legend />
                      <Area 
                        type="monotone" 
                        dataKey="technical" 
                        stroke="#8b7355" 
                        fillOpacity={1} 
                        fill="#8b7355" 
                        fillOpacity={0.15}
                        name="Technical Skills"
                      />
                      <Line type="monotone" dataKey="soft" stroke="#6b5b4a" name="Soft Skills" />
                      <Line type="monotone" dataKey="tools" stroke="#a69070" name="Tools & Frameworks" />
                      <Line type="monotone" dataKey="experience" stroke="#c4a882" name="Years of Experience" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-12 text-bark-400">
                    No analyzed resumes yet. Upload and analyze a resume to see your evolution.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Skills Density Chart */}
          <TabsContent value="skills" className="space-y-4">
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-bark-800">
                  <Award className="w-5 h-5 text-bark-400" />
                  Top Skills Across Portfolio
                </CardTitle>
                <CardDescription className="text-bark-400">
                  Most frequently mentioned skills in your resumes
                </CardDescription>
              </CardHeader>
              <CardContent>
                {skillDensity.length > 0 ? (
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={skillDensity} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5ddd3" />
                      <XAxis type="number" stroke="#a69070" />
                      <YAxis dataKey="name" type="category" width={120} stroke="#a69070" />
                      <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5ddd3', borderRadius: '12px' }} />
                      <Bar dataKey="count" fill="#8b7355">
                        {skillDensity.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-12 text-bark-400">
                    No skills data available. Analyze your resumes to see skill distribution.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Job Alignment Distribution */}
          <TabsContent value="alignments" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-bark-800">
                    <Target className="w-5 h-5 text-bark-400" />
                    Alignment Distribution
                  </CardTitle>
                  <CardDescription className="text-bark-400">
                    How your applications align with job requirements
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {alignmentDistribution.some(d => d.value > 0) ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={alignmentDistribution.filter(d => d.value > 0)}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {alignmentDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5ddd3', borderRadius: '12px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center py-12 text-bark-400">
                      No job alignments yet. Match your resume with jobs to see distribution.
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Best Match Card */}
              <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-bark-800">
                    <Star className="w-5 h-5 text-bark-400" />
                    Best Alignment
                  </CardTitle>
                  <CardDescription className="text-bark-400">
                    Your strongest job alignment
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {bestMatch ? (
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg text-bark-800">{bestMatch.job_data?.job_title}</h3>
                          <p className="text-sm text-bark-400">{bestMatch.job_data?.employer_name}</p>
                          <p className="text-xs text-bark-400/70 mt-1">
                            {bestMatch.job_data?.job_city}, {bestMatch.job_data?.job_country}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-xl font-bold text-bark-800">
                            {bestMatch.alignment_assessment?.assessment || 'Analyzing'}
                          </div>
                          <p className="text-xs text-bark-400">{bestMatch.alignment_assessment?.confidence || ''} confidence</p>
                        </div>
                      </div>
                      
                      <div className="pt-4 border-t border-cream-200/60">
                        <p className="text-sm font-medium mb-2 text-bark-800">Matched Skills:</p>
                        <div className="flex flex-wrap gap-2">
                          {(bestMatch.matched_skills || bestMatch.skill_coverage?.matched_skills?.map(s => s.skill) || []).slice(0, 5).map(skill => (
                            <span key={skill} className="bg-cream-100 text-bark-600 rounded-full px-3 py-1 text-xs font-medium">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <Button 
                        className="w-full bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]"
                        onClick={() => navigate('/jobs')}
                      >
                        View All Alignments
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-bark-400">
                      No alignments yet. Start matching your resume with jobs!
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Communication Strengths Radar */}
          <TabsContent value="communication" className="space-y-4">
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-bark-800">
                  <Users className="w-5 h-5 text-bark-400" />
                  Communication Effectiveness
                </CardTitle>
                <CardDescription className="text-bark-400">
                  How effectively your resume communicates your qualifications
                </CardDescription>
              </CardHeader>
              <CardContent>
                {communicationStrengths.length > 0 ? (
                  <div className="grid md:grid-cols-2 gap-8">
                    <ResponsiveContainer width="100%" height={300}>
                      <RadarChart data={communicationStrengths}>
                        <PolarGrid stroke="#e5ddd3" />
                        <PolarAngleAxis dataKey="category" stroke="#a69070" />
                        <PolarRadiusAxis domain={[0, 100]} stroke="#a69070" />
                        <Radar name="Effectiveness" dataKey="value" stroke="#8b7355" fill="#8b7355" fillOpacity={0.6} />
                        <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5ddd3', borderRadius: '12px' }} />
                      </RadarChart>
                    </ResponsiveContainer>

                    <div className="space-y-4">
                      <div>
                        <h4 className="font-semibold text-bark-800 mb-2">Strengths</h4>
                        <div className="space-y-2">
                          {communicationStrengths
                            .filter(s => s.value >= 70)
                            .map(s => (
                              <div key={s.category} className="flex items-center justify-between p-2 bg-cream-100 rounded-lg border border-cream-200/60">
                                <span className="text-sm text-bark-600">{s.category}</span>
                                <span className="font-bold text-bark-800">{s.value}%</span>
                              </div>
                            ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold text-bark-800 mb-2">Areas to Improve</h4>
                        <div className="space-y-2">
                          {communicationStrengths
                            .filter(s => s.value < 70)
                            .map(s => (
                              <div key={s.category} className="flex items-center justify-between p-2 bg-cream-100 rounded-lg border border-cream-200/60">
                                <span className="text-sm text-bark-600">{s.category}</span>
                                <span className="font-bold text-bark-800">{s.value}%</span>
                              </div>
                            ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-bark-400">
                    No data available. Analyze your resume to see communication insights.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};
