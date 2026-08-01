import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ResumeInsightsCard } from '../components/ResumeInsightsCard';
import { ArrowLeft, Briefcase, Award, Code, Users, GraduationCap, Target, TrendingUp, Star, Sparkles, Calendar, CheckCircle2, Download, AlertTriangle, Shield } from 'lucide-react';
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
      <div className="min-h-screen flex items-center justify-center bg-cream-100">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-bark-400 mx-auto"></div>
          <p className="text-bark-400 animate-pulse">Analyzing your resume...</p>
        </div>
      </div>
    );
  }

  if (!resume || !resume.analysis_data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-100">
        <Card className="max-w-md bg-white rounded-3xl border border-cream-200/60 shadow-soft">
          <CardContent className="pt-6 text-center">
            <p className="text-bark-400">Resume not analyzed yet</p>
            <Button onClick={() => navigate('/dashboard')} className="mt-4 bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]">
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
    <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8" data-testid="resume-analysis-page">
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
        <div className="mb-8 animate-fade-in">
          <button
            onClick={() => navigate('/dashboard')}
            className="mb-4 text-sm text-bark-400 hover:text-bark-800 transition-colors flex items-center gap-2"
            data-testid="back-to-dashboard-btn"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>

          <div className="bg-white rounded-3xl border border-cream-200/60 shadow-soft p-8 mb-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 bg-bark-800 rounded-xl flex items-center justify-center">
                    <Sparkles className="w-6 h-6 text-cream-100" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-heading font-bold text-bark-800" data-testid="resume-title">
                      {resume.filename}
                    </h1>
                    <div className="flex items-center gap-2 text-sm text-bark-400 mt-1">
                      <Calendar className="w-4 h-4" />
                      <span>Analyzed on {new Date(resume.upload_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                    </div>
                  </div>
                </div>
                
                {/* Quick Stats Bar */}
                <div className="flex flex-wrap gap-4 mt-6">
                  <div className="flex items-center gap-2 px-4 py-2 bg-cream-100 rounded-xl border border-cream-200">
                    <Code className="w-5 h-5 text-bark-600" />
                    <div>
                      <div className="text-xs text-bark-400">Skills</div>
                      <div className="text-lg font-bold text-bark-800">{allSkills.length}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 bg-cream-100 rounded-xl border border-cream-200">
                    <TrendingUp className="w-5 h-5 text-bark-600" />
                    <div>
                      <div className="text-xs text-bark-400">Experience</div>
                      <div className="text-lg font-bold text-bark-800">{analysis.years_of_experience || 0} years</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 bg-cream-100 rounded-xl border border-cream-200">
                    <GraduationCap className="w-5 h-5 text-bark-600" />
                    <div>
                      <div className="text-xs text-bark-400">Education</div>
                      <div className="text-lg font-bold text-bark-800">{analysis.education?.length || 0} degrees</div>
                    </div>
                  </div>
                  {analysis.communication_insights && (
                    <div className="flex items-center gap-2 px-4 py-2 bg-cream-100 rounded-xl border border-cream-200">
                      <Award className="w-5 h-5 text-bark-600" />
                      <div>
                        <div className="text-xs text-bark-400">Communication</div>
                        <div className="text-lg font-bold text-bark-800">{analysis.communication_insights?.overall_assessment?.effectiveness || 'Analyzing'}</div>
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
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft transition-all duration-300 animate-fade-in" data-testid="summary-card">
              <CardHeader className="border-b border-cream-200">
                <CardTitle className="flex items-center font-heading text-bark-800">
                  <div className="w-10 h-10 bg-bark-800 rounded-lg flex items-center justify-center mr-3">
                    <Briefcase className="w-5 h-5 text-cream-100" />
                  </div>
                  Professional Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <p className="text-bark-600 leading-relaxed text-base">{analysis.summary}</p>
              </CardContent>
            </Card>

            {/* Skills Showcase */}
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft transition-all duration-300 animate-fade-in" data-testid="technical-skills-card">
              <CardHeader className="border-b border-cream-200">
                <CardTitle className="flex items-center font-heading text-bark-800">
                  <div className="w-10 h-10 bg-bark-800 rounded-lg flex items-center justify-center mr-3">
                    <Code className="w-5 h-5 text-cream-100" />
                  </div>
                  Technical Skills
                </CardTitle>
                <CardDescription className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-bark-600" />
                  {analysis.technical_skills?.length || 0} skills identified
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {analysis.technical_skills?.length > 0 ? (
                  <div className="flex flex-wrap gap-3">
                    {analysis.technical_skills.map((skill, idx) => (
                      <div
                        key={idx}
                        className="group px-4 py-2.5 bg-cream-100 border border-cream-200 rounded-xl hover:bg-bark-800 hover:text-cream-100 hover:border-bark-800 transition-all duration-300 cursor-default"
                        data-testid={`tech-skill-${idx}`}
                      >
                        <span className="font-medium flex items-center gap-2 text-bark-600 group-hover:text-cream-100">
                          <Star className="w-3.5 h-3.5" />
                          {skill}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-bark-400 text-center py-4">No technical skills detected</p>
                )}
              </CardContent>
            </Card>

            {/* Soft Skills */}
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft transition-all duration-300 animate-fade-in" data-testid="soft-skills-card">
              <CardHeader className="border-b border-cream-200">
                <CardTitle className="flex items-center font-heading text-bark-800">
                  <div className="w-10 h-10 bg-bark-800 rounded-lg flex items-center justify-center mr-3">
                    <Users className="w-5 h-5 text-cream-100" />
                  </div>
                  Soft Skills & Competencies
                </CardTitle>
                <CardDescription className="flex items-center gap-2 text-bark-400">
                  <CheckCircle2 className="w-4 h-4 text-bark-600" />
                  {analysis.soft_skills?.length || 0} skills identified
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {analysis.soft_skills?.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {analysis.soft_skills.map((skill, idx) => (
                      <div
                        key={idx}
                        className="px-4 py-3 bg-cream-100 border border-cream-200 rounded-xl hover:bg-cream-200 transition-all duration-300 text-center cursor-default"
                        data-testid={`soft-skill-${idx}`}
                      >
                        <span className="text-sm font-medium text-bark-600">{skill}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-bark-400 text-center py-4">No soft skills detected</p>
                )}
              </CardContent>
            </Card>

            {/* Tools & Frameworks */}
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft transition-all duration-300 animate-fade-in" data-testid="tools-frameworks-card">
              <CardHeader className="border-b border-cream-200">
                <CardTitle className="flex items-center font-heading text-bark-800">
                  <div className="w-10 h-10 bg-bark-800 rounded-lg flex items-center justify-center mr-3">
                    <Target className="w-5 h-5 text-cream-100" />
                  </div>
                  Tools & Frameworks
                </CardTitle>
                <CardDescription className="text-bark-400">
                  Technologies and frameworks you're proficient in
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {analysis.tools_and_frameworks?.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {analysis.tools_and_frameworks.map((tool, idx) => (
                      <Badge 
                        key={idx} 
                        className="bg-cream-100 text-bark-600 rounded-full px-3 py-1 text-xs font-medium border border-cream-200 hover:bg-bark-800 hover:text-cream-100 transition-all duration-300"
                        data-testid={`tool-${idx}`}
                      >
                        {tool}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-bark-400 text-center py-4">No tools or frameworks detected</p>
                )}
              </CardContent>
            </Card>

            {/* Education */}
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft transition-all duration-300 animate-fade-in" data-testid="education-card">
              <CardHeader className="border-b border-cream-200">
                <CardTitle className="flex items-center font-heading text-bark-800">
                  <div className="w-10 h-10 bg-bark-800 rounded-lg flex items-center justify-center mr-3">
                    <GraduationCap className="w-5 h-5 text-cream-100" />
                  </div>
                  Education Background
                </CardTitle>
                <CardDescription className="text-bark-400">
                  Your academic qualifications
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {analysis.education?.length > 0 ? (
                  <div className="space-y-4">
                    {analysis.education.map((edu, idx) => (
                      <div 
                        key={idx} 
                        className="relative pl-6 pb-4 border-l-2 border-cream-300 transition-colors group"
                        data-testid={`education-${idx}`}
                      >
                        <div className="absolute -left-2 top-0 w-4 h-4 bg-bark-800 rounded-full"></div>
                        <p className="font-semibold text-lg text-bark-800">{edu.degree}</p>
                        <p className="text-sm text-bark-400 mt-1">{edu.institution}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-bark-400 text-center py-4">No education information found</p>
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
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft transition-all duration-300 animate-fade-in" data-testid="certifications-card">
              <CardHeader className="border-b border-cream-200">
                <CardTitle className="flex items-center font-heading text-lg text-bark-800">
                  <div className="w-8 h-8 bg-bark-800 rounded-lg flex items-center justify-center mr-2">
                    <Award className="w-4 h-4 text-cream-100" />
                  </div>
                  Certifications
                </CardTitle>
                <CardDescription className="text-bark-400 text-sm mt-1">
                  Professional certifications earned
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                {analysis.certifications?.length > 0 ? (
                  <div className="space-y-3">
                    {analysis.certifications.map((cert, idx) => (
                      <div 
                        key={idx} 
                        className="flex items-start space-x-3 p-3 bg-cream-100 border border-cream-200 rounded-xl transition-all duration-300"
                        data-testid={`certification-${idx}`}
                      >
                        <div className="w-2 h-2 bg-bark-800 rounded-full mt-2 flex-shrink-0"></div>
                        <p className="text-sm font-medium text-bark-800">{cert}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-bark-400 text-center py-6">No certifications found</p>
                )}
              </CardContent>
            </Card>

            {/* Domain Expertise */}
            <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft transition-all duration-300 animate-fade-in" data-testid="domain-expertise-card">
              <CardHeader className="border-b border-cream-200">
                <CardTitle className="flex items-center font-heading text-lg text-bark-800">
                  <div className="w-8 h-8 bg-bark-800 rounded-lg flex items-center justify-center mr-2">
                    <TrendingUp className="w-4 h-4 text-cream-100" />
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
                        className="flex items-center space-x-3 p-3 bg-cream-100 border border-cream-200 rounded-xl transition-colors"
                        data-testid={`domain-${idx}`}
                      >
                        <div className="w-2 h-2 bg-bark-800 rounded-full flex-shrink-0"></div>
                        <p className="text-sm font-medium text-bark-800">{domain}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-bark-400 text-center py-6">No domain expertise identified</p>
                )}
              </CardContent>
            </Card>

            {/* CTA Buttons */}
            <div className="space-y-3">
              <Button
                className="w-full h-14 text-base font-semibold bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]"
                onClick={() => navigate(`/jobs?resume=${id}`)}
                data-testid="find-matching-jobs-btn"
              >
                <Target className="mr-2 w-5 h-5" />
                Find Matching Jobs
              </Button>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  className="h-12 border-cream-300 hover:bg-cream-50 text-bark-600 rounded-xl"
                  onClick={() => navigate(`/ats-score/${id}`)}
                >
                  <Shield className="mr-2 w-4 h-4" />
                  ATS Score
                </Button>
                <Button
                  variant="outline"
                  className="h-12 border-cream-300 hover:bg-cream-50 text-bark-600 rounded-xl"
                  onClick={() => navigate(`/suggestions/${id}`)}
                >
                  <Sparkles className="mr-2 w-4 h-4" />
                  AI Suggestions
                </Button>
                <Button
                  variant="outline"
                  className="h-12 border-cream-300 hover:bg-cream-50 text-bark-600 rounded-xl"
                  onClick={() => navigate(`/skill-gap/${id}`)}
                >
                  <AlertTriangle className="mr-2 w-4 h-4" />
                  Skill Gap Analysis
                </Button>
                <Button
                  variant="outline"
                  className="h-12 border-cream-300 hover:bg-cream-50 text-bark-600 rounded-xl"
                  onClick={async () => {
                    try {
                      const response = await axios.post(`${API}/resumes/${id}/export/report`);
                      const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `resume-report-${id}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      toast.success('Report exported successfully');
                    } catch (error) {
                      toast.error('Failed to export report');
                    }
                  }}
                >
                  <Download className="mr-2 w-4 h-4" />
                  Export Report
                </Button>
              </div>
              <Button
                className="w-full h-12 text-base font-semibold bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]"
                onClick={async () => {
                  try {
                    toast.loading('Generating PDF...');
                    const response = await axios.post(`${API}/resumes/${id}/export/pdf`, {}, { responseType: 'blob' });
                    const blob = new Blob([response.data], { type: 'application/pdf' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `resume-${id}.pdf`;
                    a.click();
                    URL.revokeObjectURL(url);
                    toast.success('PDF downloaded successfully');
                  } catch (error) {
                    toast.error('Failed to generate PDF');
                  }
                }}
              >
                <Download className="mr-2 w-5 h-5" />
                Download PDF Resume
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};