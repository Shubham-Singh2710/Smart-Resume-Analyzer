import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { PageHeader, LoadingSpinner, ErrorBanner } from '../../components/common/UI';
import SkillInput from '../../components/common/SkillInput';

export default function RecruiterJobFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    company_name: '',
    category_id: '',
    description: '',
    required_qualification: 'B.Tech / B.E. in Computer Science or equivalent',
    required_degree_level: 'bachelors',
    min_experience: 0,
    max_experience: 3,
    location: '',
    employment_type: 'full-time',
    salary_min: '',
    salary_max: '',
    salary_currency: 'INR',
    application_deadline: '',
    status: 'published',
    required_skills: [],
    preferred_skills: [],
  });

  useEffect(() => {
    const loadInit = async () => {
      setLoading(true);
      try {
        const [catRes, recRes] = await Promise.all([
          api.get('/jobs/categories'),
          api.get('/recruiter/profile'),
        ]);
        setCategories(catRes.data.data);

        if (isEdit) {
          const jobRes = await api.get(`/jobs/${id}`);
          const j = jobRes.data.data.job;
          setForm({
            title: j.title || '',
            company_name: j.company_name || '',
            category_id: j.category_id || '',
            description: j.description || '',
            required_qualification: j.required_qualification || '',
            required_degree_level: j.required_degree_level || 'bachelors',
            min_experience: Number(j.min_experience || 0),
            max_experience: Number(j.max_experience || 0),
            location: j.location || '',
            employment_type: j.employment_type || 'full-time',
            salary_min: j.salary_min || '',
            salary_max: j.salary_max || '',
            salary_currency: j.salary_currency || 'INR',
            application_deadline: j.application_deadline
              ? String(j.application_deadline).slice(0, 10)
              : '',
            status: j.status || 'draft',
            required_skills: j.required_skills || [],
            preferred_skills: j.preferred_skills || [],
          });
        } else if (recRes.data.data.profile?.company_name) {
          setForm((p) => ({ ...p, company_name: recRes.data.data.profile.company_name }));
        }
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadInit();
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.required_skills.length === 0) {
      setError('Please add at least one required technical skill.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        min_experience: Number(form.min_experience),
        max_experience: Number(form.max_experience),
        salary_min: form.salary_min ? Number(form.salary_min) : undefined,
        salary_max: form.salary_max ? Number(form.salary_max) : undefined,
        category_id: form.category_id || undefined,
        application_deadline: form.application_deadline || undefined,
      };
      if (isEdit) {
        await api.put(`/jobs/${id}`, payload);
        toast.success('Job updated and candidate matches recalculated.');
      } else {
        await api.post('/jobs', payload);
        toast.success(
          form.status === 'published'
            ? 'Job published and matching candidates notified.'
            : 'Job saved as draft.'
        );
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Preparing job form..." />;

  return (
    <div className="space-y-6 max-w-4xl">
      <Link to="/recruiter/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to manage jobs
      </Link>

      <PageHeader
        title={isEdit ? 'Edit Job Posting' : 'Post a New Job'}
        description="Define clear technical skills, qualifications, and experience criteria for accurate matching."
      />

      {error && <ErrorBanner message={error} />}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Role Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label-text">Job Title *</label>
              <input
                type="text"
                required
                className="input-field"
                placeholder="e.g. Full Stack Developer (React & Node.js)"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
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
              <label className="label-text">Category</label>
              <select
                className="input-field"
                value={form.category_id}
                onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Location *</label>
              <input
                type="text"
                required
                className="input-field"
                placeholder="e.g. Bengaluru, India (Hybrid)"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Employment Type *</label>
              <select
                className="input-field"
                value={form.employment_type}
                onChange={(e) => setForm((p) => ({ ...p, employment_type: e.target.value }))}
              >
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="internship">Internship</option>
                <option value="contract">Contract</option>
                <option value="remote">Remote</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Job Description *</label>
              <textarea
                rows={6}
                required
                minLength={20}
                className="input-field"
                placeholder="Describe responsibilities, technical stack, team collaboration, and impact..."
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="card p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900">Skills & Matching Criteria</h2>
          <div>
            <label className="label-text">Required Skills * (60% matching weight)</label>
            <SkillInput
              skills={form.required_skills}
              onChange={(skills) => setForm((p) => ({ ...p, required_skills: skills }))}
              placeholder="Add required skill and press Enter (e.g. Node.js, PostgreSQL)"
            />
          </div>
          <div>
            <label className="label-text">Preferred Skills (15% matching weight)</label>
            <SkillInput
              skills={form.preferred_skills}
              onChange={(skills) => setForm((p) => ({ ...p, preferred_skills: skills }))}
              placeholder="Add preferred/bonus skill and press Enter (e.g. Docker, TypeScript)"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="label-text">Required Qualification *</label>
              <input
                type="text"
                required
                className="input-field"
                value={form.required_qualification}
                onChange={(e) => setForm((p) => ({ ...p, required_qualification: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Minimum Degree Level</label>
              <select
                className="input-field"
                value={form.required_degree_level}
                onChange={(e) => setForm((p) => ({ ...p, required_degree_level: e.target.value }))}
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
              <label className="label-text">Minimum Experience (years) *</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="40"
                required
                className="input-field"
                value={form.min_experience}
                onChange={(e) => setForm((p) => ({ ...p, min_experience: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Maximum Experience (years) *</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="40"
                required
                className="input-field"
                value={form.max_experience}
                onChange={(e) => setForm((p) => ({ ...p, max_experience: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Compensation & Publishing</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label-text">Currency</label>
              <select
                className="input-field"
                value={form.salary_currency}
                onChange={(e) => setForm((p) => ({ ...p, salary_currency: e.target.value }))}
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
            <div>
              <label className="label-text">Min Salary / yr</label>
              <input
                type="number"
                min="0"
                className="input-field"
                placeholder="600000"
                value={form.salary_min}
                onChange={(e) => setForm((p) => ({ ...p, salary_min: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Max Salary / yr</label>
              <input
                type="number"
                min="0"
                className="input-field"
                placeholder="1200000"
                value={form.salary_max}
                onChange={(e) => setForm((p) => ({ ...p, salary_max: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Application Deadline</label>
              <input
                type="date"
                className="input-field"
                value={form.application_deadline}
                onChange={(e) => setForm((p) => ({ ...p, application_deadline: e.target.value }))}
              />
            </div>
          </div>

          <div className="pt-2">
            <label className="label-text">Job Status</label>
            <select
              className="input-field sm:w-56"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="published">Published (Visible to candidates)</option>
              <option value="draft">Draft (Save for later)</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link to="/recruiter/jobs" className="btn-secondary">Cancel</Link>
          <button type="submit" disabled={saving} className="btn-primary px-6">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isEdit ? 'Update Job' : form.status === 'published' ? 'Publish Job' : 'Save Draft'}
          </button>
        </div>
      </form>
    </div>
  );
}
