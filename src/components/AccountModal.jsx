import React, { useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { api } from '../lib/api';
import { isValidIndianPhone } from '../lib/constants';

export default function AccountModal({
  open,
  activeCustomer,
  requireForOrder = false,
  onClose,
  onAuthSuccess,
  onSignOut,
  onToast,
}) {
  const [tab, setTab] = useState('login');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [signupForm, setSignupForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    password: '',
  });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });

  if (!open) return null;

  async function handleSignup(e) {
    e.preventDefault();
    setError('');
    if (!isValidIndianPhone(signupForm.phone)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (String(signupForm.password || '').length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    try {
      const res = await api.registerCustomer(signupForm);
      if (res.customer) {
        onAuthSuccess(res.customer);
        onToast(`Welcome, ${res.customer.fullName}`);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Sign up failed.');
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await api.loginCustomer(loginForm);
      if (res.customer) {
      onAuthSuccess(res.customer);
      onToast(`Welcome back, ${res.customer.fullName}`);
      onClose();
    }
    } catch (err) {
      const msg = err.message || 'Login failed.';
      setError(msg);
      if (msg.toLowerCase().includes('no account found')) {
        setTab('signup');
      }
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Client Account" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="fixed inset-0 bg-black/40 backdrop-blur-[2px]" />

      <div className="relative z-10 w-full max-w-md bg-white border border-[#E5E5E5] rounded-[2px] p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#666666]">Clientele</span>
            <h2 className="heading-tight text-[20px] font-semibold text-[#111111] mt-0.5">
              {activeCustomer ? 'Client Profile' : tab === 'signup' ? 'Create Account' : 'Client Sign In'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="w-10 h-10 -mr-2 -mt-2 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7] rounded-[2px]"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={1.6} />
          </button>
        </div>

        {activeCustomer ? (
          <div className="space-y-4">
            <div className="p-4 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-semibold text-[#111111]">{activeCustomer.fullName}</span>
                <span className="text-[11px] font-medium text-[#16A34A] uppercase tracking-wider">Active Client</span>
              </div>
              <p className="text-[13px] text-[#666666]">{activeCustomer.email}</p>
              <p className="text-[13px] text-[#666666]">{activeCustomer.phone}</p>
              <p className="text-[13px] text-[#666666]">{activeCustomer.address}</p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full h-11 px-4 border border-[#E5E5E5] hover:border-[#111111] text-[#111111] text-[13px] font-medium rounded-[2px] editorial-transition"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <div>
            {requireForOrder && (
              <p className="mb-4 px-3 py-2 bg-[#F7F7F7] border border-[#111111] text-[#111111] text-[12px] font-medium rounded-[2px]">
                Please sign in or create an account to complete your order.
              </p>
            )}
            <div className="grid grid-cols-2 border border-[#E5E5E5] rounded-[2px] p-1 bg-[#F7F7F7] mb-5">
              <button
                type="button"
                onClick={() => {
                  setTab('signup');
                  setError('');
                }}
                className={`h-9 text-[13px] font-medium rounded-[2px] editorial-transition ${
                  tab === 'signup' ? 'bg-white text-[#111111] border border-[#E5E5E5]' : 'text-[#666666]'
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setError('');
                }}
                className={`h-9 text-[13px] font-medium rounded-[2px] editorial-transition ${
                  tab === 'login' ? 'bg-white text-[#111111] border border-[#E5E5E5]' : 'text-[#666666]'
                }`}
              >
                Sign In
              </button>
            </div>

            {error && (
              <p className="mb-3 px-3 py-2 bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[12px] rounded-[2px]">
                {error}
              </p>
            )}

            {tab === 'signup' ? (
              <form onSubmit={handleSignup} className="space-y-3.5">
                <div>
                  <label className="block text-[12px] font-medium text-[#111111] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={signupForm.fullName}
                    onChange={(e) => setSignupForm({ ...signupForm, fullName: e.target.value })}
                    placeholder="Aditi Sharma"
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#111111] mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={signupForm.email}
                    onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                    placeholder="client@example.com"
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#111111] mb-1">Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={signupForm.phone}
                      onChange={(e) => setSignupForm({ ...signupForm, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#111111] mb-1">City / Address</label>
                    <input
                      type="text"
                      required
                      value={signupForm.address}
                      onChange={(e) => setSignupForm({ ...signupForm, address: e.target.value })}
                      placeholder="Mumbai, IN"
                      className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#111111] mb-1">Password</label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={signupForm.password}
                      onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                      placeholder="Minimum 6 characters"
                      className="w-full h-11 pl-3 pr-10 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#666666] hover:text-[#111111] p-1"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full h-12 mt-1 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] editorial-transition"
                >
                  Create Client Account
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-3.5">
                <div>
                  <label className="block text-[12px] font-medium text-[#111111] mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                    placeholder="client@example.com"
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#111111] mb-1">Password</label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      placeholder="Enter password"
                      className="w-full h-11 pl-3 pr-10 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#666666] hover:text-[#111111] p-1"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full h-12 mt-1 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] editorial-transition"
                >
                  Sign In
                </button>
              </form>
            )}

            <div className="mt-4 pt-3.5 border-t border-[#E5E5E5] text-center">
              <button
                type="button"
                onClick={onClose}
                className="text-[12px] font-medium text-[#666666] hover:text-[#111111] underline underline-offset-4"
              >
                {requireForOrder ? 'Cancel and keep browsing as Guest' : 'Continue as Guest'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
