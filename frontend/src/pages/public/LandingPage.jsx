import { Link } from 'react-router-dom';
import {
  FileText,
  Target,
  BarChart3,
  ShieldCheck,
  Bell,
  Users,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRoleHome } from '../../utils/format';

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">SkillMatch Pro</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900">Features</a>
            <a href="#scoring" className="hover:text-slate-900">Matching Model</a>
            <a href="#roles" className="hover:text-slate-900">For Teams</a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to={getRoleHome(user.role)} className="btn-primary">
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">Sign in</Link>
                <Link to="/register" className="btn-primary">Get started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16 lg:pt-24 lg:pb-20">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 mb-6">
            SRIMT Project Assignment · Shubham Singh
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
            Smart Resume Analyzer and Job Matching Platform
          </h1>
          <p className="mt-5 text-lg text-slate-600 leading-relaxed max-w-2xl">
            Extract structured insights from PDF resumes, compare candidate profiles against job requirements using weighted scoring, and manage hiring workflows in real time.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/register" className="btn-primary px-5 py-2.5 text-sm">
              Create candidate account
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/register?role=recruiter" className="btn-secondary px-5 py-2.5 text-sm">
              Post jobs as recruiter
            </Link>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-slate-200 pt-10">
          <div>
            <p className="text-3xl font-bold text-slate-900 tabular-nums">60 / 15 / 15 / 10</p>
            <p className="text-sm text-slate-600 mt-1">
              Transparent weighted scoring across required skills, preferred skills, education, and experience.
            </p>
          </div>
          <div>
            <p className="text-3xl font-bold text-slate-900">PDF Parsing</p>
            <p className="text-sm text-slate-600 mt-1">
              Server-validated PDF extraction capturing skills, education, work history, and contact details without fabricating data.
            </p>
          </div>
          <div>
            <p className="text-3xl font-bold text-slate-900">Real-Time Alerts</p>
            <p className="text-sm text-slate-600 mt-1">
              Instant Socket.IO notifications for applications, status updates, shortlisting, and matching roles.
            </p>
          </div>
        </div>
      </section>

      <section id="features" className="bg-slate-50 border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Built end-to-end with PostgreSQL, Express, React, and Socket.IO
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Every workflow is backed by relational tables, parameterized SQL queries, role-based access control, and server-side validation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: FileText,
                title: 'Resume Upload & Analysis',
                description: 'Secure PDF upload checks file signature, extracts text, detects missing sections, and lets candidates edit any extracted detail.',
              },
              {
                icon: Target,
                title: 'Normalized Skill Matching',
                description: 'Aliases like JavaScript, JS, ReactJS, and PostgreSQL normalize automatically before calculating candidate-job match scores.',
              },
              {
                icon: BarChart3,
                title: 'Actionable Analytics',
                description: 'Role-specific dashboards display skill distribution, quality scores, applicant score buckets, and hiring funnel metrics.',
              },
              {
                icon: Users,
                title: 'Recruiter Screening Pipeline',
                description: 'Create, publish, and close jobs, filter applicants by match threshold, inspect resumes, and shortlist or reject candidates.',
              },
              {
                icon: Bell,
                title: 'Authenticated Live Notifications',
                description: 'Socket.IO user rooms deliver notifications only to the intended recipient whenever applications or statuses change.',
              },
              {
                icon: ShieldCheck,
                title: 'Role-Based Security',
                description: 'JWT authentication, bcrypt password hashing, Helmet, CORS, input validation, and strict candidate/recruiter/admin route isolation.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card p-6">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="scoring" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Deterministic Weighted Matching Engine
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Instead of opaque or random scores, SkillMatch Pro computes every match percentage from the candidate’s normalized skills, education level, and years of experience against the recruiter’s job criteria.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
              {[
                'Required technical skills contribute 60% of the score.',
                'Preferred bonus skills contribute 15% of the score.',
                'Education compatibility contributes 15% of the score.',
                'Experience range alignment contributes 10% of the score.',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-6 space-y-4">
            {[
              { label: 'Required Skills', pct: 60, color: 'bg-blue-600' },
              { label: 'Preferred Skills', pct: 15, color: 'bg-emerald-600' },
              { label: 'Education Match', pct: 15, color: 'bg-amber-500' },
              { label: 'Experience Match', pct: 10, color: 'bg-indigo-600' },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-800">{row.label}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">{row.pct}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="roles" className="bg-slate-50 border-t border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 mb-8">
            Three dedicated role experiences
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                role: 'Candidate',
                points: [
                  'Upload PDF resumes and edit extracted details',
                  'Inspect quality score and missing sections',
                  'Compare profile against any job description',
                  'Save jobs, apply, and track real-time status',
                ],
              },
              {
                role: 'Recruiter',
                points: [
                  'Publish jobs with required & preferred skills',
                  'Review applicants ranked by weighted match score',
                  'Filter candidates by status and minimum score',
                  'Shortlist, interview, or reject with live alerts',
                ],
              },
              {
                role: 'Administrator',
                points: [
                  'Monitor users, jobs, resumes, and applications',
                  'Activate or deactivate user accounts',
                  'Manage job categories and platform settings',
                  'Audit activity logs across the entire platform',
                ],
              },
            ].map((card) => (
              <div key={card.role} className="card p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-3">{card.role}</h3>
                <ul className="space-y-2 text-sm text-slate-600">
                  {card.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>SkillMatch Pro — Smart Resume Analyzer and Job Matching Platform</p>
          <p>Assigned to Shubham Singh · SRIMT Project Assignment</p>
        </div>
      </footer>
    </div>
  );
}
