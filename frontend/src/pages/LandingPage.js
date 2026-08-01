import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { ArrowRight, FileSearch, Target, TrendingUp, Award, Sparkles, CheckCircle, BarChart3 } from 'lucide-react';

const features = [
  {
    icon: FileSearch,
    title: 'Deep Resume Analysis',
    desc: 'Understand exactly what your resume communicates to recruiters — and what it misses.',
  },
  {
    icon: Target,
    title: 'Role Alignment',
    desc: 'See transparent skill coverage and experience fit for any position before you apply.',
  },
  {
    icon: TrendingUp,
    title: 'Version Tracking',
    desc: 'Evolve your resume over time. Track improvements and spot repeated weaknesses.',
  },
  {
    icon: Award,
    title: 'Skill Gap Insights',
    desc: 'Know which skills are matched, partial, or missing — with a path to close each gap.',
  },
  {
    icon: Sparkles,
    title: 'AI Recommendations',
    desc: 'Get specific, actionable suggestions tailored to your target roles.',
  },
  {
    icon: BarChart3,
    title: 'Bulk Comparison',
    desc: 'Compare your resume against multiple jobs at once and find your best-fit opportunities.',
  },
];

export const LandingPage = () => {
  const [visible, setVisible] = useState(false);
  const heroRef = useRef(null);
  const featureRefs = useRef([]);
  const [visibleFeatures, setVisibleFeatures] = useState(new Set());

  useEffect(() => { setVisible(true); }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = featureRefs.current.indexOf(entry.target);
            if (idx !== -1) setVisibleFeatures((prev) => new Set([...prev, idx]));
          }
        });
      },
      { threshold: 0.2 }
    );
    featureRefs.current.forEach((ref) => { if (ref) observer.observe(ref); });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-cream-100">
      {/* Hero */}
      <section ref={heroRef} className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-cream-100 via-cream-200/40 to-cream-100" />
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-cream-300/30 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-1/4 w-80 h-80 bg-sand/20 rounded-full blur-3xl" />

        <div className={`relative z-10 text-center px-6 max-w-5xl mx-auto transition-all duration-1000 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="inline-flex items-center gap-2 bg-white/60 backdrop-blur-sm rounded-full px-4 py-2 mb-8 border border-cream-300/50">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-sm text-bark-500">AI-powered career intelligence</span>
          </div>

          <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-sans font-semibold text-bark-800 leading-[1.05] tracking-tight mb-8">
            Your resume,{' '}
            <span className="font-serif-italic font-normal text-bark-600">understood</span>
          </h1>

          <p className="text-lg sm:text-xl text-bark-400 max-w-2xl mx-auto mb-12 leading-relaxed">
            ResumeAI analyzes how your resume reads to recruiters, identifies gaps, and helps you align with the roles you actually want.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/auth" className="inline-flex items-center gap-2 bg-bark-800 text-cream-100 text-base font-medium px-7 py-3.5 rounded-full hover:bg-bark-900 transition-all shadow-soft-md hover:shadow-soft-lg active:scale-[0.98]">
              Start for free <ArrowRight className="w-4 h-4" />
            </Link>
            <a href="#features" className="inline-flex items-center gap-2 text-bark-500 hover:text-bark-800 text-base font-medium px-7 py-3.5 rounded-full border border-cream-300 hover:border-bark-300 transition-all bg-white/40 backdrop-blur-sm">
              See how it works
            </a>
          </div>

          <div className="flex items-center justify-center gap-8 mt-16">
            {['No credit card required', 'Free to start', 'Cancel anytime'].map((item) => (
              <div key={item} className="flex items-center gap-2 text-sm text-bark-400/70">
                <CheckCircle className="w-4 h-4 text-bark-300" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 rounded-full border-2 border-bark-300/30 flex justify-center pt-2">
            <div className="w-1 h-2.5 rounded-full bg-bark-300/40" />
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="relative bg-bark-800 rounded-t-[25px] -mt-6 z-10">
        <div className="max-w-6xl mx-auto px-6 py-24">
          <div className="max-w-3xl mx-auto text-center mb-20">
            <p className="text-xl sm:text-2xl text-cream-300/70 leading-relaxed">
              We build tools that respect your attention. Designed for clarity, presence, and calm productivity.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-16 items-start">
            <div className="flex items-start">
              <div className="w-12 h-12 bg-cream-100/10 rounded-2xl flex items-center justify-center flex-shrink-0">
                <span className="text-cream-100 font-semibold text-lg">R</span>
              </div>
            </div>

            <div>
              <p className="text-2xl sm:text-3xl text-cream-200/70 leading-relaxed font-light">
                We make AI tools that help you understand your career story. But most importantly, we help you remember what{' '}
                <span className="font-serif-italic text-cream-100">intentional growth</span>{' '}
                looks like when software works with you, not against you.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-cream-100 py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-sans font-semibold text-bark-800 mb-4">
              Built for <span className="font-serif-italic text-bark-600">clarity</span>
            </h2>
            <p className="text-bark-400 max-w-lg mx-auto">
              Every feature designed to help you understand where you stand and where to go next.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <div
                  key={i}
                  ref={(el) => (featureRefs.current[i] = el)}
                  className={`group bg-white rounded-3xl p-8 border border-cream-200/60 shadow-soft hover:shadow-soft-md transition-all duration-500 hover:-translate-y-1 ${visibleFeatures.has(i) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
                  style={{ transitionDelay: `${i * 80}ms` }}
                >
                  <div className="w-12 h-12 bg-cream-100 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-cream-200 transition-colors">
                    <Icon className="w-5 h-5 text-bark-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-bark-800 mb-2">{f.title}</h3>
                  <p className="text-sm text-bark-400 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-cream-100 pb-24">
        <div className="max-w-3xl mx-auto px-6">
          <div className="bg-white rounded-3xl p-12 sm:p-16 text-center border border-cream-200/60 shadow-soft-md">
            <h2 className="text-3xl sm:text-4xl font-sans font-semibold text-bark-800 mb-4">
              Ready to get <span className="font-serif-italic text-bark-600">started</span>?
            </h2>
            <p className="text-bark-400 max-w-md mx-auto mb-8 leading-relaxed">
              Join professionals who have found clarity in their career path with AI-powered resume insights.
            </p>
            <Link to="/auth" className="inline-flex items-center gap-2 bg-bark-800 text-cream-100 text-sm font-medium px-6 py-3 rounded-full hover:bg-bark-900 transition-all shadow-soft hover:shadow-soft-md active:scale-[0.98]">
              Start for free <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
