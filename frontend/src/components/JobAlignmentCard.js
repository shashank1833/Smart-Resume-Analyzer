import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { 
  CheckCircle, AlertCircle, TrendingUp, Target, Lightbulb, 
  Briefcase, Users, Award, ArrowRight, XCircle
} from 'lucide-react';

/**
 * JobAlignmentCard - Shows transparent job alignment analysis
 * Replaces ATS score with explanatory insights
 */
export const JobAlignmentCard = ({ alignment }) => {
  if (!alignment) return null;

  const { 
    skill_coverage = {}, 
    experience_evaluation = {}, 
    role_fit_summary = {},
    alignment_assessment = {},
    actionable_insights = []
  } = alignment;

  const getConfidenceColor = (confidence) => {
    switch (confidence) {
      case 'high':
        return 'text-green-400 bg-green-500/20 border-green-500/30';
      case 'moderate':
        return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'low':
        return 'text-red-400 bg-red-500/20 border-red-500/30';
      default:
        return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getAssessmentIcon = (assessment) => {
    if (assessment.includes('Strong')) return <CheckCircle className="w-5 h-5 text-green-400" />;
    if (assessment.includes('Moderate')) return <AlertCircle className="w-5 h-5 text-yellow-400" />;
    return <XCircle className="w-5 h-5 text-red-400" />;
  };

  return (
    <div className="space-y-6">
      {/* Overall Alignment Assessment */}
      <Card className="backdrop-blur-xl bg-black/60 border-gray-900 hover:border-indigo-500/50 shadow-xl transition-all" data-testid="alignment-overview">
        <CardHeader className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-indigo-500/10 border-b border-gray-800">
          <CardTitle className="flex items-center font-heading text-white">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center mr-3 shadow-lg">
              <Target className="w-5 h-5 text-white" />
            </div>
            Role Alignment Analysis
          </CardTitle>
          <CardDescription className="text-gray-400">
            Transparent assessment of your fit for this role
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="text-center mb-6">
            <div className={`inline-flex items-center gap-3 px-6 py-3 rounded-xl border ${getConfidenceColor(alignment_assessment.confidence)}`}>
              {getAssessmentIcon(alignment_assessment.assessment || '')}
              <div className="text-left">
                <div className="font-bold text-lg">{alignment_assessment.assessment || 'Analyzing...'}</div>
                <div className="text-xs opacity-80">Confidence: {alignment_assessment.confidence || 'moderate'}</div>
              </div>
            </div>
            <p className="text-sm text-gray-400 mt-4 max-w-md mx-auto">
              {alignment_assessment.explanation || 'Analyzing alignment between your resume and this position...'}
            </p>
          </div>

          {/* Role Fit Summary */}
          {role_fit_summary.fit_statement && (
            <div className="p-4 bg-indigo-500/10 rounded-xl border border-indigo-500/30 mt-4">
              <p className="text-sm text-gray-300">{role_fit_summary.fit_statement}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Skill Coverage Analysis */}
      <Card className="backdrop-blur-xl bg-black/60 border-gray-900" data-testid="skill-coverage">
        <CardHeader className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-b border-gray-800">
          <CardTitle className="flex items-center font-heading text-white text-lg">
            <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center mr-2">
              <Award className="w-4 h-4 text-white" />
            </div>
            Skill Coverage
          </CardTitle>
          <CardDescription className="text-gray-400">
            {skill_coverage.coverage_explanation || 'How your skills align with requirements'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-4">
          {/* Matched Skills */}
          {skill_coverage.matched_skills?.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-green-400 mb-2 flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Matched Skills ({skill_coverage.matched_skills.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {skill_coverage.matched_skills.map((item, idx) => (
                  <Badge 
                    key={idx} 
                    className="bg-green-500/20 text-green-300 border-green-500/30"
                    title={item.explanation}
                  >
                    {item.skill}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Partial Matches */}
          {skill_coverage.partial_matches?.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-yellow-400 mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Partial Matches ({skill_coverage.partial_matches.length})
              </h4>
              <div className="space-y-2">
                {skill_coverage.partial_matches.map((item, idx) => (
                  <div key={idx} className="p-2 bg-yellow-500/10 rounded-lg border border-yellow-500/20 text-sm">
                    <span className="text-yellow-300 font-medium">{item.skill}</span>
                    <span className="text-gray-400"> — {item.explanation}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Missing Critical Skills */}
          {skill_coverage.missing_critical?.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-red-400 mb-2 flex items-center gap-2">
                <XCircle className="w-4 h-4" />
                Missing Critical Skills ({skill_coverage.missing_critical.length})
              </h4>
              <div className="space-y-2">
                {skill_coverage.missing_critical.slice(0, 5).map((item, idx) => (
                  <div key={idx} className="p-3 bg-red-500/10 rounded-lg border border-red-500/20">
                    <div className="flex items-center justify-between">
                      <span className="text-red-300 font-medium">{item.skill}</span>
                      <Badge className={`text-xs ${item.impact === 'critical' ? 'bg-red-500/30 text-red-200' : 'bg-orange-500/30 text-orange-200'}`}>
                        {item.impact}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">{item.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Experience Evaluation */}
      <Card className="backdrop-blur-xl bg-black/60 border-gray-900" data-testid="experience-evaluation">
        <CardHeader className="bg-gradient-to-r from-purple-500/10 to-violet-500/10 border-b border-gray-800">
          <CardTitle className="flex items-center font-heading text-white text-lg">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-violet-600 rounded-lg flex items-center justify-center mr-2">
              <Briefcase className="w-4 h-4 text-white" />
            </div>
            Experience Signals
          </CardTitle>
          <CardDescription className="text-gray-400">
            {experience_evaluation.overall_explanation || 'How your experience aligns with expectations'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-3">
          {experience_evaluation.signals?.map((signal, idx) => (
            <div 
              key={idx} 
              className={`p-3 rounded-lg border ${
                signal.type === 'strongly_supported' 
                  ? 'bg-green-500/10 border-green-500/20' 
                  : signal.type === 'moderately_supported'
                  ? 'bg-yellow-500/10 border-yellow-500/20'
                  : 'bg-gray-500/10 border-gray-500/20'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                {signal.type === 'strongly_supported' && <CheckCircle className="w-4 h-4 text-green-400" />}
                {signal.type === 'moderately_supported' && <AlertCircle className="w-4 h-4 text-yellow-400" />}
                {signal.type === 'weakly_supported' && <AlertCircle className="w-4 h-4 text-gray-400" />}
                <span className="text-sm font-medium text-white">{signal.area}</span>
              </div>
              <p className="text-xs text-gray-400">{signal.explanation}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Actionable Insights */}
      {actionable_insights.length > 0 && (
        <Card className="backdrop-blur-xl bg-black/60 border-gray-900" data-testid="actionable-insights">
          <CardHeader className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border-b border-gray-800">
            <CardTitle className="flex items-center font-heading text-white text-lg">
              <div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg flex items-center justify-center mr-2">
                <Lightbulb className="w-4 h-4 text-white" />
              </div>
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-3">
            {actionable_insights.slice(0, 5).map((insight, idx) => (
              <div 
                key={idx} 
                className={`p-3 rounded-lg border ${
                  insight.type === 'strength' 
                    ? 'bg-green-500/10 border-green-500/20' 
                    : insight.priority === 'critical'
                    ? 'bg-red-500/10 border-red-500/20'
                    : 'bg-amber-500/10 border-amber-500/20'
                }`}
              >
                <div className="flex items-start gap-2">
                  {insight.type === 'strength' ? (
                    <CheckCircle className="w-4 h-4 text-green-400 mt-0.5" />
                  ) : (
                    <ArrowRight className="w-4 h-4 text-amber-400 mt-0.5" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-white">{insight.insight}</p>
                    <p className="text-xs text-gray-400 mt-1">{insight.action}</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recruiter Inference */}
      {role_fit_summary.recruiter_inference && (
        <Card className="backdrop-blur-xl bg-black/60 border-gray-900" data-testid="recruiter-view">
          <CardHeader className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border-b border-gray-800">
            <CardTitle className="flex items-center font-heading text-white text-lg">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center mr-2">
                <Users className="w-4 h-4 text-white" />
              </div>
              Recruiter's Perspective
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-300">{role_fit_summary.recruiter_inference}</p>
            
            {role_fit_summary.what_resume_communicates?.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs text-gray-500 uppercase tracking-wider mb-2">What Your Resume Communicates</h4>
                <ul className="space-y-1">
                  {role_fit_summary.what_resume_communicates.map((item, idx) => (
                    <li key={idx} className="text-sm text-gray-400 flex items-center gap-2">
                      <CheckCircle className="w-3 h-3 text-green-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {role_fit_summary.what_it_fails_to_communicate?.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs text-gray-500 uppercase tracking-wider mb-2">Gaps to Address</h4>
                <ul className="space-y-1">
                  {role_fit_summary.what_it_fails_to_communicate.map((item, idx) => (
                    <li key={idx} className="text-sm text-gray-400 flex items-center gap-2">
                      <AlertCircle className="w-3 h-3 text-amber-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
