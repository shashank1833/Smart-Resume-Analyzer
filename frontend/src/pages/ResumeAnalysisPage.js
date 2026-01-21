import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ATSScoreCard } from '../components/ATSScoreCard';
import { ArrowLeft, Briefcase, Award, Code, Users, GraduationCap, Target, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const ResumeAnalysisPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResume();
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
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!resume || !resume.analysis_data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Resume not analyzed yet</p>
      </div>
    );
  }

  const analysis = resume.analysis_data;

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8" data-testid="resume-analysis-page">
      <div className="max-w-7xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate('/dashboard')}
          className="mb-6"
          data-testid="back-to-dashboard-btn"
        >
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Dashboard
        </Button>

        <div className="mb-8">
          <h1 className="text-4xl font-heading font-bold text-foreground mb-2" data-testid="resume-title">
            {resume.filename}
          </h1>
          <p className="text-muted-foreground">Uploaded on {new Date(resume.upload_date).toLocaleDateString()}</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card data-testid="summary-card">
              <CardHeader>
                <CardTitle className="flex items-center font-heading">
                  <Briefcase className="mr-2 w-5 h-5" />
                  Professional Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-foreground leading-relaxed">{analysis.summary}</p>
              </CardContent>
            </Card>

            <Card data-testid="technical-skills-card">
              <CardHeader>
                <CardTitle className="flex items-center font-heading">
                  <Code className="mr-2 w-5 h-5" />
                  Technical Skills
                </CardTitle>
                <CardDescription>{analysis.technical_skills?.length || 0} skills identified</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {analysis.technical_skills?.map((skill, idx) => (
                    <Badge key={idx} variant="secondary" className="skill-tag" data-testid={`tech-skill-${idx}`}>
                      {skill}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card data-testid="soft-skills-card">
              <CardHeader>
                <CardTitle className="flex items-center font-heading">
                  <Users className="mr-2 w-5 h-5" />
                  Soft Skills
                </CardTitle>
                <CardDescription>{analysis.soft_skills?.length || 0} skills identified</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {analysis.soft_skills?.map((skill, idx) => (
                    <Badge key={idx} variant="outline" data-testid={`soft-skill-${idx}`}>
                      {skill}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card data-testid="tools-frameworks-card">
              <CardHeader>
                <CardTitle className="flex items-center font-heading">
                  <Target className="mr-2 w-5 h-5" />
                  Tools & Frameworks
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {analysis.tools_and_frameworks?.map((tool, idx) => (
                    <Badge key={idx} className="bg-accent text-accent-foreground" data-testid={`tool-${idx}`}>
                      {tool}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card data-testid="education-card">
              <CardHeader>
                <CardTitle className="flex items-center font-heading">
                  <GraduationCap className="mr-2 w-5 h-5" />
                  Education
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analysis.education?.map((edu, idx) => (
                    <div key={idx} className="border-l-2 border-primary pl-4" data-testid={`education-${idx}`}>
                      <p className="font-medium">{edu.degree}</p>
                      <p className="text-sm text-muted-foreground">{edu.institution}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card data-testid="experience-card">
              <CardHeader>
                <CardTitle className="font-heading">Experience</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-6">
                  <div className="text-5xl font-bold text-primary mb-2">
                    {analysis.years_of_experience || 0}
                  </div>
                  <p className="text-muted-foreground">Years of Experience</p>
                </div>
              </CardContent>
            </Card>

            {/* ATS Score Card */}
            {analysis.ats_analysis && (
              <ATSScoreCard atsAnalysis={analysis.ats_analysis} />
            )}

            <Card data-testid="certifications-card">
              <CardHeader>
                <CardTitle className="flex items-center font-heading">
                  <Award className="mr-2 w-5 h-5" />
                  Certifications
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {analysis.certifications?.length > 0 ? (
                    analysis.certifications.map((cert, idx) => (
                      <div key={idx} className="flex items-center space-x-2" data-testid={`certification-${idx}`}>
                        <div className="w-2 h-2 bg-primary rounded-full"></div>
                        <p className="text-sm">{cert}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No certifications found</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card data-testid="domain-expertise-card">
              <CardHeader>
                <CardTitle className="flex items-center font-heading">
                  <TrendingUp className="mr-2 w-5 h-5" />
                  Domain Expertise
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {analysis.domain_expertise?.map((domain, idx) => (
                    <div key={idx} className="flex items-center space-x-2" data-testid={`domain-${idx}`}>
                      <div className="w-2 h-2 bg-accent rounded-full"></div>
                      <p className="text-sm">{domain}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Button
              className="w-full"
              onClick={() => navigate(`/jobs?resume=${id}`)}
              data-testid="find-matching-jobs-btn"
            >
              Find Matching Jobs
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};