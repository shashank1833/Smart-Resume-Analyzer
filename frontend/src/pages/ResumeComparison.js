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
      
      // Fetch matching jobs based on combined skills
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
      // Get all unique skills from all resumes
      const allSkills = new Set();
      resumeList.forEach(resume => {
        if (resume.analysis_data) {
          resume.analysis_data.technical_skills?.forEach(skill => allSkills.add(skill));
          resume.analysis_data.soft_skills?.forEach(skill => allSkills.add(skill));
        }
      });

      // Search for jobs matching these skills
      const skillQuery = Array.from(allSkills).slice(0, 5).join(' ');
      const response = await axios.get(`${API}/jobs/search`, {
        params: { query: skillQuery, num_pages: 1 }
      });
      
      // Calculate match scores for each job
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

      // Sort by match score
      jobsWithScores.sort((a, b) => b.matchScore - a.matchScore);
      setMatchingJobs(jobsWithScores.slice(0, 6));
    } catch (error) {
      console.error('Failed to fetch jobs:', error);
      // Don't show error toast, just fail silently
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
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <GitCompare className="w-16 h-16 text-indigo-500 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-400">Loading comparison...</p>
        </div>
      </div>
    );
  }

  const allSkills = getAllSkills();

  return (
    <div className="min-h-screen bg-black py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="outline"
            onClick={() => navigate('/dashboard')}
            className="mb-4 border-gray-800 text-gray-400 hover:bg-gray-900"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <div className="flex items-center gap-4">
            <GitCompare className="w-10 h-10 text-green-500" />
            <div>
              <h1 className="text-4xl font-heading font-bold text-white">Resume Comparison</h1>
              <p className="text-gray-500">Comparing {resumes.length} resumes side by side</p>
            </div>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {resumes.map((resume, index) => (
            <Card key={resume.id} className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-indigo-500/50 transition-all">
              <CardHeader>
                <CardTitle className="text-lg text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-500" />
                  Resume {index + 1}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-400 mb-2 truncate">{resume.filename}</p>
                {resume.analysis_data && (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Communication:</span>
                      <span className="font-semibold gradient-text">
                        {resume.analysis_data.communication_insights?.overall_assessment?.effectiveness || 'Not Analyzed'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Experience:</span>
                      <span className="text-white">{resume.analysis_data.years_of_experience} yrs</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Skills:</span>
                      <span className="text-white">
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
        <Card className="backdrop-blur-xl bg-black/60 border-gray-900 mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Award className="w-6 h-6 text-purple-500" />
              Skills Comparison Matrix
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-800">
                    <th className="text-left py-3 px-4 text-gray-400 font-semibold">Skill</th>
                    {resumes.map((resume, index) => (
                      <th key={resume.id} className="text-center py-3 px-4 text-white font-semibold">
                        Resume {index + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allSkills.map((skill, skillIndex) => (
                    <tr key={skillIndex} className="border-b border-gray-900 hover:bg-gray-900/50">
                      <td className="py-3 px-4 text-gray-300">{skill}</td>
                      {resumes.map((resume) => (
                        <td key={resume.id} className="text-center py-3 px-4">
                          {hasSkill(resume, skill) ? (
                            <CheckCircle className="w-5 h-5 text-green-500 mx-auto" />
                          ) : (
                            <XCircle className="w-5 h-5 text-gray-700 mx-auto" />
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
        <Card className="backdrop-blur-xl bg-black/60 border-gray-900 mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-indigo-500" />
              Matching Jobs Based on Your Skills
            </CardTitle>
            <p className="text-sm text-gray-500 mt-2">
              Jobs that match the combined skills from your selected resumes
            </p>
          </CardHeader>
          <CardContent>
            {loadingJobs ? (
              <div className="text-center py-12">
                <Briefcase className="w-12 h-12 text-indigo-500 mx-auto mb-4 animate-pulse" />
                <p className="text-gray-400">Finding matching jobs...</p>
              </div>
            ) : matchingJobs.length === 0 ? (
              <div className="text-center py-12">
                <Briefcase className="w-12 h-12 text-gray-700 mx-auto mb-4" />
                <p className="text-gray-600">No matching jobs found</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {matchingJobs.map((job, index) => (
                  <Card 
                    key={index}
                    className="backdrop-blur-xl bg-gray-900/60 border-gray-800 hover:border-indigo-500/50 hover:shadow-lg hover:shadow-indigo-500/20 transition-all group cursor-pointer"
                  >
                    <CardHeader>
                      <CardTitle className="text-lg text-white group-hover:gradient-text transition-colors line-clamp-2">
                        {job.job_title}
                      </CardTitle>
                      <p className="text-sm text-gray-400">{job.employer_name}</p>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {/* Match Score */}
                      <div className="flex items-center justify-between p-3 bg-indigo-500/10 rounded-lg">
                        <span className="text-sm text-gray-400">Match Score</span>
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 bg-gray-800 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-indigo-500 to-purple-600"
                              style={{ width: `${job.matchScore}%` }}
                            ></div>
                          </div>
                          <span className="text-sm font-bold gradient-text">{job.matchScore}%</span>
                        </div>
                      </div>

                      {/* Location */}
                      {job.job_city && (
                        <div className="flex items-center gap-2 text-sm text-gray-400">
                          <MapPin className="w-4 h-4 text-purple-500" />
                          <span>{job.job_city}, {job.job_state || job.job_country}</span>
                        </div>
                      )}

                      {/* Salary */}
                      {(job.job_min_salary || job.job_max_salary) && (
                        <div className="flex items-center gap-2 text-sm text-gray-400">
                          <DollarSign className="w-4 h-4 text-green-500" />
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
                          <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-xs">
                            {job.job_employment_type}
                          </span>
                        </div>
                      )}

                      {/* Buttons */}
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
                          onClick={() => window.open(job.job_apply_link, '_blank')}
                        >
                          <ExternalLink className="w-4 h-4 mr-1" />
                          Apply
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-gray-700 text-gray-300 hover:bg-gray-800"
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
            <Card key={resume.id} className="backdrop-blur-xl bg-black/60 border-gray-900">
              <CardHeader>
                <CardTitle className="text-white">Resume {index + 1} Details</CardTitle>
                <p className="text-sm text-gray-500 truncate">{resume.filename}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {resume.analysis_data ? (
                  <>
                    <div>
                      <h4 className="font-semibold text-indigo-400 mb-2">Technical Skills</h4>
                      <div className="flex flex-wrap gap-2">
                        {resume.analysis_data.technical_skills?.slice(0, 8).map((skill, i) => (
                          <span key={i} className="px-2 py-1 bg-indigo-500/20 text-indigo-300 rounded text-xs">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-purple-400 mb-2">Soft Skills</h4>
                      <div className="flex flex-wrap gap-2">
                        {resume.analysis_data.soft_skills?.slice(0, 6).map((skill, i) => (
                          <span key={i} className="px-2 py-1 bg-purple-500/20 text-purple-300 rounded text-xs">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-green-400 mb-2">Certifications</h4>
                      {resume.analysis_data.certifications?.length > 0 ? (
                        <ul className="space-y-1 text-sm text-gray-400">
                          {resume.analysis_data.certifications.slice(0, 3).map((cert, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                              <span>{cert}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-gray-600">No certifications listed</p>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-gray-500 text-center py-8">Resume not analyzed yet</p>
                )}
                <Button
                  onClick={() => navigate(`/resume/${resume.id}`)}
                  className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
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
