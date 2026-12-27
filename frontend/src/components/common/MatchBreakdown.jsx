import { ProgressBar, SkillTag, MatchBadge } from './UI';
import { CheckCircle2, AlertCircle, GraduationCap, Briefcase } from 'lucide-react';
import { formatLabel } from '../../utils/format';

export default function MatchBreakdown({ match }) {
  if (!match) return null;

  const overall = Number(match.overall_score || 0);
  const reqScore = Number(match.required_skill_score || 0);
  const prefScore = Number(match.preferred_skill_score || 0);
  const eduScore = Number(match.education_score || 0);
  const expScore = Number(match.experience_score || 0);

  const matchedRequired = match.matched_required_skills || [];
  const missingRequired = match.missing_required_skills || [];
  const matchedPreferred = match.matched_preferred_skills || [];
  const recommended = match.recommended_skills || [];

  return (
    <div className="card p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Resume-to-Job Match Analysis</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Weighted score: Required Skills (60%) · Preferred Skills (15%) · Education (15%) · Experience (10%)
          </p>
        </div>
        <MatchBadge score={overall} size="lg" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
          <p className="text-xs text-slate-500">Required Skills</p>
          <p className="text-lg font-semibold text-slate-900 mt-0.5 tabular-nums">
            {reqScore.toFixed(1)} <span className="text-xs font-normal text-slate-500">/ 60</span>
          </p>
          <div className="mt-2">
            <ProgressBar value={(reqScore / 60) * 100} showPercent={false} tone="blue" />
          </div>
        </div>
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
          <p className="text-xs text-slate-500">Preferred Skills</p>
          <p className="text-lg font-semibold text-slate-900 mt-0.5 tabular-nums">
            {prefScore.toFixed(1)} <span className="text-xs font-normal text-slate-500">/ 15</span>
          </p>
          <div className="mt-2">
            <ProgressBar value={(prefScore / 15) * 100} showPercent={false} tone="emerald" />
          </div>
        </div>
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
          <p className="text-xs text-slate-500">Education</p>
          <p className="text-lg font-semibold text-slate-900 mt-0.5 tabular-nums">
            {eduScore.toFixed(1)} <span className="text-xs font-normal text-slate-500">/ 15</span>
          </p>
          <div className="mt-2">
            <ProgressBar value={(eduScore / 15) * 100} showPercent={false} tone="amber" />
          </div>
        </div>
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
          <p className="text-xs text-slate-500">Experience</p>
          <p className="text-lg font-semibold text-slate-900 mt-0.5 tabular-nums">
            {expScore.toFixed(1)} <span className="text-xs font-normal text-slate-500">/ 10</span>
          </p>
          <div className="mt-2">
            <ProgressBar value={(expScore / 10) * 100} showPercent={false} tone="emerald" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5 mb-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Matched Required Skills ({matchedRequired.length})
          </h4>
          {matchedRequired.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {matchedRequired.map((s) => (
                <SkillTag key={s} label={s} variant="matched" />
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No required skills matched yet.</p>
          )}
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5 mb-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            Missing Required Skills ({missingRequired.length})
          </h4>
          {missingRequired.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {missingRequired.map((s) => (
                <SkillTag key={s} label={s} variant="missing" />
              ))}
            </div>
          ) : (
            <p className="text-xs text-emerald-700 font-medium">All required skills are covered.</p>
          )}
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
            Matched Preferred Skills ({matchedPreferred.length})
          </h4>
          {matchedPreferred.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {matchedPreferred.map((s) => (
                <SkillTag key={s} label={s} variant="preferred" />
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No preferred skills matched yet.</p>
          )}
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
            Recommended Skills to Learn ({recommended.length})
          </h4>
          {recommended.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {recommended.map((s) => (
                <SkillTag key={s} label={s} variant="neutral" />
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No additional skill gaps detected.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
        <div className="flex items-start gap-2.5 text-sm">
          <GraduationCap className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
          <div>
            <p className="font-medium text-slate-800">
              Education: <span className="text-blue-700">{formatLabel(match.education_compatibility)}</span>
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{match.education_note}</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5 text-sm">
          <Briefcase className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
          <div>
            <p className="font-medium text-slate-800">
              Experience: <span className="text-blue-700">{formatLabel(match.experience_compatibility)}</span>
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{match.experience_note}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
