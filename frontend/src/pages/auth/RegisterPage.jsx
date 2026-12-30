import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Target, Loader2, User, Briefcase, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../api/client';
import { getRoleHome } from '../../utils/format';
import { ErrorBanner } from '../../components/common/UI';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'recruiter' ? 'recruiter' : 'candidate';

  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    role: initialRole,
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
    company_name: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8 || !/(?=.*[A-Za-z])(?=.*\d)/.test(form.password)) {
      setError('Password must be at least 8 characters and include both a letter and a number.');
      return;
    }
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        role: form.role,
      };
      if (form.role === 'recruiter') {
        payload.company_name = form.company_name;
      }
      const user = await register(payload);
      toast.success('Account created successfully.');
      navigate(getRoleHome(user.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8F8] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-[460px]">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-lg bg-[#0F5C59] text-white flex items-center justify-center">
            <Target className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-[#0F2027]">SkillMatch Pro</span>
        </Link>
        <h1 className="text-center text-2xl font-bold text-[#0F2027]">Create your account</h1>
        <p className="mt-1.5 text-center text-sm text-[#607378]">
          Choose Candidate or Recruiter to get started
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-[460px]">
        <div className="bg-white border border-[#DCE5E6] rounded-2xl shadow-card px-8 py-8">
          <div className="grid grid-cols-2 gap-3 mb-5">
            {[
              { value: 'candidate', label: 'Candidate', icon: User },
              { value: 'recruiter', label: 'Recruiter', icon: Briefcase },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = form.role === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, role: opt.value }))}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'border-[#0F5C59] bg-[#EAF3F2] text-[#0F5C59]'
                      : 'border-[#DCE5E6] bg-white text-[#4A5E63] hover:bg-[#F4F8F8]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          {error && (
            <div className="mb-4">
              <ErrorBanner message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="full_name" className="label-text">Full name</label>
              <input
                id="full_name"
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                placeholder="Shubham Singh"
                className="input-field"
              />
            </div>

            {form.role === 'recruiter' && (
              <div>
                <label htmlFor="company_name" className="label-text">Company name</label>
                <input
                  id="company_name"
                  type="text"
                  required
                  value={form.company_name}
                  onChange={(e) => setForm((p) => ({ ...p, company_name: e.target.value }))}
                  placeholder="Northstar Cloud Technologies"
                  className="input-field"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="label-text">Email address</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="you@example.com"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="password" className="label-text">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Min 8 chars, include a letter & number"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Use at least 8 characters with at least one letter and one number.
              </p>
            </div>

            <div>
              <label htmlFor="confirm_password" className="label-text">Confirm password</label>
              <input
                id="confirm_password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={form.confirm_password}
                onChange={(e) => setForm((p) => ({ ...p, confirm_password: e.target.value }))}
                placeholder="Re-enter password"
                className="input-field"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create {form.role} account
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#4A5E63]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#0F5C59] hover:text-[#0B4A47]">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
