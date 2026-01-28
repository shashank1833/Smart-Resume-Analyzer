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

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'];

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

      // Fetch all matches for all resumes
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

  // Calculate analytics metrics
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
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading analytics...</p>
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
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-heading font-bold text-white">Portfolio Analytics</h1>
              <p className="text-gray-500">Comprehensive insights into your resume performance</p>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-500/20 transition-all">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Total Resumes</p>
                  <p className="text-3xl font-bold gradient-text">{resumes.length}</p>
                </div>
                <Target className="w-10 h-10 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-green-500/50 hover:shadow-xl hover:shadow-green-500/20 transition-all">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Avg Match Score</p>
                  <p className="text-3xl font-bold gradient-text">{avgMatchScore}%</p>
                </div>
                <Star className="w-10 h-10 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-purple-500/50 hover:shadow-xl hover:shadow-purple-500/20 transition-all">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Job Matches</p>
                  <p className="text-3xl font-bold gradient-text">{matches.length}</p>
                </div>
                <Zap className="w-10 h-10 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-orange-500/50 hover:shadow-xl hover:shadow-orange-500/20 transition-all">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Analyzed</p>
                  <p className="text-3xl font-bold gradient-text">
                    {resumes.filter(r => r.analysis_data).length}
                  </p>
                </div>
                <Activity className="w-10 h-10 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Analytics */}
        <Tabs defaultValue="skills-overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-gray-900 border border-gray-800">
            <TabsTrigger value="skills-overview" className="data-[state=active]:bg-indigo-500 data-[state=active]:text-white">Resume Overview</TabsTrigger>
            <TabsTrigger value="skills" className="data-[state=active]:bg-indigo-500 data-[state=active]:text-white">Skills Analysis</TabsTrigger>
            <TabsTrigger value="alignments" className="data-[state=active]:bg-indigo-500 data-[state=active]:text-white">Job Alignments</TabsTrigger>
            <TabsTrigger value="communication" className="data-[state=active]:bg-indigo-500 data-[state=active]:text-white">Communication</TabsTrigger>
          </TabsList>

          {/* Skills Overview Chart */}
          <TabsContent value="skills-overview" className="space-y-4">
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <TrendingUp className="w-5 h-5 text-indigo-400" />
                  Resume Evolution
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Track how your skills and experience develop across resume versions
                </CardDescription>
              </CardHeader>
              <CardContent>
                {skillsOverview.length > 0 ? (
                  <ResponsiveContainer width="100%" height={400}>
                    <AreaChart data={skillsOverview}>
                      <defs>
                        <linearGradient id="colorTech" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" />
                      <YAxis stroke="#9ca3af" />
                      <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }} />
                      <Legend />
                      <Area 
                        type="monotone" 
                        dataKey="technical" 
                        stroke="#6366f1" 
                        fillOpacity={1} 
                        fill="url(#colorTech)" 
                        name="Technical Skills"
                      />
                      <Line type="monotone" dataKey="soft" stroke="#10b981" name="Soft Skills" />
                      <Line type="monotone" dataKey="tools" stroke="#f59e0b" name="Tools & Frameworks" />
                      <Line type="monotone" dataKey="experience" stroke="#ec4899" name="Years of Experience" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    No analyzed resumes yet. Upload and analyze a resume to see your evolution.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Skills Density Chart */}
          <TabsContent value="skills" className="space-y-4">
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Award className="w-5 h-5 text-indigo-400" />
                  Top Skills Across Portfolio
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Most frequently mentioned skills in your resumes
                </CardDescription>
              </CardHeader>
              <CardContent>
                {skillDensity.length > 0 ? (
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={skillDensity} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis type="number" stroke="#9ca3af" />
                      <YAxis dataKey="name" type="category" width={120} stroke="#9ca3af" />
                      <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }} />
                      <Bar dataKey="count" fill="#6366f1">
                        {skillDensity.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    No skills data available. Analyze your resumes to see skill distribution.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Job Alignment Distribution */}
          <TabsContent value="alignments" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Target className="w-5 h-5 text-indigo-400" />
                    Alignment Distribution
                  </CardTitle>
                  <CardDescription className="text-gray-400">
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
                        <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center py-12 text-gray-500">
                      No job alignments yet. Match your resume with jobs to see distribution.
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Best Match Card */}
              <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Star className="w-5 h-5 text-yellow-500" />
                    Best Alignment
                  </CardTitle>
                  <CardDescription className="text-gray-400">
                    Your strongest job alignment
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {bestMatch ? (
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg text-white">{bestMatch.job_data?.job_title}</h3>
                          <p className="text-sm text-gray-400">{bestMatch.job_data?.employer_name}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            {bestMatch.job_data?.job_city}, {bestMatch.job_data?.job_country}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-xl font-bold text-green-400">
                            {bestMatch.alignment_assessment?.assessment || 'Analyzing'}
                          </div>
                          <p className="text-xs text-gray-500">{bestMatch.alignment_assessment?.confidence || ''} confidence</p>
                        </div>
                      </div>
                      
                      <div className="pt-4 border-t border-gray-800">
                        <p className="text-sm font-medium mb-2 text-white">Matched Skills:</p>
                        <div className="flex flex-wrap gap-2">
                          {(bestMatch.matched_skills || bestMatch.skill_coverage?.matched_skills?.map(s => s.skill) || []).slice(0, 5).map(skill => (
                            <span key={skill} className="text-xs px-2 py-1 bg-green-500/20 text-green-300 rounded border border-green-500/30">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <Button 
                        className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700" 
                        onClick={() => navigate('/jobs')}
                      >
                        View All Alignments
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-500">
                      No alignments yet. Start matching your resume with jobs!
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Communication Strengths Radar */}
          <TabsContent value="communication" className="space-y-4">
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Users className="w-5 h-5 text-indigo-400" />
                  Communication Effectiveness
                </CardTitle>
                <CardDescription className="text-gray-400">
                  How effectively your resume communicates your qualifications
                </CardDescription>
              </CardHeader>
              <CardContent>
                {communicationStrengths.length > 0 ? (
                  <div className="grid md:grid-cols-2 gap-8">
                    <ResponsiveContainer width="100%" height={300}>
                      <RadarChart data={communicationStrengths}>
                        <PolarGrid stroke="#374151" />
                        <PolarAngleAxis dataKey="category" stroke="#9ca3af" />
                        <PolarRadiusAxis domain={[0, 100]} stroke="#9ca3af" />
                        <Radar name="Effectiveness" dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.6} />
                        <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }} />
                      </RadarChart>
                    </ResponsiveContainer>

                    <div className="space-y-4">
                      <div>
                        <h4 className="font-semibold text-green-400 mb-2">Strengths</h4>
                        <div className="space-y-2">
                          {communicationStrengths
                            .filter(s => s.value >= 70)
                            .map(s => (
                              <div key={s.category} className="flex items-center justify-between p-2 bg-green-500/10 rounded border border-green-500/30">
                                <span className="text-sm text-green-200">{s.category}</span>
                                <span className="font-bold text-green-400">{s.value}%</span>
                              </div>
                            ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold text-orange-400 mb-2">Areas to Improve</h4>
                        <div className="space-y-2">
                          {communicationStrengths
                            .filter(s => s.value < 70)
                            .map(s => (
                              <div key={s.category} className="flex items-center justify-between p-2 bg-orange-500/10 rounded border border-orange-500/30">
                                <span className="text-sm text-orange-200">{s.category}</span>
                                <span className="font-bold text-orange-400">{s.value}%</span>
                              </div>
                            ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">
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
