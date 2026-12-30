import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Search, Users, Download, X } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  LoadingSpinner,
  ErrorBanner,
  EmptyState,
  MatchBadge,
  StatusBadge,
  SkillTag,
} from '../../components/common/UI';
import MatchBreakdown from '../../components/common/MatchBreakdown';
import { formatDate } from '../../utils/format';

export default function RecruiterApplicantsPage() {
  const { jobId } = useParams();
  const toast = useToast();

  const [job, setJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    min_score: '',
    sort: 'score_desc',
  });

  const [selected, setSelected] = useState(null);
  const [noteInput, setNoteInput] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '' && v !== null)
      );
      const res = await api.get(`/recruiter/jobs/${jobId}/applicants`, { params });
      setJob(res.data.data.job);
      setApplicants(res.data.data.applicants);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [jobId, filters]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const updateStatus = async (applicationId, status, recruiter_notes) => {
    setUpdatingId(applicationId);
    try {
      await api.patch(`/applications/${applicationId}/status`, {
        status,
        recruiter_notes: recruiter_notes !== undefined ? recruiter_notes : undefined,
      });
      toast.success(`Candidate updated to ${status.replace('_', ' ')}.`);
      setApplicants((prev) =>
        prev.map((a) =>
          a.id === applicationId
            ? { ...a, status, recruiter_notes: recruiter_notes !== undefined ? recruiter_notes : a.recruiter_notes }
            : a
        )
      );
      if (selected?.id === applicationId) {
        setSelected((prev) => ({
          ...prev,
          status,
          recruiter_notes: recruiter_notes !== undefined ? recruiter_notes : prev.recruiter_notes,
        }));
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const downloadResume = async (resumeId, filename) => {
    try {
      const res = await api.get(`/resumes/${resumeId}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'resume.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not download resume.'));
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/recruiter/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to manage jobs
      </Link>

      <PageHeader
        title={job ? `Applicants — ${job.title}` : 'Job Applicants'}
        description="Filter candidates by weighted match score, inspect extracted resumes, and update hiring decisions."
      />

      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search candidate..."
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
            className="input-field pl-9"
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
          className="input-field"
        >
          <option value="">All Statuses</option>
          <option value="applied">Applied</option>
          <option value="under_review">Under Review</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="interview">Interview</option>
          <option value="hired">Hired</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          value={filters.min_score}
          onChange={(e) => setFilters((p) => ({ ...p, min_score: e.target.value }))}
          className="input-field"
        >
          <option value="">Any Match Score</option>
          <option value="80">80% and above</option>
          <option value="65">65% and above</option>
          <option value="50">50% and above</option>
          <option value="30">30% and above</option>
        </select>
        <select
          value={filters.sort}
          onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))}
          className="input-field"
        >
          <option value="score_desc">Highest Match First</option>
          <option value="score_asc">Lowest Match First</option>
          <option value="newest">Most Recent First</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading ? (
        <LoadingSpinner label="Loading applicants..." />
      ) : applicants.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching applicants"
          description="No candidates match the current filters or no applications have been submitted yet."
        />
      ) : (
        <div className="space-y-4">
          {applicants.map((app) => (
            <div key={app.id} className="card p-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-base font-semibold text-slate-900">{app.candidate_name}</h3>
                    <MatchBadge score={app.match_score} />
                    <StatusBadge status={app.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {app.candidate_email} · {app.location || 'Location N/A'} · {Number(app.years_of_experience || 0)} yrs exp · Applied {formatDate(app.created_at)}
                  </p>
                  {app.headline && <p className="text-sm text-slate-700 mt-1.5">{app.headline}</p>}
                  {app.candidate_skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {app.candidate_skills.slice(0, 8).map((sk) => {
                        const matched = (app.matched_required_skills || []).includes(sk);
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

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      setSelected(app);
                      setNoteInput(app.recruiter_notes || '');
                    }}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Inspect Profile
                  </button>
                  {app.status !== 'shortlisted' && (
                    <button
                      disabled={updatingId === app.id}
                      onClick={() => updateStatus(app.id, 'shortlisted')}
                      className="inline-flex items-center rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Shortlist
                    </button>
                  )}
                  {app.status !== 'rejected' && (
                    <button
                      disabled={updatingId === app.id}
                      onClick={() => updateStatus(app.id, 'rejected')}
                      className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="w-full max-w-2xl bg-[#EDE4FF] h-full overflow-y-auto shadow-elevated p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">{selected.candidate_name}</h2>
                <p className="text-sm text-slate-600">{selected.candidate_email} · {selected.phone || 'No phone'}</p>
                <div className="flex items-center gap-2 mt-2">
                  <MatchBadge score={selected.match_score} />
                  <StatusBadge status={selected.status} />
                </div>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selected.resume_id && (
              <div className="card p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{selected.resume_filename}</p>
                  <p className="text-xs text-slate-500">
                    Resume quality score: {selected.resume_quality_score || 0}/100
                  </p>
                </div>
                <button
                  onClick={() => downloadResume(selected.resume_id, selected.resume_filename)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </button>
              </div>
            )}

            <MatchBreakdown
              match={{
                overall_score: selected.match_score,
                required_skill_score: selected.required_skill_score,
                preferred_skill_score: selected.preferred_skill_score,
                education_score: selected.education_score,
                experience_score: selected.experience_score,
                matched_required_skills: selected.matched_required_skills,
                missing_required_skills: selected.missing_required_skills,
                matched_preferred_skills: selected.matched_preferred_skills,
                recommended_skills: selected.recommended_skills,
                education_compatibility: selected.education_compatibility,
                education_note: selected.education_note,
                experience_compatibility: selected.experience_compatibility,
                experience_note: selected.experience_note,
              }}
            />

            {selected.cover_letter && (
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-2">Cover Letter</h3>
                <p className="text-sm text-slate-700 whitespace-pre-line">{selected.cover_letter}</p>
              </div>
            )}

            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Update Application Status</h3>
              <div className="flex flex-wrap gap-2">
                {['under_review', 'shortlisted', 'interview', 'hired', 'rejected'].map((st) => (
                  <button
                    key={st}
                    disabled={updatingId === selected.id}
                    onClick={() => updateStatus(selected.id, st, noteInput)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      selected.status === st
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {st.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                  </button>
                ))}
              </div>
              <div>
                <label className="label-text mt-2">Recruiter Notes</label>
                <textarea
                  rows={3}
                  className="input-field"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Optional feedback or interview scheduling notes..."
                />
                <button
                  type="button"
                  disabled={updatingId === selected.id}
                  onClick={() => updateStatus(selected.id, selected.status, noteInput)}
                  className="btn-primary mt-2 text-xs px-3 py-1.5"
                >
                  Save Note
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
