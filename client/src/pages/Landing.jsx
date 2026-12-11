import React, { useEffect, useState } from 'react';
import BookDemo from './BookDemo';
import Toast from '../components/Toast';
import { MoonIcon, SunIcon } from '../components/Icons';
import { useTheme } from '../context/ThemeContext';
import { MESSAGES } from '../constants/messages';

export const SIGNUP_BLOCKED_KEY = 'signup_blocked_toast';

const FEATURES = [
  {
    title: 'Admissions & Enquiries',
    description: 'Track every parent enquiry from first call to confirmed student admission.',
    badge: 'Growth',
  },
  {
    title: 'Fee Collection & Reminders',
    description: 'Generate fee structures, collect payments, and send automated due alerts.',
    badge: 'Finance',
  },
  {
    title: 'Daily Attendance & Alerts',
    description: 'Mark class attendance in seconds and notify parents instantly on absence.',
    badge: 'Daily Ops',
  },
  {
    title: 'Teachers & Timetables',
    description: 'Assign classes, manage weekly schedules, and approve teacher leave requests.',
    badge: 'Staff',
  },
  {
    title: 'Exams & Report Cards',
    description: 'Record marks, analyze class performance, and publish clean report cards.',
    badge: 'Academics',
  },
  {
    title: 'Notices & Homework',
    description: 'Share school announcements and daily homework updates directly with families.',
    badge: 'Engagement',
  },
];

const PRICING_PLANS = [
  {
    name: 'Starter',
    price: 'Rs 999',
    period: '/month + 18% GST',
    description: 'For growing schools up to 300 students.',
    items: ['Enquiries & Admissions', 'Student Directory', 'Attendance Tracking', 'Notice Board'],
    highlighted: false,
  },
  {
    name: 'Growth',
    price: 'Rs 1,999',
    period: '/month + 18% GST',
    description: 'Complete school operations for 301–800 students.',
    items: [
      'Everything in Starter',
      'Fee Structure & Ledger',
      'Exams & Report Cards',
      'WhatsApp Notifications',
    ],
    highlighted: true,
  },
  {
    name: 'Campus',
    price: 'Rs 3,499',
    period: '/month + 18% GST',
    description: 'Full-scale campus suite for 801–1,500 students.',
    items: [
      'Everything in Growth',
      'Multi-Role Staff Access',
      'Dedicated Onboarding Support',
      'Priority Support SLA',
    ],
    highlighted: false,
  },
];

const TESTIMONIALS = [
  {
    quote:
      'School CRM cut our morning attendance and fee follow-up time in half. Parents appreciate the instant updates.',
    author: 'Anil Verma',
    role: 'Principal, Greenwood Public School',
  },
  {
    quote:
      'Moving from paper registers to School CRM gave our teachers more time to focus on students.',
    author: 'Meera Nair',
    role: 'Director, Sunrise Academy',
  },
  {
    quote:
      'Report cards and fee ledgers are now one click away. Our administrative staff adopted it on day one.',
    author: 'Rajesh Kulkarni',
    role: 'Administrator, Vidya Niketan',
  },
];

export default function Landing() {
  const { isDark, toggleTheme } = useTheme();
  const [toast, setToast] = useState({
    open: false,
    title: '',
    subtitle: '',
    tone: 'error',
  });

  useEffect(() => {
    try {
      const blockedMsg = window.sessionStorage.getItem(SIGNUP_BLOCKED_KEY);
      if (blockedMsg) {
        window.sessionStorage.removeItem(SIGNUP_BLOCKED_KEY);
        setToast({
          open: true,
          title: blockedMsg,
          subtitle: 'Submit your school details below to request access.',
          tone: 'warning',
        });
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  function scrollToDemo() {
    const el = document.getElementById('book-demo');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Top Navbar */}
      <header className="h-16 border-b border-[var(--border-color)] bg-[var(--bg-card)] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <a href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#1E40AF] text-white flex items-center justify-center font-bold text-sm">
              SC
            </div>
            <div>
              <span className="font-bold text-base text-[var(--text-primary)] block leading-tight">
                School CRM
              </span>
              <span className="text-[11px] text-[var(--text-muted)] block leading-tight">
                Campus Operations Suite
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--text-secondary)]">
            <a href="#features" className="hover:text-[var(--text-primary)] transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-[var(--text-primary)] transition-colors">
              Pricing
            </a>
            <a href="#demo-video" className="hover:text-[var(--text-primary)] transition-colors">
              Demo
            </a>
            <a href="#testimonials" className="hover:text-[var(--text-primary)] transition-colors">
              Testimonials
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-10 w-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] flex items-center justify-center cursor-pointer"
            >
              {isDark ? <SunIcon className="w-4 h-4" /> : <MoonIcon className="w-4 h-4" />}
            </button>
            <a
              href="/login"
              className="h-10 px-4 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center"
            >
              {MESSAGES.AUTH_LOGIN_BUTTON}
            </a>
            <button
              type="button"
              onClick={scrollToDemo}
              className="hidden sm:inline-flex h-10 px-4 rounded-[10px] bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold items-center cursor-pointer transition-colors"
            >
              Book Free Demo
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[var(--primary-soft)] text-[var(--primary)] dark:text-blue-300">
              Built for Modern Schools
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[var(--text-primary)] leading-tight mt-4">
              Every Enquiry Followed Up In 24h, Every Fee Reconciled In 10 Min
            </h1>
            <p className="text-base text-[var(--text-secondary)] mt-4 leading-relaxed max-w-xl">
              Manage admissions, fees, attendance, teachers, exams, and parent notifications with
              verified school onboarding and zero clutter.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={scrollToDemo}
                className="h-[44px] px-6 rounded-[10px] bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                Book Free Demo
              </button>
              <a
                href="/login"
                className="h-[44px] px-6 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-sm font-semibold inline-flex items-center justify-center transition-colors"
              >
                School Admin Login
              </a>
            </div>
          </div>

          <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-sm p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-color)]">
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">Live Campus Snapshot</p>
                <p className="text-base font-bold text-[var(--text-primary)]">Academic Overview</p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[var(--accent-green-bg)] text-[var(--accent-green-text)]">
                Active
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
                <p className="text-xs text-[var(--text-muted)]">Today&apos;s Attendance</p>
                <p className="text-2xl font-bold text-[var(--text-primary)] mt-1">96.4%</p>
                <p className="text-xs text-[#16A34A] mt-1">Verified across 24 classes</p>
              </div>
              <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
                <p className="text-xs text-[var(--text-muted)]">Monthly Fee Collection</p>
                <p className="text-2xl font-bold text-[var(--text-primary)] mt-1">92.1%</p>
                <p className="text-xs text-[#2563EB] mt-1">Automated reminders enabled</p>
              </div>
              <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
                <p className="text-xs text-[var(--text-muted)]">New Enquiries</p>
                <p className="text-2xl font-bold text-[var(--text-primary)] mt-1">48</p>
                <p className="text-xs text-[#EA580C] mt-1">12 follow-ups scheduled</p>
              </div>
              <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
                <p className="text-xs text-[var(--text-muted)]">Published Results</p>
                <p className="text-2xl font-bold text-[var(--text-primary)] mt-1">100%</p>
                <p className="text-xs text-[#7C3AED] mt-1">Report cards ready</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">Everything Your School Needs</h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Purpose-built modules for principals, teachers, accountants, and parents.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((item) => (
            <div
              key={item.title}
              className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-6 shadow-sm"
            >
              <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[var(--primary-soft)] text-[var(--primary)] dark:text-blue-300">
                {item.badge}
              </span>
              <h3 className="text-base font-semibold text-[var(--text-primary)] mt-3">
                {item.title}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Demo Video Section */}
      <section id="demo-video" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-6 sm:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div>
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[var(--accent-amber-bg)] text-[var(--accent-amber-text)]">
              2-Minute Product Tour
            </span>
            <h2 className="text-2xl font-bold text-[var(--text-primary)] mt-3">
              See How School CRM Works in Practice
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
              Watch how principals onboard their school in four guided steps, track daily
              attendance, and automate fee reminders without spreadsheets.
            </p>
            <button
              type="button"
              onClick={scrollToDemo}
              className="mt-5 h-[44px] px-5 rounded-[10px] bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              Schedule Live Walkthrough
            </button>
          </div>
          <div className="rounded-2xl bg-[#0F172A] text-white p-8 flex flex-col items-center justify-center min-h-[220px] border border-slate-700 text-center">
            <div className="w-14 h-14 rounded-full bg-[#2563EB] flex items-center justify-center mb-3">
              <svg className="w-6 h-6 text-white ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </div>
            <p className="text-base font-semibold">Interactive Product Walkthrough</p>
            <p className="text-xs text-slate-300 mt-1">
              Admissions, Fees, Attendance, and Parent Alerts
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">Simple, Transparent Pricing</h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Every plan includes guided onboarding and dedicated support.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PRICING_PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`bg-[var(--bg-card)] rounded-2xl p-6 shadow-sm border ${
                plan.highlighted
                  ? 'border-[#1E40AF] ring-1 ring-[#1E40AF]'
                  : 'border-[var(--border-color)]'
              }`}
            >
              <h3 className="text-base font-semibold text-[var(--text-primary)]">{plan.name}</h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-bold text-[var(--text-primary)]">{plan.price}</span>
                {plan.period ? (
                  <span className="text-xs text-[var(--text-muted)]">{plan.period}</span>
                ) : null}
              </div>
              <p className="text-sm text-[var(--text-secondary)] mt-2">{plan.description}</p>
              <ul className="mt-4 space-y-2 text-sm text-[var(--text-primary)]">
                {plan.items.map((feature) => (
                  <li key={feature} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={scrollToDemo}
                className={`mt-6 w-full h-[44px] rounded-[10px] text-sm font-semibold cursor-pointer transition-colors ${
                  plan.highlighted
                    ? 'bg-[#1E40AF] hover:bg-[#1D4ED8] text-white'
                    : 'border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)]'
                }`}
              >
                Book Free Demo
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">Trusted by School Leaders</h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Hear how principals and administrators streamline daily operations.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TESTIMONIALS.map((item) => (
            <div
              key={item.author}
              className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-6 shadow-sm flex flex-col justify-between"
            >
              <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                &ldquo;{item.quote}&rdquo;
              </p>
              <div className="mt-4 pt-4 border-t border-[var(--border-color)]">
                <p className="text-sm font-semibold text-[var(--text-primary)]">{item.author}</p>
                <p className="text-xs text-[var(--text-muted)]">{item.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Book Free Demo Form Section */}
      <section id="book-demo" className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <BookDemo embedded />
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border-color)] bg-[var(--bg-card)] mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <span>School CRM &copy; {new Date().getFullYear()}. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <a href="#features" className="hover:text-[var(--text-primary)]">
              Features
            </a>
            <a href="#pricing" className="hover:text-[var(--text-primary)]">
              Pricing
            </a>
            <a href="/login" className="hover:text-[var(--text-primary)]">
              Log In
            </a>
          </div>
        </div>
      </footer>

      <Toast
        open={toast.open}
        title={toast.title}
        subtitle={toast.subtitle}
        tone={toast.tone}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
