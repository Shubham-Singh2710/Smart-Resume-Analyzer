import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Users, Edit3, Trash2, Search, Briefcase } from 'lucide-react';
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

export default function RecruiterJobsPage() {
  const toast = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/recruiter/jobs', { params });
      setJobs(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const changeStatus = async (jobId, status) => {
    try {
      await api.patch(`/jobs/${jobId}/status`, { status });
      toast.success(`Job marked as ${status}.`);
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
        title="Manage Jobs"
        description="Create, edit, publish, and close job descriptions, then review matched applicants."
        actions={
          <Link to="/recruiter/jobs/new" className="btn-primary">
            <PlusCircle className="w-4 h-4" />
            Post New Job
          </Link>
        }
      />

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by job title or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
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
        <LoadingSpinner label="Loading your job postings..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs found"
          description="Create your first job posting with required and preferred skills to start matching candidates."
          action={<Link to="/recruiter/jobs/new" className="btn-primary">Post a Job</Link>}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-3 px-5">Job Title</th>
                  <th className="py-3 px-4">Type</th>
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
                      <Link
                        to={`/recruiter/jobs/${job.id}/applicants`}
                        className="font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {job.title}
                      </Link>
                      <p className="text-xs text-slate-500 mt-0.5">{job.location}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{formatLabel(job.employment_type)}</td>
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/recruiter/jobs/${job.id}/applicants`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
                      >
                        <Users className="w-4 h-4" />
                        {job.applicants_count}
                        <span className="text-xs text-slate-400">({job.shortlisted_count} shortlisted)</span>
                      </Link>
                    </td>
                    <td className="py-3.5 px-4"><StatusBadge status={job.status} /></td>
                    <td className="py-3.5 px-4 text-slate-500">{formatDate(job.created_at)}</td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-2">
                        {job.status !== 'published' && (
                          <button
                            onClick={() => changeStatus(job.id, 'published')}
                            className="text-xs font-medium text-emerald-700 hover:text-emerald-800 border border-emerald-200 bg-emerald-50 rounded-md px-2.5 py-1"
                          >
                            Publish
                          </button>
                        )}
                        {job.status === 'published' && (
                          <button
                            onClick={() => changeStatus(job.id, 'closed')}
                            className="text-xs font-medium text-amber-700 hover:text-amber-800 border border-amber-200 bg-amber-50 rounded-md px-2.5 py-1"
                          >
                            Close
                          </button>
                        )}
                        <Link
                          to={`/recruiter/jobs/${job.id}/edit`}
                          className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                          title="Edit job"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Link>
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
        description={`Deleting "${deleteTarget?.title}" will also remove all associated applications and match records.`}
        confirmLabel="Delete Job"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
