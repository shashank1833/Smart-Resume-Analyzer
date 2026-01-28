import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Footer } from '../components/Footer';
import { useTheme } from '../context/ThemeContext';
import { ArrowRight, FileSearch, Target, TrendingUp, Award, Sparkles, CheckCircle, Zap, Rocket } from 'lucide-react';

export const LandingPage = () => {
  const [hoveredCard, setHoveredCard] = useState(null);
  const { isDark } = useTheme();

  const features = [
    {
      icon: <FileSearch className="w-8 h-8" />,
      title: "Resume Analysis",
      description: "AI analyzes what your resume communicates, fails to communicate, and how recruiters will likely perceive it.",
      color: "from-indigo-400 to-purple-500"
    },
    {
      icon: <Target className="w-8 h-8" />,
      title: "Job Alignment",
      description: "See transparent skill coverage analysis, experience signals, and role fit summaries for any position.",
      color: "from-purple-500 to-violet-600"
    },
    {
      icon: <TrendingUp className="w-8 h-8" />,
      title: "Version Tracking",
      description: "Track your resume evolution over time. See what improved, what stagnated, and detect repeated weaknesses.",
      color: "from-violet-500 to-fuchsia-500"
    },
    {
      icon: <Award className="w-8 h-8" />,
      title: "Skill Gap Analysis",
      description: "Understand exactly which skills are matched, partially matched, or missing for each role.",
      color: "from-indigo-400 to-purple-500"
    },
    {
      icon: <Sparkles className="w-8 h-8" />,
      title: "Actionable Insights",
      description: "Get specific, defensible recommendations to strengthen your resume for target roles.",
      color: "from-purple-500 to-violet-600"
    },
    {
      icon: <CheckCircle className="w-8 h-8" />,
      title: "Bulk Comparison",
      description: "Compare your resume against multiple jobs at once. Find your best-fit opportunities quickly.",
      color: "from-violet-500 to-fuchsia-500"
    }
  ];

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-black' : 'bg-gradient-to-br from-indigo-50 via-white to-purple-50'}`} style={{ perspective: '1000px' }}>
      {/* Hero Section with 3D */}
      <section className="relative py-20 lg:py-32 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Animated 3D background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className={`absolute top-1/4 left-1/4 w-96 h-96 rounded-full blur-3xl animate-float animate-rotate3d ${isDark ? 'bg-indigo-500/10' : 'bg-indigo-400/20'}`}></div>
          <div className={`absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full blur-3xl animate-float animate-spin3d ${isDark ? 'bg-purple-500/10' : 'bg-purple-400/20'}`} style={{ animationDelay: '1s' }}></div>
          <div className={`absolute top-1/2 left-1/2 w-64 h-64 rounded-full blur-3xl animate-pulse-slow ${isDark ? 'bg-fuchsia-500/5' : 'bg-fuchsia-400/10'}`}></div>
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 animate-slide-in-left">
              <div className={`inline-flex items-center space-x-2 glass-effect px-4 py-2 rounded-full hover-3d ${isDark ? '' : 'bg-white/80 shadow-lg'}`}>
                <Zap className="w-4 h-4 text-indigo-400 animate-pulse" />
                <span className={`text-sm font-medium ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>AI-Powered Resume Analysis</span>
                <Rocket className="w-4 h-4 text-purple-400 animate-bounce3d" />
              </div>
              
              <h1 className={`text-4xl sm:text-5xl lg:text-7xl font-heading font-bold tracking-tight hover-3d ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Land Your Dream Job with{' '}
                <span className="gradient-text animate-glow">AI Resume Alignment</span>
              </h1>
              
              <p className={`text-xl leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                An AI-powered resume and job alignment platform that helps you understand exactly how your resume aligns with roles, identify gaps, and evolve your profile based on role-specific expectations.
              </p>
              
              <div className="flex flex-wrap gap-4">
                <Link to="/auth" data-testid="hero-get-started-btn">
                  <Button 
                    size="lg" 
                    className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-2xl shadow-indigo-500/50 hover:shadow-indigo-500/70 transition-all duration-500 hover:scale-110 hover:-translate-y-1 text-lg px-8 py-6"
                  >
                    Get Started Free
                    <ArrowRight className="ml-2 w-5 h-5 animate-bounce3d" />
                  </Button>
                </Link>
                <Button 
                  size="lg" 
                  className={`glass-effect hover:scale-105 transition-all duration-300 text-lg px-8 py-6 ${
                    isDark 
                      ? 'text-gray-300 hover:text-white' 
                      : 'text-gray-700 hover:text-gray-900 bg-white/80 shadow-lg'
                  }`}
                  data-testid="hero-learn-more-btn"
                >
                  Learn More
                </Button>
              </div>

              {/* 3D Stats */}
              <div className="grid grid-cols-3 gap-6 pt-8">
                {[
                  { value: '10K+', label: 'Active Users' },
                  { value: '95%', label: 'Match Rate' },
                  { value: '500K+', label: 'Resumes Analyzed' }
                ].map((stat, idx) => (
                  <div key={idx} className={`text-center p-4 rounded-xl hover-3d cursor-pointer ${
                    isDark 
                      ? 'glass-card' 
                      : 'bg-white/80 shadow-lg border border-gray-200'
                  }`}>
                    <div className="text-4xl font-bold gradient-text animate-pulse-slow">{stat.value}</div>
                    <div className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative lg:pl-8 animate-slide-in-right">
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/30 to-purple-500/30 blur-3xl rounded-full animate-pulse-slow"></div>
                <img 
                  src="https://images.pexels.com/photos/3184649/pexels-photo-3184649.jpeg" 
                  alt="Professional resume analysis" 
                  className="relative rounded-2xl shadow-2xl w-full h-auto object-cover border-2 border-indigo-500/30 animate-float hover:scale-105 transition-transform duration-500"
                  style={{ transform: 'rotateY(5deg) rotateX(-2deg)', transformStyle: 'preserve-3d' }}
                />
                {/* 3D Floating elements */}
                <div className="absolute -top-4 -right-4 w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full animate-bounce3d shadow-2xl"></div>
                <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-gradient-to-br from-purple-500 to-fuchsia-600 rounded-full animate-float shadow-2xl"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section with 3D Cards */}
      <section className={`py-20 px-4 sm:px-6 lg:px-8 transition-colors duration-300 ${isDark ? 'bg-black' : 'bg-white'}`} style={{ perspective: '2000px' }}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 space-y-4 animate-fade-in">
            <h2 className={`text-4xl md:text-5xl font-heading font-bold hover-3d ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Powerful Features to{' '}
              <span className="gradient-text animate-glow">Accelerate Your Career</span>
            </h2>
            <p className={`text-xl max-w-2xl mx-auto ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Everything you need to optimize your resume and land your next opportunity
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index} 
                className={`group relative p-8 rounded-2xl backdrop-blur-xl border transition-all duration-500 overflow-hidden cursor-pointer ${
                  isDark 
                    ? 'bg-black/60 border-gray-800/50 hover:border-indigo-500/70' 
                    : 'bg-white border-gray-200 hover:border-indigo-400 shadow-lg hover:shadow-xl'
                }`}
                data-testid={`feature-card-${index}`}
                style={{
                  transform: hoveredCard === index ? 'translateZ(40px) rotateX(5deg) rotateY(5deg) scale(1.05)' : 'translateZ(0)',
                  transformStyle: 'preserve-3d',
                  transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: hoveredCard === index ? '0 25px 50px -12px rgba(99, 102, 241, 0.5)' : 'none'
                }}
                onMouseEnter={() => setHoveredCard(index)}
                onMouseLeave={() => setHoveredCard(null)}
              >
                {/* Animated gradient background */}
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-fuchsia-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                
                {/* Animated particles */}
                <div className="absolute inset-0 overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                  <div className="absolute top-0 left-0 w-2 h-2 bg-indigo-500 rounded-full animate-bounce3d"></div>
                  <div className="absolute top-1/2 right-0 w-2 h-2 bg-purple-500 rounded-full animate-float"></div>
                  <div className="absolute bottom-0 left-1/2 w-2 h-2 bg-fuchsia-500 rounded-full animate-pulse"></div>
                </div>
                
                {/* Content with 3D transform */}
                <div className="relative z-10" style={{ transform: 'translateZ(20px)' }}>
                  <div 
                    className={`w-20 h-20 bg-gradient-to-br ${feature.color} rounded-2xl flex items-center justify-center text-white mb-6 shadow-2xl group-hover:shadow-indigo-500/50`}
                    style={{
                      transform: hoveredCard === index ? 'translateZ(30px) rotateY(360deg) scale(1.1)' : 'translateZ(10px)',
                      transition: 'all 0.8s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                  >
                    {feature.icon}
                  </div>
                  <h3 className={`text-2xl font-heading font-bold mb-4 group-hover:gradient-text transition-all duration-300 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {feature.title}
                  </h3>
                  <p className={`group-hover:text-gray-300 transition-colors duration-300 leading-relaxed ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>
                    {feature.description}
                  </p>
                </div>

                {/* 3D Corner accent */}
                <div 
                  className="absolute -top-2 -right-2 w-24 h-24 bg-gradient-to-br from-indigo-500/20 to-transparent rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl"
                  style={{ transform: 'translateZ(5px)' }}
                ></div>
                
                {/* Border glow */}
                <div className="absolute inset-0 rounded-2xl border-2 border-transparent group-hover:border-indigo-500/50 transition-all duration-500"></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section with 3D */}
      <section className={`py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden transition-colors duration-300 ${isDark ? 'bg-black' : 'bg-gradient-to-br from-indigo-50 to-purple-50'}`}>
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-fuchsia-500/10 animate-pulse-slow"></div>
        
        {/* 3D Floating elements */}
        <div className={`absolute top-10 left-10 w-32 h-32 rounded-full blur-2xl animate-float ${isDark ? 'bg-indigo-500/20' : 'bg-indigo-400/30'}`}></div>
        <div className={`absolute bottom-10 right-10 w-40 h-40 rounded-full blur-2xl animate-bounce3d ${isDark ? 'bg-purple-500/20' : 'bg-purple-400/30'}`}></div>
        
        <div className="max-w-5xl mx-auto text-center relative z-10">
          <div className={`backdrop-blur-xl border p-12 rounded-3xl space-y-8 hover-3d shadow-2xl ${
            isDark 
              ? 'bg-black/60 border-gray-800/50 shadow-indigo-500/20' 
              : 'bg-white/80 border-gray-200 shadow-indigo-500/10'
          }`}>
            <h2 className={`text-4xl md:text-5xl font-heading font-bold animate-slide-in-left ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Ready to Transform Your{' '}
              <span className="gradient-text animate-glow">Job Search?</span>
            </h2>
            <p className={`text-xl max-w-2xl mx-auto animate-slide-in-right ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              Join thousands of professionals who have successfully landed their dream jobs with AI-powered insights.
            </p>
            <Link to="/auth" data-testid="cta-get-started-btn">
              <Button 
                size="lg" 
                className="bg-gradient-to-r from-indigo-500 via-purple-600 to-fuchsia-600 hover:from-indigo-600 hover:via-purple-700 hover:to-fuchsia-700 text-white text-xl px-12 py-8 shadow-2xl shadow-indigo-500/50 hover:shadow-indigo-500/80 transition-all duration-500 hover:scale-110 hover:-translate-y-2 animate-glow"
              >
                <Rocket className="mr-3 w-6 h-6 animate-bounce3d" />
                Start Your Free Analysis
                <ArrowRight className="ml-3 w-6 h-6 animate-bounce3d" />
              </Button>
            </Link>
            
            {/* Trust indicators */}
            <div className="flex justify-center items-center gap-8 pt-6">
              <div className={`flex items-center gap-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                <CheckCircle className="w-5 h-5 text-green-500" />
                <span>No credit card required</span>
              </div>
              <div className={`flex items-center gap-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                <CheckCircle className="w-5 h-5 text-green-500" />
                <span>Cancel anytime</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
};