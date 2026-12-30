import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Target, Loader2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../api/client';
import { getRoleHome } from '../../utils/format';
import { ErrorBanner } from '../../components/common/UI';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.full_name}.`);
      const roleHome = getRoleHome(user.role);
      const fromPath = location.state?.from?.pathname;
      const target = fromPath && fromPath.startsWith(`/${user.role}/`) ? fromPath : roleHome;
      navigate(target, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8F8] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-[460px]">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-lg bg-[#0F5C59] text-white flex items-center justify-center">
            <Target className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-[#0F2027]">SkillMatch Pro</span>
        </Link>

        <div className="bg-white border border-[#DCE5E6] rounded-2xl shadow-card px-8 py-9">
          {isAdminLogin && (
            <div className="mb-5 flex items-center justify-center gap-1.5 rounded-full bg-[#EAF3F2] px-3 py-1.5 text-xs font-semibold text-[#0F5C59] w-fit mx-auto">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Login
            </div>
          )}

          {error && (
            <div className="mb-4">
              <ErrorBanner message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="label-text">Email address</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isAdminLogin ? 'admin@srimt.edu.in' : 'you@example.com'}
                className="input-field py-3"
              />
            </div>

            <div>
              <label htmlFor="password" className="label-text">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-field py-3 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A9EA1] hover:text-[#0F2027]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-3 text-sm font-semibold"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isAdminLogin ? 'Sign in as Admin' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#4A5E63]">
            New to SkillMatch Pro?{' '}
            <Link to="/register" className="font-semibold text-[#0F5C59] hover:text-[#0B4A47]">
              Create an account
            </Link>
          </p>

          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={() => {
                setIsAdminLogin((prev) => !prev);
                setError('');
              }}
              className="text-xs font-medium text-[#607378] hover:text-[#0F5C59] transition-colors"
            >
              {isAdminLogin ? 'Back to User Login' : 'Admin Login'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
