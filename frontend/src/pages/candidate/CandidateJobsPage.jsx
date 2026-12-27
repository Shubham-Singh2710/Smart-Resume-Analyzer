import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Briefcase, Bookmark, CheckCircle2, Filter } from 'lucide-react';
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

export default function CandidateJobsPage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [jobs, setJobs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    category_id: '',
    location: '',
    employment_type: '',
    sort: searchParams.get('sort') || 'match_desc',
    page: 1,
  });

  useEffect(() => {
    api.get('/jobs/categories').then((res) => setCategories(res.data.data)).catch(() => {});
  }, []);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '' && v !== null)
      );
      const res = await api.get('/jobs', { params });
      setJobs(res.data.data.jobs);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(loadJobs, 200);
    return () => clearTimeout(timer);
  }, [loadJobs]);

  const toggleSave = async (jobId) => {
    try {
      const res = await api.post(`/candidate/saved-jobs/${jobId}`);
      const isSaved = res.data.data.is_saved;
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, is_saved: isSaved } : j))
      );
      toast.success(isSaved ? 'Job saved.' : 'Job removed from saved list.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Browse Jobs"
        description={`Discover ${pagination.total} published roles ranked against your resume skills and experience.`}
      />

      <div className="card p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search title, company, or keywords..."
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
              className="input-field pl-9"
            />
          </div>
          <select
            value={filters.category_id}
            onChange={(e) => setFilters((p) => ({ ...p, category_id: e.target.value, page: 1 }))}
            className="input-field"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            value={filters.employment_type}
            onChange={(e) => setFilters((p) => ({ ...p, employment_type: e.target.value, page: 1 }))}
            className="input-field"
          >
            <option value="">All Job Types</option>
            <option value="full-time">Full-time</option>
            <option value="part-time">Part-time</option>
            <option value="internship">Internship</option>
            <option value="contract">Contract</option>
            <option value="remote">Remote</option>
          </select>
          <select
            value={filters.sort}
            onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value, page: 1 }))}
            className="input-field"
          >
            <option value="match_desc">Highest Match</option>
            <option value="newest">Newest First</option>
            <option value="salary_desc">Highest Salary</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter by location..."
              value={filters.location}
              onChange={(e) => setFilters((p) => ({ ...p, location: e.target.value, page: 1 }))}
              className="input-field pl-9"
            />
          </div>
          {(filters.search || filters.category_id || filters.employment_type || filters.location) && (
            <button
              onClick={() =>
                setFilters({ search: '', category_id: '', location: '', employment_type: '', sort: 'match_desc', page: 1 })
              }
              className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              <Filter className="w-3.5 h-3.5" /> Reset filters
            </button>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadJobs} />}

      {loading ? (
        <LoadingSpinner label="Finding matching jobs..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs match your filters"
          description="Try clearing search terms or broadening the category and location filters."
        />
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div key={job.id} className="card p-5 hover:border-slate-300 transition-colors">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={`/candidate/jobs/${job.id}`}
                      className="text-base font-semibold text-slate-900 hover:text-blue-600"
                    >
                      {job.title}
                    </Link>
                    {job.match_score !== null && job.match_score !== undefined && (
                      <MatchBadge score={job.match_score} />
                    )}
                    {job.has_applied && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-xs font-medium">
                        <CheckCircle2 className="w-3 h-3" /> Applied
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 mt-1">
                    {job.company_name} · {job.location} · {formatLabel(job.employment_type)} · {job.min_experience}–{job.max_experience} yrs · {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}
                  </p>
                  <p className="text-sm text-slate-500 mt-2 line-clamp-2">{job.description}</p>
                  {job.required_skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {job.required_skills.slice(0, 8).map((sk) => {
                        const matched = (job.matched_required_skills || []).includes(sk);
                        return (
                          <SkillTag
                            key={sk}
                            label={sk}
                            variant={matched ? 'matched' : 'neutral'}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => toggleSave(job.id)}
                    className={`p-2 rounded-lg border transition-colors ${
                      job.is_saved
                        ? 'border-blue-300 bg-blue-50 text-blue-700'
                        : 'border-slate-300 text-slate-500 hover:bg-slate-50'
                    }`}
                    title={job.is_saved ? 'Remove from saved' : 'Save job'}
                  >
                    <Bookmark className={`w-4 h-4 ${job.is_saved ? 'fill-blue-600' : ''}`} />
                  </button>
                  <Link to={`/candidate/jobs/${job.id}`} className="btn-primary">
                    View & Compare
                  </Link>
                </div>
              </div>
            </div>
          ))}

          {pagination.total_pages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.total_pages}
              </p>
              <div className="flex gap-2">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Previous
                </button>
                <button
                  disabled={pagination.page >= pagination.total_pages}
                  onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
