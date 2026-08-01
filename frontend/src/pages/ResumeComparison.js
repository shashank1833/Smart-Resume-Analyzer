import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { ArrowLeft, GitCompare, CheckCircle, XCircle, TrendingUp, Award, FileText, Briefcase, MapPin, DollarSign, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const ResumeComparison = () => {
  const [searchParams] = useSearchParams();
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [matchingJobs, setMatchingJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const resumeIds = searchParams.get('resumes')?.split(',') || [];
    if (resumeIds.length < 2) {
      toast.error('Please select at least 2 resumes to compare');
      navigate('/dashboard');
      return;
    }
    fetchResumes(resumeIds);
  }, [searchParams]);

  const fetchResumes = async (resumeIds) => {
    try {
      const promises = resumeIds.map(id => axios.get(`${API}/resumes/${id}`));
      const responses = await Promise.all(promises);
      const fetchedResumes = responses.map(r => r.data);
      setResumes(fetchedResumes);

      await fetchMatchingJobs(fetchedResumes);
    } catch (error) {
      toast.error('Failed to fetch resumes');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchMatchingJobs = async (resumeList) => {
    setLoadingJobs(true);
    try {
      const allSkills = new Set();
      resumeList.forEach(resume => {
        if (resume.analysis_data) {
          resume.analysis_data.technical_skills?.forEach(skill => allSkills.add(skill));
          resume.analysis_data.soft_skills?.forEach(skill => allSkills.add(skill));
        }
      });

      const skillQuery = Array.from(allSkills).slice(0, 5).join(' ');
      const response = await axios.get(`${API}/jobs/search`, {
        params: { query: skillQuery, num_pages: 1 }
      });

      const jobsWithScores = response.data.map(job => {
        const jobSkills = job.job_description?.toLowerCase() || '';
        let matchCount = 0;
        allSkills.forEach(skill => {
          if (jobSkills.includes(skill.toLowerCase())) {
            matchCount++;
          }
        });
        const matchScore = Math.min((matchCount / allSkills.size) * 100, 100);
        return { ...job, matchScore: Math.round(matchScore) };
      });

      jobsWithScores.sort((a, b) => b.matchScore - a.matchScore);
      setMatchingJobs(jobsWithScores.slice(0, 6));
    } catch (error) {
      console.error('Failed to fetch jobs:', error);
    } finally {
      setLoadingJobs(false);
    }
  };

  const getAllSkills = () => {
    const allSkills = new Set();
    resumes.forEach(resume => {
      if (resume.analysis_data) {
        resume.analysis_data.technical_skills?.forEach(skill => allSkills.add(skill));
        resume.analysis_data.soft_skills?.forEach(skill => allSkills.add(skill));
      }
    });
    return Array.from(allSkills);
  };

  const hasSkill = (resume, skill) => {
    if (!resume.analysis_data) return false;
    const allSkills = [
      ...(resume.analysis_data.technical_skills || []),
      ...(resume.analysis_data.soft_skills || [])
    ];
    return allSkills.some(s => s.toLowerCase() === skill.toLowerCase());
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="text-center">
          <GitCompare className="w-16 h-16 text-bark-800 mx-auto mb-4 animate-pulse" />
          <p className="text-bark-400">Loading comparison...</p>
        </div>
      </div>
    );
  }

  const allSkills = getAllSkills();

  return (
    <div className="min-h-screen bg-cream-100 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-sm text-bark-400 hover:text-bark-800 transition-colors mb-4 inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          <div className="flex items-center gap-4">
            <GitCompare className="w-10 h-10 text-bark-800" />
            <div>
              <h1 className="text-4xl font-heading font-bold text-bark-800">Resume Comparison</h1>
              <p className="text-bark-400">Comparing {resumes.length} resumes side by side</p>
            </div>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {resumes.map((resume, index) => (
            <Card key={resume.id} className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
              <CardHeader>
                <CardTitle className="text-lg text-bark-800 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-bark-400" />
                  Resume {index + 1}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-bark-400 mb-2 truncate">{resume.filename}</p>
                {resume.analysis_data && (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-bark-400">Communication:</span>
                      <span className="font-semibold text-bark-800">
                        {resume.analysis_data.communication_insights?.overall_assessment?.effectiveness || 'Not Analyzed'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-bark-400">Experience:</span>
                      <span className="text-bark-800">{resume.analysis_data.years_of_experience} yrs</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-bark-400">Skills:</span>
                      <span className="text-bark-800">
                        {(resume.analysis_data.technical_skills?.length || 0) +
                         (resume.analysis_data.soft_skills?.length || 0)}
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Skills Comparison Matrix */}
        <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft mb-8">
          <CardHeader>
            <CardTitle className="text-bark-800 flex items-center gap-2">
              <Award className="w-6 h-6 text-bark-400" />
              Skills Comparison Matrix
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-cream-200">
                    <th className="text-left py-3 px-4 text-bark-400 font-semibold">Skill</th>
                    {resumes.map((resume, index) => (
                      <th key={resume.id} className="text-center py-3 px-4 text-bark-800 font-semibold">
                        Resume {index + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allSkills.map((skill, skillIndex) => (
                    <tr key={skillIndex} className="border-b border-cream-100 hover:bg-cream-50">
                      <td className="py-3 px-4 text-bark-800">{skill}</td>
                      {resumes.map((resume) => (
                        <td key={resume.id} className="text-center py-3 px-4">
                          {hasSkill(resume, skill) ? (
                            <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                          ) : (
                            <XCircle className="w-5 h-5 text-cream-300 mx-auto" />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Matching Jobs Section */}
        <Card className="bg-white rounded-3xl border border-cream-200/60 shadow-soft mb-8">
          <CardHeader>
            <CardTitle className="text-bark-800 flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-bark-400" />
              Matching Jobs Based on Your Skills
            </CardTitle>
            <p className="text-sm text-bark-400 mt-2">
              Jobs that match the combined skills from your selected resumes
            </p>
          </CardHeader>
          <CardContent>
            {loadingJobs ? (
              <div className="text-center py-12">
                <Briefcase className="w-12 h-12 text-bark-400 mx-auto mb-4 animate-pulse" />
                <p className="text-bark-400">Finding matching jobs...</p>
              </div>
            ) : matchingJobs.length === 0 ? (
              <div className="text-center py-12">
                <Briefcase className="w-12 h-12 text-cream-300 mx-auto mb-4" />
                <p className="text-bark-400">No matching jobs found</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {matchingJobs.map((job, index) => (
                  <Card
                    key={index}
                    className="bg-cream-50 rounded-3xl border border-cream-200/60 hover:shadow-soft-md transition-all group cursor-pointer"
                  >
                    <CardHeader>
                      <CardTitle className="text-lg text-bark-800 line-clamp-2">
                        {job.job_title}
                      </CardTitle>
                      <p className="text-sm text-bark-400">{job.employer_name}</p>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {/* Match Score */}
                      <div className="flex items-center justify-between p-3 bg-cream-100 rounded-xl">
                        <span className="text-sm text-bark-400">Match Score</span>
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 bg-cream-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-bark-800"
                              style={{ width: `${job.matchScore}%` }}
                            ></div>
                          </div>
                          <span className="text-sm font-bold text-bark-800">{job.matchScore}%</span>
                        </div>
                      </div>

                      {/* Location */}
                      {job.job_city && (
                        <div className="flex items-center gap-2 text-sm text-bark-400">
                          <MapPin className="w-4 h-4 text-bark-400" />
                          <span>{job.job_city}, {job.job_state || job.job_country}</span>
                        </div>
                      )}

                      {/* Salary */}
                      {(job.job_min_salary || job.job_max_salary) && (
                        <div className="flex items-center gap-2 text-sm text-bark-400">
                          <DollarSign className="w-4 h-4 text-bark-400" />
                          <span>
                            {job.job_min_salary && `$${(job.job_min_salary / 1000).toFixed(0)}k`}
                            {job.job_min_salary && job.job_max_salary && ' - '}
                            {job.job_max_salary && `$${(job.job_max_salary / 1000).toFixed(0)}k`}
                          </span>
                        </div>
                      )}

                      {/* Employment Type */}
                      {job.job_employment_type && (
                        <div className="flex items-center gap-2">
                          <span className="bg-cream-100 text-bark-600 rounded-full px-3 py-1 text-xs font-medium">
                            {job.job_employment_type}
                          </span>
                        </div>
                      )}

                      {/* Buttons */}
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          className="flex-1 bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]"
                          onClick={() => window.open(job.job_apply_link, '_blank')}
                        >
                          <ExternalLink className="w-4 h-4 mr-1" />
                          Apply
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-cream-300 hover:bg-cream-50 text-bark-600 rounded-xl"
                          onClick={() => navigate(`/jobs?job=${job.job_id}`)}
                        >
                          Details
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Detailed Comparison */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resumes.map((resume, index) => (
            <Card key={resume.id} className="bg-white rounded-3xl border border-cream-200/60 shadow-soft">
              <CardHeader>
                <CardTitle className="text-bark-800">Resume {index + 1} Details</CardTitle>
                <p className="text-sm text-bark-400 truncate">{resume.filename}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {resume.analysis_data ? (
                  <>
                    <div>
                      <h4 className="font-semibold text-bark-800 mb-2">Technical Skills</h4>
                      <div className="flex flex-wrap gap-2">
                        {resume.analysis_data.technical_skills?.slice(0, 8).map((skill, i) => (
                          <span key={i} className="bg-cream-100 text-bark-600 rounded-full px-3 py-1 text-xs font-medium">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-bark-800 mb-2">Soft Skills</h4>
                      <div className="flex flex-wrap gap-2">
                        {resume.analysis_data.soft_skills?.slice(0, 6).map((skill, i) => (
                          <span key={i} className="bg-cream-100 text-bark-600 rounded-full px-3 py-1 text-xs font-medium">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-bark-800 mb-2">Certifications</h4>
                      {resume.analysis_data.certifications?.length > 0 ? (
                        <ul className="space-y-1 text-sm text-bark-400">
                          {resume.analysis_data.certifications.slice(0, 3).map((cert, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                              <span>{cert}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-bark-400">No certifications listed</p>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-bark-400 text-center py-8">Resume not analyzed yet</p>
                )}
                <Button
                  onClick={() => navigate(`/resume/${resume.id}`)}
                  className="w-full bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]"
                >
                  View Full Analysis
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};
