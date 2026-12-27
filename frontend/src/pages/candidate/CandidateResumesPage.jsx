import { useEffect, useState, useCallback, useRef } from 'react';
import {
  Upload,
  FileText,
  Download,
  Trash2,
  Star,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Loader2,
  Save,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  LoadingSpinner,
  ErrorBanner,
  EmptyState,
  SkillTag,
  ProgressBar,
  ConfirmDialog,
} from '../../components/common/UI';
import SkillInput from '../../components/common/SkillInput';
import { formatDate, formatFileSize } from '../../utils/format';

export default function CandidateResumesPage() {
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [resumes, setResumes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadResumes = useCallback(async (preferredId = null) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/resumes');
      const list = res.data.data;
      setResumes(list);
      if (preferredId && list.some((r) => r.id === preferredId)) {
        setSelectedId(preferredId);
      } else if (list.length > 0) {
        setSelectedId((prev) => (prev && list.some((r) => r.id === prev) ? prev : list[0].id));
      } else {
        setSelectedId(null);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  const selected = resumes.find((r) => r.id === selectedId) || null;

  const handleUpload = async (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please upload a PDF file (.pdf only).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be 5 MB or less.');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('resume', file);
    try {
      const res = await api.post('/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Resume uploaded and analyzed successfully.');
      await loadResumes(res.data.data.resume.id);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Resume upload failed.'));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const startEdit = () => {
    if (!selected) return;
    setEditForm({
      extracted_name: selected.extracted_name || '',
      extracted_email: selected.extracted_email || '',
      extracted_phone: selected.extracted_phone || '',
      estimated_experience_years: Number(selected.estimated_experience_years || 0),
      extracted_skills: Array.isArray(selected.extracted_skills) ? [...selected.extracted_skills] : [],
      extracted_certifications: Array.isArray(selected.extracted_certifications)
        ? selected.extracted_certifications.join('\n')
        : '',
    });
    setEditing(true);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const payload = {
        extracted_name: editForm.extracted_name || null,
        extracted_email: editForm.extracted_email || null,
        extracted_phone: editForm.extracted_phone || null,
        estimated_experience_years: Number(editForm.estimated_experience_years || 0),
        extracted_skills: editForm.extracted_skills,
        extracted_certifications: editForm.extracted_certifications
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      await api.put(`/resumes/${selected.id}`, payload);
      toast.success('Extracted resume details updated and matches refreshed.');
      setEditing(false);
      await loadResumes(selected.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSetPrimary = async (id) => {
    try {
      await api.patch(`/resumes/${id}/primary`);
      toast.success('Primary resume updated.');
      await loadResumes(id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDownload = async (resume) => {
    try {
      const res = await api.get(`/resumes/${resume.id}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = resume.original_filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to download resume.'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/resumes/${deleteTarget.id}`);
      toast.success('Resume deleted.');
      setDeleteTarget(null);
      await loadResumes();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resumes & Analysis"
        description="Upload PDF resumes to extract skills, education, and work experience, then review your quality report."
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const file = e.dataTransfer.files?.[0];
          handleUpload(file);
        }}
        className={`card p-8 border-2 border-dashed text-center transition-colors ${
          dragActive ? 'border-blue-500 bg-blue-50/60' : 'border-slate-300 bg-white'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => handleUpload(e.target.files?.[0])}
        />
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
          {uploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
        </div>
        <h3 className="text-sm font-semibold text-slate-900">
          {uploading ? 'Parsing and analyzing PDF resume...' : 'Upload a PDF resume'}
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Drag and drop your PDF file here, or click to browse (PDF only, max 5 MB).
        </p>
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="btn-primary mt-4"
        >
          Choose PDF File
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadResumes} />}

      {loading ? (
        <LoadingSpinner label="Loading uploaded resumes..." />
      ) : resumes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No resumes uploaded yet"
          description="Upload your first PDF resume above to see extracted skills, education, work experience, and improvement recommendations."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Your Resumes ({resumes.length})
            </h2>
            {resumes.map((r) => {
              const active = r.id === selectedId;
              return (
                <button
                  key={r.id}
                  onClick={() => {
                    setSelectedId(r.id);
                    setEditing(false);
                  }}
                  className={`w-full text-left card p-4 transition-all ${
                    active ? 'border-blue-600 ring-1 ring-blue-600' : 'hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {r.original_filename}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatFileSize(r.file_size_bytes)} · {r.page_count} page{r.page_count > 1 ? 's' : ''} · {formatDate(r.created_at)}
                      </p>
                    </div>
                    {r.is_primary && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 text-[11px] font-medium shrink-0">
                        <Star className="w-3 h-3 fill-blue-600" /> Primary
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-slate-600">{r.total_skills_identified || 0} skills found</span>
                    <span className="font-semibold text-emerald-700">Score: {r.quality_score || 0}/100</span>
                  </div>
                </button>
              );
            })}
          </div>

          {selected && (
            <div className="lg:col-span-2 space-y-5">
              <div className="card p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-slate-900 truncate">
                      {selected.original_filename}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Uploaded {formatDate(selected.created_at)} · {selected.word_count || 0} words extracted
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!selected.is_primary && (
                      <button onClick={() => handleSetPrimary(selected.id)} className="btn-secondary px-3 py-1.5 text-xs">
                        <Star className="w-3.5 h-3.5" /> Set Primary
                      </button>
                    )}
                    <button onClick={startEdit} className="btn-secondary px-3 py-1.5 text-xs">
                      <Edit3 className="w-3.5 h-3.5" /> Edit Details
                    </button>
                    <button onClick={() => handleDownload(selected)} className="btn-secondary px-3 py-1.5 text-xs">
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                    <button
                      onClick={() => setDeleteTarget(selected)}
                      className="p-1.5 rounded-lg border border-slate-300 text-slate-500 hover:text-rose-600 hover:border-rose-300"
                      aria-label="Delete resume"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Quality Score</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                      {selected.quality_score || 0}<span className="text-sm font-normal text-slate-500">/100</span>
                    </p>
                    <div className="mt-2">
                      <ProgressBar value={selected.quality_score || 0} showPercent={false} tone="emerald" />
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Technical Skill Coverage</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                      {selected.technical_skill_coverage || 0}%
                    </p>
                    <div className="mt-2">
                      <ProgressBar value={selected.technical_skill_coverage || 0} showPercent={false} tone="blue" />
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Profile Completeness</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                      {selected.profile_completeness || 0}%
                    </p>
                    <div className="mt-2">
                      <ProgressBar value={selected.profile_completeness || 0} showPercent={false} tone="amber" />
                    </div>
                  </div>
                </div>

                {editing ? (
                  <form onSubmit={saveEdit} className="mt-6 pt-5 border-t border-slate-100 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900">Edit Extracted Details</h3>
                      <button type="button" onClick={() => setEditing(false)} className="text-slate-400 hover:text-slate-600">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="label-text">Extracted Name</label>
                        <input
                          type="text"
                          className="input-field"
                          value={editForm.extracted_name}
                          onChange={(e) => setEditForm((p) => ({ ...p, extracted_name: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="label-text">Extracted Email</label>
                        <input
                          type="email"
                          className="input-field"
                          value={editForm.extracted_email}
                          onChange={(e) => setEditForm((p) => ({ ...p, extracted_email: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="label-text">Extracted Phone</label>
                        <input
                          type="text"
                          className="input-field"
                          value={editForm.extracted_phone}
                          onChange={(e) => setEditForm((p) => ({ ...p, extracted_phone: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="label-text">Estimated Experience (years)</label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="50"
                          className="input-field"
                          value={editForm.estimated_experience_years}
                          onChange={(e) =>
                            setEditForm((p) => ({ ...p, estimated_experience_years: e.target.value }))
                          }
                        />
                      </div>
                    </div>
                    <div>
                      <label className="label-text">Extracted Skills</label>
                      <SkillInput
                        skills={editForm.extracted_skills}
                        onChange={(skills) => setEditForm((p) => ({ ...p, extracted_skills: skills }))}
                      />
                    </div>
                    <div>
                      <label className="label-text">Certifications (one per line)</label>
                      <textarea
                        rows={3}
                        className="input-field"
                        value={editForm.extracted_certifications}
                        onChange={(e) =>
                          setEditForm((p) => ({ ...p, extracted_certifications: e.target.value }))
                        }
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setEditing(false)} className="btn-secondary">
                        Cancel
                      </button>
                      <button type="submit" disabled={saving} className="btn-primary">
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save & Re-analyze
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-6 pt-5 border-t border-slate-100 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-slate-500">Candidate Name</p>
                        <p className="font-medium text-slate-900 mt-0.5">{selected.extracted_name || 'Not detected'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Email</p>
                        <p className="font-medium text-slate-900 mt-0.5 truncate">{selected.extracted_email || 'Not detected'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Phone</p>
                        <p className="font-medium text-slate-900 mt-0.5">{selected.extracted_phone || 'Not detected'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Estimated Experience</p>
                        <p className="font-medium text-slate-900 mt-0.5">{Number(selected.estimated_experience_years || 0)} yrs</p>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                        Identified Skills ({selected.extracted_skills?.length || 0})
                      </h3>
                      {selected.extracted_skills?.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {selected.extracted_skills.map((s) => (
                            <SkillTag key={s} label={s} variant="preferred" />
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">No skills detected automatically. Use Edit Details to add them.</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                          Education
                        </h3>
                        {selected.extracted_education?.length > 0 ? (
                          <ul className="space-y-2 text-sm">
                            {selected.extracted_education.map((edu, i) => (
                              <li key={i} className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                                <p className="font-medium text-slate-900">{edu.degree || 'Qualification'}</p>
                                {edu.institution && <p className="text-xs text-slate-600 mt-0.5">{edu.institution}</p>}
                                {edu.year && <p className="text-xs text-slate-400 mt-0.5">{edu.year}</p>}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-400">Not detected in resume.</p>
                        )}
                      </div>

                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                          Work Experience
                        </h3>
                        {selected.extracted_experience?.length > 0 ? (
                          <ul className="space-y-2 text-sm">
                            {selected.extracted_experience.map((exp, i) => (
                              <li key={i} className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                                <p className="font-medium text-slate-900">{exp.title || 'Role'}</p>
                                <p className="text-xs text-slate-600 mt-0.5">
                                  {[exp.company, exp.duration].filter(Boolean).join(' · ') || 'Details extracted'}
                                </p>
                                {exp.description && (
                                  <p className="text-xs text-slate-500 mt-1 line-clamp-3">{exp.description}</p>
                                )}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-400">Not detected in resume.</p>
                        )}
                      </div>
                    </div>

                    {selected.extracted_certifications?.length > 0 && (
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                          Certifications
                        </h3>
                        <ul className="space-y-1 text-sm text-slate-700 list-disc list-inside">
                          {selected.extracted_certifications.map((cert, i) => (
                            <li key={i}>{cert}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="card p-5">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-3">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    Missing Sections
                  </h3>
                  {selected.missing_sections?.length > 0 ? (
                    <ul className="space-y-2">
                      {selected.missing_sections.map((sec) => (
                        <li key={sec} className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                          {sec}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-emerald-700 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      All key resume sections are present.
                    </p>
                  )}
                </div>

                <div className="card p-5">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">Suggested Improvements</h3>
                  {selected.suggested_improvements?.length > 0 ? (
                    <ul className="space-y-2 text-sm text-slate-700">
                      {selected.suggested_improvements.map((tip, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-emerald-700">Your resume structure looks solid.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete resume?"
        description={`This will permanently remove "${deleteTarget?.original_filename}" and its analysis report.`}
        confirmLabel="Delete Resume"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
