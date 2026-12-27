import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import {
  PageHeader,
  LoadingSpinner,
  ErrorBanner,
  EmptyState,
  MatchBadge,
  StatusBadge,
} from '../../components/common/UI';
import { formatDate, formatLabel } from '../../utils/format';

export default function CandidateApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/applications/my', {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setApplications(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Applications"
        description="Monitor every submitted application and real-time recruiter decisions."
        actions={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-44"
          >
            <option value="">All Statuses</option>
            <option value="applied">Applied</option>
            <option value="under_review">Under Review</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="interview">Interview</option>
            <option value="hired">Hired</option>
            <option value="rejected">Rejected</option>
          </select>
        }
      />

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading ? (
        <LoadingSpinner label="Loading applications..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No applications found"
          description="Browse matching opportunities and apply with your analyzed PDF resume."
          action={<Link to="/candidate/jobs" className="btn-primary">Browse Jobs</Link>}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-3 px-5">Job Title</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Match</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Resume Used</th>
                  <th className="py-3 px-5 text-right">Applied Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-medium text-slate-900">
                      <Link to={`/candidate/jobs/${app.job_id}`} className="hover:text-blue-600">
                        {app.job_title}
                      </Link>
                      {app.recruiter_notes && (
                        <p className="text-xs font-normal text-slate-500 mt-1 max-w-xs">
                          Note: {app.recruiter_notes}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{app.company_name}</td>
                    <td className="py-3.5 px-4 text-slate-600">{formatLabel(app.employment_type)}</td>
                    <td className="py-3.5 px-4"><MatchBadge score={app.match_score} /></td>
                    <td className="py-3.5 px-4"><StatusBadge status={app.status} /></td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 truncate max-w-[160px]">
                      {app.resume_filename || 'Profile only'}
                    </td>
                    <td className="py-3.5 px-5 text-right text-slate-500">{formatDate(app.created_at)}</td>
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
