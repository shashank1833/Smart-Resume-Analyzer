import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { ArrowRight, FileSearch, Target, TrendingUp, Award, Sparkles, CheckCircle } from 'lucide-react';

export const LandingPage = () => {
  return (
    <div className="min-h-screen">
      <section className="relative py-20 lg:py-32 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 via-white to-violet-50 -z-10"></div>
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 animate-fade-in">
              <div className="inline-flex items-center space-x-2 bg-primary/10 px-4 py-2 rounded-full">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-primary">AI-Powered Resume Analysis</span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold tracking-tight text-foreground">
                Land Your Dream Job with <span className="gradient-text">AI Resume Screening</span>
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed">
                Get instant AI-powered resume analysis, discover perfect job matches, identify skill gaps, and receive personalized recommendations to boost your career.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link to="/auth" data-testid="hero-get-started-btn">
                  <Button size="lg" className="shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300">
                    Get Started Free
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </Link>
                <Button size="lg" variant="outline" data-testid="hero-learn-more-btn">
                  Learn More
                </Button>
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-accent/20 blur-3xl rounded-full"></div>
              <img 
                src="https://images.pexels.com/photos/3184649/pexels-photo-3184649.jpeg" 
                alt="Professional resume analysis" 
                className="relative rounded-2xl shadow-2xl w-full h-auto object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
              Powerful Features to Accelerate Your Career
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Everything you need to optimize your resume and land your next opportunity
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: <FileSearch className="w-6 h-6" />,
                title: "Resume Analysis",
                description: "AI extracts technical skills, soft skills, certifications, experience, and domain expertise automatically."
              },
              {
                icon: <Target className="w-6 h-6" />,
                title: "Job Role Suggestions",
                description: "Browse real job listings from JSearch API with match scores and skill comparisons."
              },
              {
                icon: <TrendingUp className="w-6 h-6" />,
                title: "Job Matching",
                description: "Compare your resume against job descriptions with precise match percentages."
              },
              {
                icon: <Award className="w-6 h-6" />,
                title: "Skill Gap Analysis",
                description: "Identify missing skills with priority levels and mandatory requirements."
              },
              {
                icon: <Sparkles className="w-6 h-6" />,
                title: "Personalized Recommendations",
                description: "Get tailored course, certification, and portfolio project suggestions."
              },
              {
                icon: <CheckCircle className="w-6 h-6" />,
                title: "ATS Optimization",
                description: "Actionable tips to improve your resume's ATS score and pass automated screening."
              }
            ].map((feature, index) => (
              <div 
                key={index} 
                className="p-6 rounded-xl border border-border/50 bg-card hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
                data-testid={`feature-card-${index}`}
              >
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-heading font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-primary to-accent">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h2 className="text-3xl md:text-4xl font-heading font-bold mb-6">
            Ready to Transform Your Job Search?
          </h2>
          <p className="text-lg mb-8 opacity-90">
            Join thousands of professionals who have successfully landed their dream jobs with AI-powered insights.
          </p>
          <Link to="/auth" data-testid="cta-get-started-btn">
            <Button size="lg" variant="secondary" className="shadow-xl">
              Start Your Free Analysis
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
};