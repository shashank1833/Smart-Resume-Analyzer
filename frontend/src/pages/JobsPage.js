import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Search, MapPin, Building, Loader2, Target } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const JobsPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('software engineer');
  const [loading, setLoading] = useState(false);
  const [matching, setMatching] = useState(null);
  const resumeId = searchParams.get('resume');

  useEffect(() => {
    if (searchQuery) {
      searchJobs();
    }
  }, []);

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

      const response = await axios.post(`${API}/jobs/match`, null, {
        params: { resume_id: resumeId, job_data: JSON.stringify(jobData) }
      });

      navigate(`/match/${response.data.id}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to match job');
    } finally {
      setMatching(null);
    }
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8" data-testid="jobs-page">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-heading font-bold text-foreground mb-2">Job Listings</h1>
          <p className="text-muted-foreground">Discover opportunities that match your skills</p>
        </div>

        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex gap-4" data-testid="search-bar">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search jobs (e.g., software engineer, data scientist)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && searchJobs()}
                  className="pl-10"
                  data-testid="search-input"
                />
              </div>
              <Button onClick={searchJobs} disabled={loading} data-testid="search-btn">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-12 h-12 animate-spin text-primary" />
          </div>
        ) : jobs.length === 0 ? (
          <Card>
            <CardContent className="py-20 text-center">
              <Target className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No jobs found. Try a different search query.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6" data-testid="jobs-list">
            {jobs.map((job, idx) => (
              <Card key={job.job_id || idx} className="hover:shadow-lg transition-shadow" data-testid={`job-card-${idx}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl font-heading mb-2">{job.job_title}</CardTitle>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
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
                    </div>
                    {resumeId && (
                      <Button
                        onClick={() => handleMatch(job)}
                        disabled={matching === job.job_id}
                        data-testid={`match-btn-${idx}`}
                      >
                        {matching === job.job_id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {matching === job.job_id ? 'Matching...' : 'Match Resume'}
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-foreground mb-4 line-clamp-3">
                    {job.job_description}
                  </p>
                  {job.job_required_skills && job.job_required_skills.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {job.job_required_skills.slice(0, 8).map((skill, skillIdx) => (
                        <Badge key={skillIdx} variant="secondary" data-testid={`job-skill-${idx}-${skillIdx}`}>
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};