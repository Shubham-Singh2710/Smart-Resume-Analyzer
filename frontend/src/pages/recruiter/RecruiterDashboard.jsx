import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Users, CheckCircle2, PlusCircle, ArrowRight, Activity } from 'lucide-react';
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
  EmptyState,
} from '../../components/common/UI';
import { formatDate, formatRelativeTime } from '../../utils/format';

export default function RecruiterDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/recruiter/dashboard');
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

  if (loading) return <LoadingSpinner label="Loading recruiter dashboard..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  const { stats, match_distribution, recent_applications, jobs_summary, recent_notifications } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruiter Dashboard"
        description="Manage job postings, inspect match score distributions, and review top applicants."
        actions={
          <Link to="/recruiter/jobs/new" className="btn-primary">
            <PlusCircle className="w-4 h-4" />
            Post New Job
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Jobs Posted"
          value={stats.total_jobs}
          helper={`${stats.draft_jobs} draft · ${stats.closed_jobs} closed`}
          icon={Briefcase}
          accent="blue"
        />
        <StatCard
          label="Active Jobs"
          value={stats.active_jobs}
          helper="Currently accepting applicants"
          icon={Activity}
          accent="emerald"
        />
        <StatCard
          label="Total Applicants"
          value={stats.total_applicants}
          helper={`Avg match: ${stats.avg_match_score || 0}%`}
          icon={Users}
          accent="indigo"
        />
        <StatCard
          label="Shortlisted"
          value={stats.shortlisted_count}
          helper={`${stats.interview_count} interview · ${stats.hired_count} hired`}
          icon={CheckCircle2}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-6 lg:col-span-2">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Candidate Match Score Distribution</h2>
            <p className="text-xs text-slate-500 mt-0.5">Weighted compatibility score across all applicants</p>
          </div>
          {stats.total_applicants > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={match_distribution} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="range" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                    }}
                  />
                  <Bar dataKey="candidates" fill="#1d4ed8" radius={[6, 6, 0, 0]} maxBarSize={56} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={Users}
              title="No applicant data yet"
              description="Once candidates apply to your published jobs, their weighted match distribution appears here."
            />
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Alerts</h2>
            <Link to="/recruiter/notifications" className="text-xs font-medium text-blue-600 hover:text-blue-700">
              All
            </Link>
          </div>
          {recent_notifications.length > 0 ? (
            <div className="space-y-3">
              {recent_notifications.map((n) => (
                <div key={n.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                    <span className="text-[11px] text-slate-400 shrink-0">{formatRelativeTime(n.created_at)}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{n.message}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 text-center py-8">No notifications yet.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Your Job Postings</h2>
            <Link to="/recruiter/jobs" className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">
              Manage all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {jobs_summary.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {jobs_summary.map((j) => (
                <div key={j.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/recruiter/jobs/${j.id}/applicants`}
                      className="text-sm font-medium text-slate-900 hover:text-blue-600 truncate block"
                    >
                      {j.title}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {j.applicants_count} applicants · Avg match {j.avg_match || 0}%
                    </p>
                  </div>
                  <StatusBadge status={j.status} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 text-center py-6">No jobs posted yet.</p>
          )}
        </div>

        <div className="card p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Recent Applications</h2>
          {recent_applications.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {recent_applications.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/recruiter/jobs/${a.job_id}/applicants`}
                      className="text-sm font-medium text-slate-900 hover:text-blue-600 truncate block"
                    >
                      {a.candidate_name}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {a.job_title} · {formatDate(a.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <MatchBadge score={a.match_score} />
                    <StatusBadge status={a.status} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 text-center py-6">No recent applications.</p>
          )}
        </div>
      </div>
    </div>
  );
}
