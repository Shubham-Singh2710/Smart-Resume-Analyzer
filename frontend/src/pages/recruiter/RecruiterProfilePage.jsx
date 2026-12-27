import { useEffect, useState, useCallback } from 'react';
import { Save, Loader2 } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader, LoadingSpinner, ErrorBanner } from '../../components/common/UI';

export default function RecruiterProfilePage() {
  const { updateUserLocal } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    full_name: '',
    company_name: '',
    company_website: '',
    company_size: '',
    industry: '',
    designation: '',
    phone: '',
    location: '',
    company_description: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/recruiter/profile');
      const { user, profile } = res.data.data;
      setForm({
        full_name: user.full_name || '',
        company_name: profile.company_name || '',
        company_website: profile.company_website || '',
        company_size: profile.company_size || '',
        industry: profile.industry || '',
        designation: profile.designation || '',
        phone: profile.phone || '',
        location: profile.location || '',
        company_description: profile.company_description || '',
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
      await api.put('/recruiter/profile', form);
      updateUserLocal({ full_name: form.full_name });
      toast.success('Recruiter profile saved.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading company profile..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Company Profile"
        description="Maintain accurate company details displayed to candidates alongside your job postings."
      />

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">Your Full Name</label>
            <input
              type="text"
              required
              className="input-field"
              value={form.full_name}
              onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
            />
          </div>
          <div>
            <label className="label-text">Designation</label>
            <input
              type="text"
              className="input-field"
              placeholder="Talent Acquisition Lead"
              value={form.designation}
              onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value }))}
            />
          </div>
          <div>
            <label className="label-text">Company Name *</label>
            <input
              type="text"
              required
              className="input-field"
              value={form.company_name}
              onChange={(e) => setForm((p) => ({ ...p, company_name: e.target.value }))}
            />
          </div>
          <div>
            <label className="label-text">Industry</label>
            <input
              type="text"
              className="input-field"
              placeholder="Information Technology"
              value={form.industry}
              onChange={(e) => setForm((p) => ({ ...p, industry: e.target.value }))}
            />
          </div>
          <div>
            <label className="label-text">Company Size</label>
            <select
              className="input-field"
              value={form.company_size}
              onChange={(e) => setForm((p) => ({ ...p, company_size: e.target.value }))}
            >
              <option value="">Select size</option>
              <option value="1-10">1-10 employees</option>
              <option value="11-50">11-50 employees</option>
              <option value="51-200">51-200 employees</option>
              <option value="201-500">201-500 employees</option>
              <option value="500+">500+ employees</option>
            </select>
          </div>
          <div>
            <label className="label-text">Company Website</label>
            <input
              type="url"
              className="input-field"
              placeholder="https://example.com"
              value={form.company_website}
              onChange={(e) => setForm((p) => ({ ...p, company_website: e.target.value }))}
            />
          </div>
          <div>
            <label className="label-text">Phone</label>
            <input
              type="text"
              className="input-field"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>
          <div>
            <label className="label-text">Headquarters Location</label>
            <input
              type="text"
              className="input-field"
              value={form.location}
              onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Company Description</label>
            <textarea
              rows={4}
              className="input-field"
              value={form.company_description}
              onChange={(e) => setForm((p) => ({ ...p, company_description: e.target.value }))}
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="btn-primary px-6">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Company Profile
          </button>
        </div>
      </form>
    </div>
  );
}
