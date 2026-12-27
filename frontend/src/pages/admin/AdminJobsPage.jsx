import { useEffect, useState, useCallback } from 'react';
import { Search, Briefcase, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  LoadingSpinner,
  ErrorBanner,
  EmptyState,
  StatusBadge,
  ConfirmDialog,
} from '../../components/common/UI';
import { formatDate, formatLabel } from '../../utils/format';

export default function AdminJobsPage() {
  const toast = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '')
      );
      const res = await api.get('/admin/jobs', { params });
      setJobs(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const changeStatus = async (jobId, status) => {
    try {
      await api.patch(`/jobs/${jobId}/status`, { status });
      toast.success(`Job status updated to ${status}.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/jobs/${deleteTarget.id}`);
      toast.success('Job deleted.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Job Postings"
        description="Monitor and moderate all jobs posted across the platform."
      />

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search job title or company..."
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
            className="input-field pl-9"
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
          className="input-field sm:w-44"
        >
          <option value="">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading ? (
        <LoadingSpinner label="Loading job postings..." />
      ) : jobs.length === 0 ? (
        <EmptyState icon={Briefcase} title="No jobs found" description="No job postings match the current filter." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-3 px-5">Job / Company</th>
                  <th className="py-3 px-4">Recruiter</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Applicants</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-slate-900">{job.title}</p>
                      <p className="text-xs text-slate-500">{job.company_name} · {formatLabel(job.employment_type)}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{job.recruiter_name}</p>
                      <p>{job.recruiter_email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{job.category_name || '—'}</td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">{job.applicants_count}</td>
                    <td className="py-3.5 px-4"><StatusBadge status={job.status} /></td>
                    <td className="py-3.5 px-4 text-slate-500">{formatDate(job.created_at)}</td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-2">
                        {job.status !== 'closed' ? (
                          <button
                            onClick={() => changeStatus(job.id, 'closed')}
                            className="text-xs font-medium text-amber-700 border border-amber-200 bg-amber-50 rounded-md px-2.5 py-1 hover:bg-amber-100"
                          >
                            Close
                          </button>
                        ) : (
                          <button
                            onClick={() => changeStatus(job.id, 'published')}
                            className="text-xs font-medium text-emerald-700 border border-emerald-200 bg-emerald-50 rounded-md px-2.5 py-1 hover:bg-emerald-100"
                          >
                            Reopen
                          </button>
                        )}
                        <button
                          onClick={() => setDeleteTarget(job)}
                          className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200"
                          title="Delete job"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete job posting?"
        description={`Permanently delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
