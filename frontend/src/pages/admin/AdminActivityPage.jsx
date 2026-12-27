import { useEffect, useState, useCallback } from 'react';
import { Activity } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { PageHeader, LoadingSpinner, ErrorBanner, EmptyState } from '../../components/common/UI';
import { formatDate, formatRelativeTime, formatLabel } from '../../utils/format';

export default function AdminActivityPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/activity-logs?limit=100');
      setLogs(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity Logs"
        description="Audit trail of registrations, logins, resume uploads, job changes, and administrative actions."
      />

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading ? (
        <LoadingSpinner label="Loading activity logs..." />
      ) : logs.length === 0 ? (
        <EmptyState icon={Activity} title="No activity logs yet" description="Events will appear here as users interact with the platform." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-3 px-5">Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-5 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-medium text-slate-900">{formatLabel(log.action)}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{log.actor_name || 'System'}</p>
                      <p>{log.actor_email || ''}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 max-w-sm truncate">
                      {log.details && Object.keys(log.details).length > 0
                        ? JSON.stringify(log.details)
                        : '—'}
                    </td>
                    <td className="py-3 px-5 text-right text-xs text-slate-500" title={formatDate(log.created_at)}>
                      {formatRelativeTime(log.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
