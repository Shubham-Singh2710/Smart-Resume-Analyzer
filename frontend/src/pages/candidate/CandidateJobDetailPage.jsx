import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Briefcase,
  GraduationCap,
  Calendar,
  Bookmark,
  Send,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  LoadingSpinner,
  ErrorBanner,
  SkillTag,
  StatusBadge,
} from '../../components/common/UI';
import MatchBreakdown from '../../components/common/MatchBreakdown';
import { formatDate, formatSalary, formatLabel } from '../../utils/format';

export default function CandidateJobDetailPage() {
  const { id } = useParams();
  const toast = useToast();

  const [detail, setDetail] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [applyOpen, setApplyOpen] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [applying, setApplying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [jobRes, resumeRes] = await Promise.all([
        api.get(`/jobs/${id}`),
        api.get('/resumes'),
      ]);
      setDetail(jobRes.data.data);
      setResumes(resumeRes.data.data);
      const primary = resumeRes.data.data.find((r) => r.is_primary) || resumeRes.data.data[0];
      if (primary) setSelectedResumeId(primary.id);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleSave = async () => {
    try {
      const res = await api.post(`/candidate/saved-jobs/${id}`);
      const isSaved = res.data.data.is_saved;
      setDetail((p) => ({ ...p, is_saved: isSaved }));
      toast.success(isSaved ? 'Job saved.' : 'Removed from saved jobs.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const submitApplication = async (e) => {
    e.preventDefault();
    setApplying(true);
    try {
      const res = await api.post('/applications', {
        job_id: id,
        resume_id: selectedResumeId || undefined,
        cover_letter: coverLetter || undefined,
      });
      setDetail((p) => ({ ...p, application: res.data.data }));
      setApplyOpen(false);
      toast.success('Application submitted successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <LoadingSpinner label="Calculating match breakdown..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!detail) return null;

  const { job, match, is_saved, application } = detail;

  return (
    <div className="space-y-6">
      <Link to="/candidate/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" />
        Back to jobs
      </Link>

      <div className="card p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">{job.title}</h1>
            <p className="text-sm font-medium text-slate-700 mt-1">{job.company_name}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {job.location}</span>
              <span className="inline-flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" /> {formatLabel(job.employment_type)} · {job.min_experience}–{job.max_experience} yrs</span>
              <span className="inline-flex items-center gap-1"><GraduationCap className="w-3.5 h-3.5" /> {job.required_qualification}</span>
              {job.application_deadline && (
                <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Apply by {formatDate(job.application_deadline)}</span>
              )}
            </div>
            <p className="text-sm font-semibold text-slate-800 mt-3">
              Compensation: {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button onClick={toggleSave} className="btn-secondary">
              <Bookmark className={`w-4 h-4 ${is_saved ? 'fill-blue-600 text-blue-600' : ''}`} />
              {is_saved ? 'Saved' : 'Save'}
            </button>
            {application ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
                <CheckCircle2 className="w-4 h-4" />
                Applied
                <StatusBadge status={application.status} />
              </div>
            ) : (
              <button onClick={() => setApplyOpen(true)} className="btn-primary">
                <Send className="w-4 h-4" />
                Apply Now
              </button>
            )}
          </div>
        </div>
      </div>

      {match && <MatchBreakdown match={match} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Job Description</h2>
          <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{job.description}</p>
        </div>

        <div className="card p-6 space-y-5">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
              Required Skills
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(job.required_skills || []).map((sk) => (
                <SkillTag key={sk} label={sk} variant="preferred" />
              ))}
            </div>
          </div>
          {job.preferred_skills?.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                Preferred Skills
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {job.preferred_skills.map((sk) => (
                  <SkillTag key={sk} label={sk} variant="neutral" />
                ))}
              </div>
            </div>
          )}
          {job.company_description && (
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                About {job.company_name}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">{job.company_description}</p>
            </div>
          )}
        </div>
      </div>

      {applyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-elevated p-6">
            <h3 className="text-base font-semibold text-slate-900">Apply for {job.title}</h3>
            <p className="text-xs text-slate-500 mt-1">{job.company_name}</p>

            <form onSubmit={submitApplication} className="mt-5 space-y-4">
              <div>
                <label className="label-text">Select Resume</label>
                {resumes.length > 0 ? (
                  <select
                    value={selectedResumeId}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="input-field"
                  >
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.original_filename} {r.is_primary ? '(Primary)' : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                    No PDF resume uploaded yet. You can still apply using your profile, or{' '}
                    <Link to="/candidate/resumes" className="underline font-medium">upload a resume</Link> first.
                  </p>
                )}
              </div>

              <div>
                <label className="label-text">Cover Letter (optional)</label>
                <textarea
                  rows={4}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Briefly explain why you are a strong fit for this role..."
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button type="button" onClick={() => setApplyOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={applying} className="btn-primary">
                  {applying && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
