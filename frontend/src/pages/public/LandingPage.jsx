import { Link } from 'react-router-dom';
import { Target, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRoleHome } from '../../utils/format';

const STEPS = [
  {
    number: '1',
    title: 'Upload your resume',
    description:
      'Share your PDF resume in seconds. Review and fine-tune your skills, education, and work history anytime.',
  },
  {
    number: '2',
    title: 'See clear match scores',
    description:
      'Discover how well your profile fits each opening, including which skills you already have and what to build next.',
  },
  {
    number: '3',
    title: 'Apply and track updates',
    description:
      'Submit applications with one click and receive instant updates as recruiters review and shortlist candidates.',
  },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-h-screen bg-[#F4F8F8] text-[#0F2027]">
      <header className="sticky top-0 z-20 bg-[#F4F8F8]/95 backdrop-blur border-b border-[#DCE5E6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0F5C59] text-white flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-[#0F2027]">SkillMatch Pro</span>
          </Link>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to={getRoleHome(user.role)} className="btn-primary">
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">Sign in</Link>
                <Link to="/register" className="btn-primary">Create free account</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center rounded-full bg-[#F4ECD4] px-3.5 py-1.5 text-xs font-semibold text-[#1F2933] mb-6">
              Smart Resume Analyzer &amp; Job Matching
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#0F2027] leading-[1.12]">
              Find jobs that truly fit your skills — and see why.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#4A5E63] leading-relaxed max-w-xl">
              Upload your resume to get a clear breakdown of your strengths, spot missing skills, and connect with recruiters looking for your exact background.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn-primary px-6 py-3 text-sm font-semibold">
                Create free account
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-sm font-semibold">
                Sign in
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-white border border-[#DCE5E6] rounded-2xl shadow-card p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F5C59]">
                    Sample Match Preview
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#0F2027]">Frontend Developer</h2>
                  <p className="text-sm text-[#607378]">Northstar Digital · Full-time</p>
                </div>
                <div className="rounded-xl bg-[#EAF3F2] px-4 py-2 text-center shrink-0">
                  <p className="text-xl font-bold text-[#0F5C59] leading-none tabular-nums">88%</p>
                  <p className="text-[11px] font-medium text-[#0F5C59] mt-1">Match</p>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-[#4A5E63]">Required skills</span>
                  <span className="font-semibold text-[#0F2027] tabular-nums">54 / 60</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#E6EFEF] overflow-hidden">
                  <div className="h-full rounded-full bg-[#0F5C59]" style={{ width: '90%' }} />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#F4F8F8] border border-[#E5EDED] p-3.5">
                  <p className="text-xs text-[#607378]">Preferred</p>
                  <p className="mt-1 text-sm font-bold text-[#0F2027] tabular-nums">12 / 15</p>
                </div>
                <div className="rounded-xl bg-[#F4F8F8] border border-[#E5EDED] p-3.5">
                  <p className="text-xs text-[#607378]">Education</p>
                  <p className="mt-1 text-sm font-bold text-[#0F2027] tabular-nums">15 / 15</p>
                </div>
                <div className="rounded-xl bg-[#F4F8F8] border border-[#E5EDED] p-3.5">
                  <p className="text-xs text-[#607378]">Experience</p>
                  <p className="mt-1 text-sm font-bold text-[#0F2027] tabular-nums">7 / 10</p>
                </div>
              </div>

              <div className="mt-5">
                <p className="text-xs text-[#607378] mb-2">Matched skills</p>
                <div className="flex flex-wrap gap-2">
                  {['React', 'JavaScript', 'Tailwind CSS', 'HTML & CSS'].map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center rounded-full bg-[#EAF3F2] px-3 py-1 text-xs font-medium text-[#0F5C59]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <p className="text-xs text-[#607378] mb-2">Recommended to add</p>
                <div className="flex flex-wrap gap-2">
                  {['TypeScript', 'Testing'].map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center rounded-full bg-[#F8EDD2] px-3 py-1 text-xs font-medium text-[#5C410A]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white border-t border-[#E2E9EA] py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-[#0F2027]">
              How it works in 3 steps
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#4A5E63]">
              Simple, transparent matching for both job seekers and hiring teams.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((step) => (
              <div
                key={step.number}
                className="rounded-2xl border border-[#E2E9EA] bg-[#F7FAFA] p-7"
              >
                <div className="w-9 h-9 rounded-lg bg-[#F2B23E] text-[#1A1A1A] font-bold text-sm flex items-center justify-center mb-5">
                  {step.number}
                </div>
                <h3 className="text-lg font-bold text-[#0F2027]">{step.title}</h3>
                <p className="mt-2.5 text-sm text-[#4A5E63] leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E2E9EA] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#607378]">
          <p>SkillMatch Pro — Smart Resume Analyzer and Job Matching Platform</p>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-[#0F5C59] font-medium">Sign in</Link>
            <Link to="/register" className="hover:text-[#0F5C59] font-medium">Create account</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
