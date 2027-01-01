import React, { useState } from 'react';
import { X, Shield, Store } from 'lucide-react';
import { ALL_CATEGORIES, RepairCategory, ShopUser } from '../types';
import { BrandLogo } from './BrandLogo';

interface AuthPanelProps {
  users: ShopUser[];
  onSignIn: (email: string, password: string) => boolean;
  onSignUp: (data: {
    ownerName: string;
    shopName: string;
    phone: string;
    email: string;
    password: string;
    city: string;
    specialty: RepairCategory;
  }) => { ok: boolean; error?: string };
  onClose?: () => void;
  onSkip?: () => void;
  heading?: string;
}

export const AuthPanel: React.FC<AuthPanelProps> = ({
  users,
  onSignIn,
  onSignUp,
  onClose,
  onSkip,
  heading = 'Sign in to RD Mobile Repair Pro',
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [specialty, setSpecialty] = useState<RepairCategory>(RepairCategory.HARDWARE);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'login') {
      const ok = onSignIn(email.trim(), password);
      if (!ok) {
        setError('Invalid email or password, or account is suspended.');
      } else {
        onClose?.();
      }
      return;
    }

    if (!ownerName.trim() || !shopName.trim() || !phone.trim() || !email.trim() || password.length < 4) {
      setError('Please complete all required fields (password min 4 characters).');
      return;
    }
    const res = onSignUp({
      ownerName: ownerName.trim(),
      shopName: shopName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      password,
      city: city.trim() || 'India',
      specialty,
    });
    if (!res.ok) {
      setError(res.error ?? 'Could not create account.');
    } else {
      onClose?.();
    }
  };

  const quickOwner = users.find((u) => u.role === 'owner' && !u.isSuspended);
  const quickAdmin = users.find((u) => u.role === 'admin' && !u.isSuspended);

  return (
    <div className="w-full max-w-md mx-auto rounded-2xl bg-[#0D1526] border border-slate-800 p-6 shadow-2xl shadow-black/50">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <BrandLogo size="md" />
          <div>
            <h2 className="text-lg font-bold text-white leading-tight">{heading}</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Saved locally on this device
            </p>
          </div>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close sign in"
          >
            <X className="h-5 w-5" />
          </button>
        ) : onSkip ? (
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-blue-400 hover:text-blue-300 hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Skip
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#060A12] border border-slate-800/80 mb-5">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError('');
          }}
          className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
            mode === 'login'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Log In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('signup');
            setError('');
          }}
          className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
            mode === 'signup'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Create Shop
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'signup' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Owner Name
                </label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Ritesh Dhakare"
                  className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9826012345"
                  className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm font-mono tabular-nums text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Shop Name
              </label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="RD Mobile Care & Lab"
                className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Indore"
                  className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Main Specialty
                </label>
                <select
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value as RepairCategory)}
                  className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  {ALL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@yourshop.in"
            className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        {error && (
          <p className="text-xs text-rose-400 font-medium">{error}</p>
        )}

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          {mode === 'login' ? 'Log In' : 'Register Shop Account'}
        </button>

        {onSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="w-full min-h-[44px] rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
          >
            Skip for now
          </button>
        )}
      </form>

      {mode === 'login' && (quickOwner || quickAdmin) && (
        <div className="mt-5 pt-4 border-t border-slate-800/80 space-y-2">
          <p className="text-xs text-slate-400">Quick demo access</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {quickOwner && (
              <button
                type="button"
                onClick={() => {
                  onSignIn(quickOwner.email, quickOwner.password);
                  onClose?.();
                }}
                className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 px-3 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap"
              >
                <Store className="h-3.5 w-3.5 text-blue-400" />
                Shop Owner
              </button>
            )}
            {quickAdmin && (
              <button
                type="button"
                onClick={() => {
                  onSignIn(quickAdmin.email, quickAdmin.password);
                  onClose?.();
                }}
                className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 px-3 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap"
              >
                <Shield className="h-3.5 w-3.5 text-amber-400" />
                Admin Panel
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
