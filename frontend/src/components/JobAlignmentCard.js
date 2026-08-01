import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import {
  CheckCircle, AlertCircle, TrendingUp, Target, Lightbulb,
  Briefcase, Users, Award, ArrowRight, XCircle
} from 'lucide-react';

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
        return 'text-green-700 bg-green-50 border-green-200';
      case 'moderate':
        return 'text-yellow-700 bg-yellow-50 border-yellow-200';
      case 'low':
        return 'text-red-700 bg-red-50 border-red-200';
      default:
        return 'text-bark-600 bg-cream-100 border-cream-300';
    }
  };

  const getAssessmentIcon = (assessment) => {
    if (assessment.includes('Strong')) return <CheckCircle className="w-5 h-5 text-green-600" />;
    if (assessment.includes('Moderate')) return <AlertCircle className="w-5 h-5 text-yellow-600" />;
    return <XCircle className="w-5 h-5 text-red-500" />;
  };

  return (
    <div className="space-y-6">
      {/* Overall Alignment Assessment */}
      <Card className="bg-white border border-cream-200/60 shadow-soft" data-testid="alignment-overview">
        <CardHeader className="border-b border-cream-200">
          <CardTitle className="flex items-center font-heading text-bark-800">
            <div className="w-10 h-10 bg-bark-800 rounded-lg flex items-center justify-center mr-3">
              <Target className="w-5 h-5 text-cream-100" />
            </div>
            Role Alignment Analysis
          </CardTitle>
          <CardDescription className="text-bark-400">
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
            <p className="text-sm text-bark-400 mt-4 max-w-md mx-auto">
              {alignment_assessment.explanation || 'Analyzing alignment between your resume and this position...'}
            </p>
          </div>

          {role_fit_summary.fit_statement && (
            <div className="p-4 bg-cream-50 rounded-xl border border-cream-200 mt-4">
              <p className="text-sm text-bark-600">{role_fit_summary.fit_statement}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Skill Coverage Analysis */}
      <Card className="bg-white border border-cream-200/60 shadow-soft" data-testid="skill-coverage">
        <CardHeader className="border-b border-cream-200">
          <CardTitle className="flex items-center font-heading text-bark-800 text-lg">
            <div className="w-8 h-8 bg-bark-800 rounded-lg flex items-center justify-center mr-2">
              <Award className="w-4 h-4 text-cream-100" />
            </div>
            Skill Coverage
          </CardTitle>
          <CardDescription className="text-bark-400">
            {skill_coverage.coverage_explanation || 'How your skills align with requirements'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-4">
          {skill_coverage.matched_skills?.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-green-700 mb-2 flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Matched Skills ({skill_coverage.matched_skills.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {skill_coverage.matched_skills.map((item, idx) => (
                  <Badge
                    key={idx}
                    className="bg-green-50 text-green-700 border-green-200"
                    title={item.explanation}
                  >
                    {item.skill}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {skill_coverage.partial_matches?.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-yellow-700 mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Partial Matches ({skill_coverage.partial_matches.length})
              </h4>
              <div className="space-y-2">
                {skill_coverage.partial_matches.map((item, idx) => (
                  <div key={idx} className="p-2 bg-yellow-50 rounded-lg border border-yellow-200 text-sm">
                    <span className="text-yellow-800 font-medium">{item.skill}</span>
                    <span className="text-bark-500"> — {item.explanation}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {skill_coverage.missing_critical?.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-red-600 mb-2 flex items-center gap-2">
                <XCircle className="w-4 h-4" />
                Missing Critical Skills ({skill_coverage.missing_critical.length})
              </h4>
              <div className="space-y-2">
                {skill_coverage.missing_critical.slice(0, 5).map((item, idx) => (
                  <div key={idx} className="p-3 bg-red-50 rounded-lg border border-red-200">
                    <div className="flex items-center justify-between">
                      <span className="text-red-700 font-medium">{item.skill}</span>
                      <Badge className={`text-xs ${item.impact === 'critical' ? 'bg-red-100 text-red-700 border-red-200' : 'bg-orange-100 text-orange-700 border-orange-200'}`}>
                        {item.impact}
                      </Badge>
                    </div>
                    <p className="text-xs text-bark-500 mt-1">{item.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Experience Evaluation */}
      <Card className="bg-white border border-cream-200/60 shadow-soft" data-testid="experience-evaluation">
        <CardHeader className="border-b border-cream-200">
          <CardTitle className="flex items-center font-heading text-bark-800 text-lg">
            <div className="w-8 h-8 bg-bark-800 rounded-lg flex items-center justify-center mr-2">
              <Briefcase className="w-4 h-4 text-cream-100" />
            </div>
            Experience Signals
          </CardTitle>
          <CardDescription className="text-bark-400">
            {experience_evaluation.overall_explanation || 'How your experience aligns with expectations'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-3">
          {experience_evaluation.signals?.map((signal, idx) => (
            <div
              key={idx}
              className={`p-3 rounded-lg border ${
                signal.type === 'strongly_supported'
                  ? 'bg-green-50 border-green-200'
                  : signal.type === 'moderately_supported'
                  ? 'bg-yellow-50 border-yellow-200'
                  : 'bg-cream-50 border-cream-200'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                {signal.type === 'strongly_supported' && <CheckCircle className="w-4 h-4 text-green-600" />}
                {signal.type === 'moderately_supported' && <AlertCircle className="w-4 h-4 text-yellow-600" />}
                {signal.type === 'weakly_supported' && <AlertCircle className="w-4 h-4 text-bark-400" />}
                <span className="text-sm font-medium text-bark-800">{signal.area}</span>
              </div>
              <p className="text-xs text-bark-500">{signal.explanation}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Actionable Insights */}
      {actionable_insights.length > 0 && (
        <Card className="bg-white border border-cream-200/60 shadow-soft" data-testid="actionable-insights">
          <CardHeader className="border-b border-cream-200">
            <CardTitle className="flex items-center font-heading text-bark-800 text-lg">
              <div className="w-8 h-8 bg-bark-800 rounded-lg flex items-center justify-center mr-2">
                <Lightbulb className="w-4 h-4 text-cream-100" />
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
                    ? 'bg-green-50 border-green-200'
                    : insight.priority === 'critical'
                    ? 'bg-red-50 border-red-200'
                    : 'bg-cream-50 border-cream-200'
                }`}
              >
                <div className="flex items-start gap-2">
                  {insight.type === 'strength' ? (
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5" />
                  ) : (
                    <ArrowRight className="w-4 h-4 text-bark-500 mt-0.5" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-bark-800">{insight.insight}</p>
                    <p className="text-xs text-bark-400 mt-1">{insight.action}</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recruiter Inference */}
      {role_fit_summary.recruiter_inference && (
        <Card className="bg-white border border-cream-200/60 shadow-soft" data-testid="recruiter-view">
          <CardHeader className="border-b border-cream-200">
            <CardTitle className="flex items-center font-heading text-bark-800 text-lg">
              <div className="w-8 h-8 bg-bark-800 rounded-lg flex items-center justify-center mr-2">
                <Users className="w-4 h-4 text-cream-100" />
              </div>
              Recruiter's Perspective
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <p className="text-sm text-bark-600">{role_fit_summary.recruiter_inference}</p>

            {role_fit_summary.what_resume_communicates?.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs text-bark-400 uppercase tracking-wider mb-2">What Your Resume Communicates</h4>
                <ul className="space-y-1">
                  {role_fit_summary.what_resume_communicates.map((item, idx) => (
                    <li key={idx} className="text-sm text-bark-500 flex items-center gap-2">
                      <CheckCircle className="w-3 h-3 text-green-600" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {role_fit_summary.what_it_fails_to_communicate?.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs text-bark-400 uppercase tracking-wider mb-2">Gaps to Address</h4>
                <ul className="space-y-1">
                  {role_fit_summary.what_it_fails_to_communicate.map((item, idx) => (
                    <li key={idx} className="text-sm text-bark-500 flex items-center gap-2">
                      <AlertCircle className="w-3 h-3 text-yellow-600" />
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
