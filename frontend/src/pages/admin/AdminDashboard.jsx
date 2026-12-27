import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, Briefcase, FileText, Send, ArrowRight } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api, { getErrorMessage } from '../../api/client';
import { PageHeader, StatCard, LoadingSpinner, ErrorBanner } from '../../components/common/UI';
import { formatRelativeTime, formatLabel } from '../../utils/format';

const PIE_COLORS = ['#2563eb', '#d97706', '#059669', '#4f46e5', '#e11d48', '#0d9488'];

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/dashboard');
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

  if (loading) return <LoadingSpinner label="Loading platform analytics..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  const { stats, jobs_by_category, applications_by_status, recent_activity } = data;
  const statusChart = applications_by_status.map((s) => ({
    name: formatLabel(s.status),
    value: s.count,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administrator Dashboard"
        description="System-wide overview of users, job postings, resumes, and application activity."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Registered Users"
          value={stats.total_users}
          helper={`${stats.total_candidates} candidates · ${stats.total_recruiters} recruiters`}
          icon={Users}
          accent="blue"
        />
        <StatCard
          label="Total Jobs"
          value={stats.total_jobs}
          helper={`${stats.active_jobs} active · ${stats.closed_jobs} closed`}
          icon={Briefcase}
          accent="emerald"
        />
        <StatCard
          label="Total Applications"
          value={stats.total_applications}
          helper={`Avg match: ${stats.avg_match_score || 0}%`}
          icon={Send}
          accent="indigo"
        />
        <StatCard
          label="Resumes Analyzed"
          value={stats.total_resumes}
          helper={`${stats.active_users} active accounts`}
          icon={FileText}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Jobs by Category</h2>
          <p className="text-xs text-slate-500 mb-4">Number of job postings across platform categories</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={jobs_by_category} margin={{ top: 8, right: 8, left: -16, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                <Bar dataKey="jobs_count" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Applications by Status</h2>
          <p className="text-xs text-slate-500 mb-4">Distribution across hiring stages</p>
          {statusChart.length > 0 ? (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusChart}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={72}
                      paddingAngle={2}
                    >
                      {statusChart.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-1.5 mt-2">
                {statusChart.map((item, i) => (
                  <div key={item.name} className="flex items-center gap-1.5 text-xs text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="truncate">{item.name}: <strong>{item.value}</strong></span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500 text-center py-12">No applications recorded yet.</p>
          )}
        </div>
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">Recent Platform Activity</h2>
          <Link to="/admin/activity" className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">
            View full log <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {recent_activity.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {recent_activity.map((log) => (
              <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <div>
                  <span className="font-medium text-slate-900">{log.actor_name || 'System'}</span>{' '}
                  <span className="text-slate-600">{formatLabel(log.action)}</span>
                  {log.actor_role && (
                    <span className="ml-2 text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {log.actor_role}
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-400">{formatRelativeTime(log.created_at)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-6">No activity logs yet.</p>
        )}
      </div>
    </div>
  );
}
