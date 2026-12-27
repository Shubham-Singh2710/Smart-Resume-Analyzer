import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  LoadingSpinner,
  ErrorBanner,
  EmptyState,
  MatchBadge,
  SkillTag,
} from '../../components/common/UI';
import { formatSalary, formatLabel } from '../../utils/format';

export default function CandidateSavedJobsPage() {
  const toast = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/candidate/saved-jobs');
      setJobs(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const unsave = async (jobId) => {
    try {
      await api.post(`/candidate/saved-jobs/${jobId}`);
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      toast.success('Removed from saved jobs.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved Jobs"
        description="Bookmark interesting opportunities to compare skills and apply when ready."
      />

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading ? (
        <LoadingSpinner label="Loading saved jobs..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs"
          description="Save roles while browsing jobs to keep them handy here."
          action={<Link to="/candidate/jobs" className="btn-primary">Browse Jobs</Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobs.map((job) => (
            <div key={job.id} className="card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/candidate/jobs/${job.id}`}
                      className="text-base font-semibold text-slate-900 hover:text-blue-600 block truncate"
                    >
                      {job.title}
                    </Link>
                    <p className="text-sm text-slate-600 mt-0.5">{job.company_name}</p>
                  </div>
                  {job.match_score !== null && job.match_score !== undefined && (
                    <MatchBadge score={job.match_score} />
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  {job.location} · {formatLabel(job.employment_type)} · {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}
                </p>
                {job.required_skills?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {job.required_skills.slice(0, 6).map((sk) => (
                      <SkillTag key={sk} label={sk} variant="neutral" />
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  onClick={() => unsave(job.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
                <Link to={`/candidate/jobs/${job.id}`} className="btn-primary px-3 py-1.5 text-xs">
                  {job.has_applied ? 'View Application' : 'View & Apply'}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
