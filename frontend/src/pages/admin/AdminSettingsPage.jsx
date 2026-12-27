import { useEffect, useState, useCallback } from 'react';
import { Save, Loader2 } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { PageHeader, LoadingSpinner, ErrorBanner } from '../../components/common/UI';

export default function AdminSettingsPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    platform_name: 'SkillMatch Pro',
    max_resume_size_mb: 5,
    auto_notify_match_threshold: 65,
    allow_candidate_registration: true,
    allow_recruiter_registration: true,
    matching_weights: {
      required_skills: 60,
      preferred_skills: 15,
      education: 15,
      experience: 10,
    },
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/settings');
      const map = Object.fromEntries(res.data.data.map((s) => [s.setting_key, s.setting_value]));
      setForm((prev) => ({
        platform_name: map.platform_name ?? prev.platform_name,
        max_resume_size_mb: Number(map.max_resume_size_mb ?? prev.max_resume_size_mb),
        auto_notify_match_threshold: Number(map.auto_notify_match_threshold ?? prev.auto_notify_match_threshold),
        allow_candidate_registration: map.allow_candidate_registration ?? prev.allow_candidate_registration,
        allow_recruiter_registration: map.allow_recruiter_registration ?? prev.allow_recruiter_registration,
        matching_weights: map.matching_weights ?? prev.matching_weights,
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const weightTotal =
    Number(form.matching_weights.required_skills || 0) +
    Number(form.matching_weights.preferred_skills || 0) +
    Number(form.matching_weights.education || 0) +
    Number(form.matching_weights.experience || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (weightTotal !== 100) {
      toast.error('Matching weights must sum to exactly 100%.');
      return;
    }
    setSaving(true);
    try {
      await api.put('/admin/settings', {
        settings: {
          platform_name: form.platform_name,
          max_resume_size_mb: Number(form.max_resume_size_mb),
          auto_notify_match_threshold: Number(form.auto_notify_match_threshold),
          allow_candidate_registration: Boolean(form.allow_candidate_registration),
          allow_recruiter_registration: Boolean(form.allow_recruiter_registration),
          matching_weights: {
            required_skills: Number(form.matching_weights.required_skills),
            preferred_skills: Number(form.matching_weights.preferred_skills),
            education: Number(form.matching_weights.education),
            experience: Number(form.matching_weights.experience),
          },
        },
      });
      toast.success('Platform settings saved successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading settings..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Platform Settings"
        description="Configure matching weights, registration policies, and notification thresholds."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">General Configuration</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label-text">Platform Name</label>
              <input
                type="text"
                className="input-field"
                value={form.platform_name}
                onChange={(e) => setForm((p) => ({ ...p, platform_name: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Max Resume File Size (MB)</label>
              <input
                type="number"
                min="1"
                max="20"
                className="input-field"
                value={form.max_resume_size_mb}
                onChange={(e) => setForm((p) => ({ ...p, max_resume_size_mb: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Job Match Notification Threshold (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                className="input-field"
                value={form.auto_notify_match_threshold}
                onChange={(e) =>
                  setForm((p) => ({ ...p, auto_notify_match_threshold: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.allow_candidate_registration}
                onChange={(e) =>
                  setForm((p) => ({ ...p, allow_candidate_registration: e.target.checked }))
                }
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Allow public candidate registration
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.allow_recruiter_registration}
                onChange={(e) =>
                  setForm((p) => ({ ...p, allow_recruiter_registration: e.target.checked }))
                }
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Allow public recruiter registration
            </label>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Weighted Matching Engine</h2>
              <p className="text-xs text-slate-500 mt-0.5">All four weights must sum to exactly 100%.</p>
            </div>
            <span
              className={`text-sm font-semibold tabular-nums ${
                weightTotal === 100 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              Total: {weightTotal}%
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { key: 'required_skills', label: 'Required Skills Weight (%)' },
              { key: 'preferred_skills', label: 'Preferred Skills Weight (%)' },
              { key: 'education', label: 'Education Compatibility Weight (%)' },
              { key: 'experience', label: 'Experience Alignment Weight (%)' },
            ].map((item) => (
              <div key={item.key}>
                <label className="label-text">{item.label}</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="input-field"
                  value={form.matching_weights[item.key]}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      matching_weights: {
                        ...p.matching_weights,
                        [item.key]: Number(e.target.value),
                      },
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving || weightTotal !== 100} className="btn-primary px-6">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
