import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Award,
  CheckCircle2,
  Send,
  Bookmark,
  ArrowRight,
  Upload,
  Briefcase,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api, { getErrorMessage } from '../../api/client';
import {
  PageHeader,
  StatCard,
  LoadingSpinner,
  ErrorBanner,
  MatchBadge,
  StatusBadge,
  ProgressBar,
  EmptyState,
} from '../../components/common/UI';
import { formatDate, formatRelativeTime, formatLabel } from '../../utils/format';

export default function CandidateDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/candidate/dashboard');
      setData(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingSpinner label="Loading candidate dashboard..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  const { stats, skill_chart, best_matches, recent_applications, recent_notifications, latest_analysis } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Candidate Dashboard"
        description="Track your resume analysis, profile readiness, and highest-matching opportunities."
        actions={
          <>
            <Link to="/candidate/resumes" className="btn-secondary">
              <Upload className="w-4 h-4" />
              Upload Resume
            </Link>
            <Link to="/candidate/jobs" className="btn-primary">
              <Briefcase className="w-4 h-4" />
              Explore Jobs
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Resumes Uploaded"
          value={stats.total_resumes}
          helper={`${stats.total_skills} normalized skills indexed`}
          icon={FileText}
          accent="blue"
        />
        <StatCard
          label="Resume Quality Score"
          value={`${stats.resume_quality_score}/100`}
          helper={latest_analysis ? `From ${latest_analysis.original_filename}` : 'Upload a PDF to analyze'}
          icon={Award}
          accent="emerald"
        />
        <StatCard
          label="Profile Completion"
          value={`${stats.profile_completeness}%`}
          helper="Higher completion boosts matches"
          icon={CheckCircle2}
          accent="indigo"
        />
        <StatCard
          label="Applications"
          value={stats.total_applications}
          helper={`${stats.saved_jobs} saved jobs`}
          icon={Send}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Skill Analysis by Category</h2>
              <p className="text-xs text-slate-500 mt-0.5">Distribution of your extracted and manually added skills</p>
            </div>
            <Link to="/candidate/profile" className="text-xs font-medium text-blue-600 hover:text-blue-700">
              Manage skills
            </Link>
          </div>
          {skill_chart.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skill_chart} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.08)',
                    }}
                  />
                  <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No skills indexed yet"
              description="Upload your PDF resume or add skills in your profile to unlock visual analytics."
              action={<Link to="/candidate/resumes" className="btn-primary">Upload PDF Resume</Link>}
            />
          )}
        </div>

        <div className="card p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Readiness Snapshot</h2>
            <p className="text-xs text-slate-500 mt-0.5">Live metrics from your primary resume and profile</p>
            <div className="mt-5 space-y-4">
              <ProgressBar
                label="Profile Completeness"
                value={stats.profile_completeness}
                tone="blue"
              />
              <ProgressBar
                label="Resume Quality Score"
                value={stats.resume_quality_score}
                tone="emerald"
              />
              <ProgressBar
                label="Technical Skill Coverage"
                value={latest_analysis?.technical_skill_coverage || 0}
                tone="indigo"
              />
            </div>
          </div>

          {latest_analysis?.missing_sections?.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5">
              <p className="text-xs font-semibold text-amber-800">Missing Resume Sections</p>
              <p className="text-xs text-amber-700 mt-1">
                {latest_analysis.missing_sections.join(', ')}
              </p>
            </div>
          )}

          <Link to="/candidate/resumes" className="btn-secondary w-full">
            View full analysis report
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Best Matching Jobs</h2>
            <Link to="/candidate/jobs?sort=match_desc" className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {best_matches.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {best_matches.map((job) => (
                <div key={job.job_id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/candidate/jobs/${job.job_id}`}
                      className="text-sm font-semibold text-slate-900 hover:text-blue-600 truncate block"
                    >
                      {job.title}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {job.company_name} · {job.location} · {formatLabel(job.employment_type)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <MatchBadge score={job.overall_score} />
                    <Link to={`/candidate/jobs/${job.job_id}`} className="btn-secondary px-3 py-1.5 text-xs">
                      Compare
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Bookmark}
              title="No job matches computed yet"
              description="Upload a resume or add skills to compute weighted scores against published jobs."
              action={<Link to="/candidate/jobs" className="btn-secondary">Browse jobs</Link>}
            />
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Notifications</h2>
            <Link to="/candidate/notifications" className="text-xs font-medium text-blue-600 hover:text-blue-700">
              All
            </Link>
          </div>
          {recent_notifications.length > 0 ? (
            <div className="space-y-3">
              {recent_notifications.map((n) => (
                <div key={n.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {formatRelativeTime(n.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{n.message}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">No notifications yet.</p>
          )}
        </div>
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">Recent Applications</h2>
          <Link to="/candidate/applications" className="text-xs font-medium text-blue-600 hover:text-blue-700">
            Track all applications
          </Link>
        </div>
        {recent_applications.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 px-4">Company</th>
                  <th className="py-2.5 px-4">Match</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 pl-4 text-right">Applied</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent_applications.map((app) => (
                  <tr key={app.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      <Link to={`/candidate/jobs/${app.job_id}`} className="hover:text-blue-600">
                        {app.title}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{app.company_name}</td>
                    <td className="py-3 px-4"><MatchBadge score={app.match_score} /></td>
                    <td className="py-3 px-4"><StatusBadge status={app.status} /></td>
                    <td className="py-3 pl-4 text-right text-slate-500">{formatDate(app.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-500 py-6 text-center">
            You have not applied to any jobs yet.
          </p>
        )}
      </div>
    </div>
  );
}
