import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ResumeInsightsCard } from '../components/ResumeInsightsCard';
import { ArrowLeft, Briefcase, Award, Code, Users, GraduationCap, Target, TrendingUp, Star, Sparkles, Calendar, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const ResumeAnalysisPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadResume = async () => {
      await fetchResume();
    };
    loadResume();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchResume = async () => {
    try {
      const response = await axios.get(`${API}/resumes/${id}`);
      setResume(response.data);
    } catch (error) {
      toast.error('Failed to load resume');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-500 mx-auto"></div>
          <p className="text-gray-400 animate-pulse">Analyzing your resume...</p>
        </div>
      </div>
    );
  }

  if (!resume || !resume.analysis_data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <Card className="max-w-md backdrop-blur-xl bg-black/60 border-gray-900">
          <CardContent className="pt-6 text-center">
            <p className="text-gray-400">Resume not analyzed yet</p>
            <Button onClick={() => navigate('/dashboard')} className="mt-4 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700">
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const analysis = resume.analysis_data;
  const allSkills = [
    ...(analysis.technical_skills || []),
    ...(analysis.soft_skills || []),
    ...(analysis.tools_and_frameworks || [])
  ];

  return (
    <div className="min-h-screen bg-black py-12 px-4 sm:px-6 lg:px-8" data-testid="resume-analysis-page">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="mb-8 animate-fade-in">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="mb-4 text-gray-400 hover:text-white hover:bg-gray-900 transition-all"
            data-testid="back-to-dashboard-btn"
          >
            <ArrowLeft className="mr-2 w-4 h-4" />
            Back to Dashboard
          </Button>

          <div className="backdrop-blur-xl bg-black/60 border border-gray-900 rounded-2xl shadow-2xl shadow-indigo-500/10 p-8 mb-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-heading font-bold text-white" data-testid="resume-title">
                      {resume.filename}
                    </h1>
                    <div className="flex items-center gap-2 text-sm text-gray-400 mt-1">
                      <Calendar className="w-4 h-4" />
                      <span>Analyzed on {new Date(resume.upload_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                    </div>
                  </div>
                </div>
                
                {/* Quick Stats Bar */}
                <div className="flex flex-wrap gap-4 mt-6">
                  <div className="flex items-center gap-2 px-4 py-2 bg-indigo-500/10 rounded-lg border border-indigo-500/20">
                    <Code className="w-5 h-5 text-indigo-400" />
                    <div>
                      <div className="text-xs text-gray-500">Skills</div>
                      <div className="text-lg font-bold text-white">{allSkills.length}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 rounded-lg border border-purple-500/20">
                    <TrendingUp className="w-5 h-5 text-purple-400" />
                    <div>
                      <div className="text-xs text-gray-500">Experience</div>
                      <div className="text-lg font-bold text-white">{analysis.years_of_experience || 0} years</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/200/10 rounded-lg border border-green-500/20">
                    <GraduationCap className="w-5 h-5 text-green-400" />
                    <div>
                      <div className="text-xs text-gray-500">Education</div>
                      <div className="text-lg font-bold text-white">{analysis.education?.length || 0} degrees</div>
                    </div>
                  </div>
                  {analysis.communication_insights && (
                    <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 rounded-lg border border-indigo-500/20">
                      <Award className="w-5 h-5 text-indigo-400" />
                      <div>
                        <div className="text-xs text-gray-500">Communication</div>
                        <div className="text-lg font-bold gradient-text">{analysis.communication_insights?.overall_assessment?.effectiveness || 'Analyzing'}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Professional Summary */}
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/20 transition-all duration-300 hover:-translate-y-1 animate-fade-in" data-testid="summary-card">
              <CardHeader className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border-b border-gray-800">
                <CardTitle className="flex items-center font-heading text-white">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center mr-3">
                    <Briefcase className="w-5 h-5 text-white" />
                  </div>
                  Professional Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <p className="text-gray-300 leading-relaxed text-base">{analysis.summary}</p>
              </CardContent>
            </Card>

            {/* Skills Showcase */}
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/20 transition-all duration-300 hover:-translate-y-1 animate-fade-in" data-testid="technical-skills-card">
              <CardHeader className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border-b border-gray-800">
                <CardTitle className="flex items-center font-heading">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center mr-3">
                    <Code className="w-5 h-5 text-white" />
                  </div>
                  Technical Skills
                </CardTitle>
                <CardDescription className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  {analysis.technical_skills?.length || 0} skills identified
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {analysis.technical_skills?.length > 0 ? (
                  <div className="flex flex-wrap gap-3">
                    {analysis.technical_skills.map((skill, idx) => (
                      <div
                        key={idx}
                        className="group px-4 py-2.5 bg-indigo-500/10 border border-indigo-500/30 rounded-lg hover:bg-gradient-to-r hover:from-indigo-500 hover:to-purple-600 hover:text-white hover:border-indigo-400 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-indigo-500/50 cursor-default"
                        data-testid={`tech-skill-${idx}`}
                      >
                        <span className="font-medium flex items-center gap-2 text-indigo-300 group-hover:text-white">
                          <Star className="w-3.5 h-3.5 group-hover:animate-spin" />
                          {skill}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 text-center py-4">No technical skills detected</p>
                )}
              </CardContent>
            </Card>

            {/* Soft Skills */}
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-purple-500/50 hover:shadow-2xl hover:shadow-purple-500/20 transition-all duration-300 hover:-translate-y-1 animate-fade-in" data-testid="soft-skills-card">
              <CardHeader className="bg-gradient-to-r from-purple-500/10 to-violet-500/10 border-b border-gray-800">
                <CardTitle className="flex items-center font-heading text-white">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-violet-600 rounded-lg flex items-center justify-center mr-3">
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  Soft Skills & Competencies
                </CardTitle>
                <CardDescription className="flex items-center gap-2 text-gray-400">
                  <CheckCircle2 className="w-4 h-4 text-purple-400" />
                  {analysis.soft_skills?.length || 0} skills identified
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {analysis.soft_skills?.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {analysis.soft_skills.map((skill, idx) => (
                      <div
                        key={idx}
                        className="px-4 py-3 bg-purple-500/10 border border-purple-500/30 rounded-lg hover:bg-purple-500/20 hover:border-purple-400 hover:scale-105 transition-all duration-300 text-center group cursor-default"
                        data-testid={`soft-skill-${idx}`}
                      >
                        <span className="text-sm font-medium text-purple-300 group-hover:text-purple-200">{skill}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 text-center py-4">No soft skills detected</p>
                )}
              </CardContent>
            </Card>

            {/* Tools & Frameworks */}
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/20 transition-all duration-300 hover:-translate-y-1 animate-fade-in" data-testid="tools-frameworks-card">
              <CardHeader className="bg-gradient-to-r from-indigo-500/10 to-cyan-500/10 border-b border-gray-800">
                <CardTitle className="flex items-center font-heading text-white">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-cyan-600 rounded-lg flex items-center justify-center mr-3">
                    <Target className="w-5 h-5 text-white" />
                  </div>
                  Tools & Frameworks
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Technologies and frameworks you're proficient in
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {analysis.tools_and_frameworks?.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {analysis.tools_and_frameworks.map((tool, idx) => (
                      <Badge 
                        key={idx} 
                        className="px-4 py-2 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500 hover:text-white hover:scale-105 transition-all duration-300 text-sm font-medium"
                        data-testid={`tool-${idx}`}
                      >
                        {tool}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 text-center py-4">No tools or frameworks detected</p>
                )}
              </CardContent>
            </Card>

            {/* Education */}
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-cyan-500/50 hover:shadow-2xl hover:shadow-cyan-500/20 transition-all duration-300 hover:-translate-y-1 animate-fade-in" data-testid="education-card">
              <CardHeader className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border-b border-gray-800">
                <CardTitle className="flex items-center font-heading text-white">
                  <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center mr-3">
                    <GraduationCap className="w-5 h-5 text-white" />
                  </div>
                  Education Background
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Your academic qualifications
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {analysis.education?.length > 0 ? (
                  <div className="space-y-4">
                    {analysis.education.map((edu, idx) => (
                      <div 
                        key={idx} 
                        className="relative pl-6 pb-4 border-l-2 border-cyan-500/50 hover:border-cyan-400 transition-colors group"
                        data-testid={`education-${idx}`}
                      >
                        <div className="absolute -left-2 top-0 w-4 h-4 bg-cyan-500 rounded-full group-hover:scale-125 transition-transform"></div>
                        <p className="font-semibold text-lg text-white">{edu.degree}</p>
                        <p className="text-sm text-gray-400 mt-1">{edu.institution}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 text-center py-4">No education information found</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Resume Insights Card - Replaces ATS Score */}
            {analysis.communication_insights && (
              <div className="animate-fade-in">
                <ResumeInsightsCard communicationInsights={analysis.communication_insights} />
              </div>
            )}

            {/* Certifications */}
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-amber-500/50 hover:shadow-2xl hover:shadow-amber-500/20 transition-all duration-300 animate-fade-in" data-testid="certifications-card">
              <CardHeader className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-b border-gray-800">
                <CardTitle className="flex items-center font-heading text-lg text-white">
                  <div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg flex items-center justify-center mr-2">
                    <Award className="w-4 h-4 text-white" />
                  </div>
                  Certifications
                </CardTitle>
                <CardDescription className="text-gray-400 text-sm mt-1">
                  Professional certifications earned
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                {analysis.certifications?.length > 0 ? (
                  <div className="space-y-3">
                    {analysis.certifications.map((cert, idx) => (
                      <div 
                        key={idx} 
                        className="flex items-start space-x-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg hover:bg-amber-500/20 hover:border-amber-400 transition-all duration-300 group"
                        data-testid={`certification-${idx}`}
                      >
                        <div className="w-2 h-2 bg-amber-500 rounded-full mt-2 flex-shrink-0 group-hover:scale-125 transition-transform"></div>
                        <p className="text-sm font-medium text-white group-hover:text-amber-200">{cert}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-600 text-center py-6">No certifications found</p>
                )}
              </CardContent>
            </Card>

            {/* Domain Expertise */}
            <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-green-500/50 hover:shadow-2xl hover:shadow-green-500/20 transition-all duration-300 animate-fade-in" data-testid="domain-expertise-card">
              <CardHeader className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-b border-gray-800">
                <CardTitle className="flex items-center font-heading text-lg text-white">
                  <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-2">
                    <TrendingUp className="w-4 h-4 text-white" />
                  </div>
                  Domain Expertise
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                {analysis.domain_expertise?.length > 0 ? (
                  <div className="space-y-3">
                    {analysis.domain_expertise.map((domain, idx) => (
                      <div 
                        key={idx} 
                        className="flex items-center space-x-3 p-3 bg-green-500/10 border border-green-500/20 rounded-lg hover:bg-green-500/20 hover:border-green-500/40 transition-colors group"
                        data-testid={`domain-${idx}`}
                      >
                        <div className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0 group-hover:scale-125 transition-transform"></div>
                        <p className="text-sm font-medium text-white group-hover:text-green-200">{domain}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 text-center py-6">No domain expertise identified</p>
                )}
              </CardContent>
            </Card>

            {/* CTA Button */}
            <Button
              className="w-full h-14 text-base font-semibold shadow-2xl shadow-indigo-500/50 hover:shadow-indigo-500/70 transition-all duration-300 hover:scale-105 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
              onClick={() => navigate(`/jobs?resume=${id}`)}
              data-testid="find-matching-jobs-btn"
            >
              <Target className="mr-2 w-5 h-5" />
              Find Matching Jobs
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};