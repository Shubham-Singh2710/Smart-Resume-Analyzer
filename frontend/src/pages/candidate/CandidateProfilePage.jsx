import { useEffect, useState, useCallback } from 'react';
import { Save, Loader2, Plus, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader, LoadingSpinner, ErrorBanner, ProgressBar } from '../../components/common/UI';
import SkillInput from '../../components/common/SkillInput';

export default function CandidateProfilePage() {
  const { updateUserLocal } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [completeness, setCompleteness] = useState(0);

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    location: '',
    headline: '',
    summary: '',
    highest_education: '',
    degree_level: 'bachelors',
    institution: '',
    graduation_year: '',
    years_of_experience: 0,
    linkedin_url: '',
    github_url: '',
    portfolio_url: '',
    skills: [],
    education: [],
    work_experience: [],
    certifications_text: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/candidate/profile');
      const { user, profile, skills } = res.data.data;
      setCompleteness(profile.profile_completeness || 0);
      setForm({
        full_name: user.full_name || '',
        phone: profile.phone || '',
        location: profile.location || '',
        headline: profile.headline || '',
        summary: profile.summary || '',
        highest_education: profile.highest_education || '',
        degree_level: profile.degree_level || 'bachelors',
        institution: profile.institution || '',
        graduation_year: profile.graduation_year || '',
        years_of_experience: Number(profile.years_of_experience || 0),
        linkedin_url: profile.linkedin_url || '',
        github_url: profile.github_url || '',
        portfolio_url: profile.portfolio_url || '',
        skills: skills.map((s) => s.name),
        education: Array.isArray(profile.education) ? profile.education : [],
        work_experience: Array.isArray(profile.work_experience) ? profile.work_experience : [],
        certifications_text: Array.isArray(profile.certifications)
          ? profile.certifications.join('\n')
          : '',
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name,
        phone: form.phone,
        location: form.location,
        headline: form.headline,
        summary: form.summary,
        highest_education: form.highest_education,
        degree_level: form.degree_level,
        institution: form.institution,
        graduation_year: form.graduation_year ? Number(form.graduation_year) : undefined,
        years_of_experience: Number(form.years_of_experience || 0),
        linkedin_url: form.linkedin_url,
        github_url: form.github_url,
        portfolio_url: form.portfolio_url,
        skills: form.skills,
        education: form.education,
        work_experience: form.work_experience,
        certifications: form.certifications_text
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await api.put('/candidate/profile', payload);
      setCompleteness(res.data.data.profile.profile_completeness || 0);
      updateUserLocal({ full_name: form.full_name });
      toast.success('Profile updated and job match scores recalculated.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading profile..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Skills"
        description="Keep your profile accurate so job match scores reflect your latest skills and experience."
      />

      <div className="card p-5">
        <ProgressBar label="Profile Completeness" value={completeness} tone={completeness >= 75 ? 'emerald' : 'blue'} />
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Personal & Professional Summary</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Full Name</label>
              <input
                type="text"
                required
                className="input-field"
                value={form.full_name}
                onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Phone Number</label>
              <input
                type="text"
                className="input-field"
                placeholder="+91 9876543210"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Location</label>
              <input
                type="text"
                className="input-field"
                placeholder="Lucknow, India"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Total Experience (years)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="50"
                className="input-field"
                value={form.years_of_experience}
                onChange={(e) => setForm((p) => ({ ...p, years_of_experience: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Professional Headline</label>
              <input
                type="text"
                className="input-field"
                placeholder="Full Stack Developer | React, Node.js, PostgreSQL"
                value={form.headline}
                onChange={(e) => setForm((p) => ({ ...p, headline: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Professional Summary</label>
              <textarea
                rows={4}
                className="input-field"
                value={form.summary}
                onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Skills</h2>
          <p className="text-xs text-slate-500">
            Skills are normalized automatically (e.g., JS and JavaScript map to the same skill).
          </p>
          <SkillInput
            skills={form.skills}
            onChange={(skills) => setForm((p) => ({ ...p, skills }))}
          />
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Education</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Highest Degree / Qualification</label>
              <input
                type="text"
                className="input-field"
                placeholder="B.Tech in Computer Science & Engineering"
                value={form.highest_education}
                onChange={(e) => setForm((p) => ({ ...p, highest_education: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Degree Level</label>
              <select
                className="input-field"
                value={form.degree_level}
                onChange={(e) => setForm((p) => ({ ...p, degree_level: e.target.value }))}
              >
                <option value="high_school">High School / 12th</option>
                <option value="diploma">Diploma</option>
                <option value="associates">Associate Degree</option>
                <option value="bachelors">Bachelor&apos;s Degree</option>
                <option value="masters">Master&apos;s Degree</option>
                <option value="phd">Ph.D. / Doctorate</option>
              </select>
            </div>
            <div>
              <label className="label-text">Institution</label>
              <input
                type="text"
                className="input-field"
                placeholder="SRIMT Lucknow"
                value={form.institution}
                onChange={(e) => setForm((p) => ({ ...p, institution: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Graduation Year</label>
              <input
                type="number"
                min="1950"
                max="2040"
                className="input-field"
                placeholder="2026"
                value={form.graduation_year}
                onChange={(e) => setForm((p) => ({ ...p, graduation_year: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Work Experience</h2>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  work_experience: [
                    ...p.work_experience,
                    { title: '', company: '', duration: '', description: '' },
                  ],
                }))
              }
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Add Experience
            </button>
          </div>
          {form.work_experience.length === 0 ? (
            <p className="text-sm text-slate-400">No work experience entries added yet.</p>
          ) : (
            <div className="space-y-4">
              {form.work_experience.map((exp, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-slate-600">Experience #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          work_experience: p.work_experience.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      placeholder="Role / Title"
                      className="input-field"
                      value={exp.title || ''}
                      onChange={(e) => {
                        const next = [...form.work_experience];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setForm((p) => ({ ...p, work_experience: next }));
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Company"
                      className="input-field"
                      value={exp.company || ''}
                      onChange={(e) => {
                        const next = [...form.work_experience];
                        next[idx] = { ...next[idx], company: e.target.value };
                        setForm((p) => ({ ...p, work_experience: next }));
                      }}
                    />
                    <input
                      type="text"
                      placeholder="e.g. Jan 2024 - Present"
                      className="input-field"
                      value={exp.duration || ''}
                      onChange={(e) => {
                        const next = [...form.work_experience];
                        next[idx] = { ...next[idx], duration: e.target.value };
                        setForm((p) => ({ ...p, work_experience: next }));
                      }}
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Key responsibilities and measurable achievements..."
                    className="input-field"
                    value={exp.description || ''}
                    onChange={(e) => {
                      const next = [...form.work_experience];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setForm((p) => ({ ...p, work_experience: next }));
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Certifications & Links</h2>
          <div>
            <label className="label-text">Certifications (one per line)</label>
            <textarea
              rows={3}
              className="input-field"
              value={form.certifications_text}
              onChange={(e) => setForm((p) => ({ ...p, certifications_text: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">LinkedIn URL</label>
              <input
                type="url"
                placeholder="https://linkedin.com/in/..."
                className="input-field"
                value={form.linkedin_url}
                onChange={(e) => setForm((p) => ({ ...p, linkedin_url: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">GitHub URL</label>
              <input
                type="url"
                placeholder="https://github.com/..."
                className="input-field"
                value={form.github_url}
                onChange={(e) => setForm((p) => ({ ...p, github_url: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Portfolio URL</label>
              <input
                type="url"
                placeholder="https://..."
                className="input-field"
                value={form.portfolio_url}
                onChange={(e) => setForm((p) => ({ ...p, portfolio_url: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary px-6 py-2.5">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
}
