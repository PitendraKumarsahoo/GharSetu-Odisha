import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ShieldCheck, Smartphone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchPublicRuntimeConfig,
  requestMobileOtp,
  saveOwnerOnboarding,
  verifyMobileOtp,
} from '../lib/marketplaceService';
import { updateSeoMeta } from '../lib/seo';
import { OwnerType } from '../types/marketplace';

const OWNER_TYPES: OwnerType[] = [
  'Individual Owner',
  'Family Owner',
  'Company',
  'Institution',
  'Property Manager',
];

export const OwnerAuthPage: React.FC = () => {
  const { firebaseUser, profile, loading, signInWithGoogle, authError, setProfile } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [ownerType, setOwnerType] = useState<OwnerType>('Individual Owner');
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Optional SMS OTP State
  const [smsConfigured, setSmsConfigured] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    updateSeoMeta({
      title: 'Owner Sign In & Onboarding — GharSetu Odisha',
      description: 'Sign in or register as a property owner on GharSetu Odisha.',
      canonicalPath: '/owner/login',
    });
    fetchPublicRuntimeConfig().then((cfg) => {
      setSmsConfigured(Boolean(cfg.smsConfigured));
    });
  }, []);

  useEffect(() => {
    if (firebaseUser) {
      setFullName(profile?.fullName || firebaseUser.displayName || '');
      setMobile(profile?.mobile || '');
      setOwnerType(profile?.ownerType || 'Individual Owner');
      setPhoneVerified(Boolean(profile?.phoneVerified));
      if (profile) setTermsAccepted(true);
    }
  }, [firebaseUser, profile]);

  const handleSendOtp = async () => {
    setErrorMsg(null);
    setOtpMessage(null);
    setOtpLoading(true);
    try {
      const res = await requestMobileOtp(mobile);
      setOtpSent(true);
      if (res.devCode) {
        setDevCodeHint(res.devCode);
        setOtpMessage('Verification code generated for preview environment.');
      } else {
        setDevCodeHint(null);
        setOtpMessage('OTP sent to your mobile number.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null);
    setOtpLoading(true);
    try {
      const res = await verifyMobileOtp(mobile, otpCode);
      if (res.verified) {
        setPhoneVerified(true);
        setMobile(res.mobile);
        setOtpMessage('Mobile number verified.');
        setDevCodeHint(null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (mobile.trim() && !/^[0-9+\-\s]{8,16}$/.test(mobile.trim())) {
      setErrorMsg('Please enter a valid 10-digit mobile number or leave it blank.');
      return;
    }
    if (!termsAccepted) {
      setErrorMsg('Please accept the Terms of Service and Owner Listing Policy.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const saved = await saveOwnerOnboarding({
        uid: firebaseUser.uid,
        fullName,
        mobile,
        email: firebaseUser.email || '',
        ownerType,
        phoneVerified,
        emailVerified: Boolean(firebaseUser.emailVerified),
        existingProfile: profile,
      });
      setProfile(saved);
      navigate('/owner/dashboard');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-slate-600">
        Loading account...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold text-[#0D9488]">Property Owner Account</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900">
          {firebaseUser ? 'Complete Your Owner Profile' : 'Sign In as Property Owner'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Renters and visitors never need an account. Only property owners sign in to publish and
          manage rental listings across Odisha.
        </p>

        {!firebaseUser ? (
          <div className="mt-6 space-y-4">
            <button
              type="button"
              onClick={signInWithGoogle}
              className="flex w-full items-center justify-center gap-3 rounded-lg bg-[#0F3D6E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0A294B] transition-colors"
            >
              Continue with Google Account
            </button>
            {authError && (
              <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {authError}
              </p>
            )}
            <div className="border-t border-slate-100 pt-4 text-xs text-slate-500 space-y-1.5">
              <p>• Your Google account secures your listings and enquiry inbox.</p>
              <p>• Complete your owner profile after signing in to publish rental properties.</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCompleteProfile} className="mt-6 space-y-5">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <div>
                <p className="font-semibold text-slate-900">{firebaseUser.email}</p>
                <p className="text-slate-500">
                  {firebaseUser.emailVerified ? 'Email verified via Google' : 'Email not verified'}
                </p>
              </div>
              {firebaseUser.emailVerified && (
                <ShieldCheck className="h-5 w-5 text-[#0D9488]" aria-hidden="true" />
              )}
            </div>

            <div>
              <label htmlFor="owner-name" className="block text-xs font-semibold text-slate-700">
                Full Name *
              </label>
              <input
                id="owner-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#0F3D6E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="owner-type" className="block text-xs font-semibold text-slate-700">
                Owner Type *
              </label>
              <select
                id="owner-type"
                value={ownerType}
                onChange={(e) => setOwnerType(e.target.value as OwnerType)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#0F3D6E] focus:outline-none"
              >
                {OWNER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="owner-mobile" className="block text-xs font-semibold text-slate-700">
                Contact Mobile Number (Optional for calls / WhatsApp)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="owner-mobile"
                  type="tel"
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value);
                    setPhoneVerified(false);
                  }}
                  placeholder="10-digit Indian mobile number"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#0F3D6E] focus:outline-none"
                />
                {smsConfigured && (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpLoading || !mobile.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    {phoneVerified ? 'Re-verify' : otpSent ? 'Resend OTP' : 'Verify OTP'}
                  </button>
                )}
              </div>

              {!smsConfigured && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Your Google sign-in activates your owner account immediately—no SMS OTP required.
                </p>
              )}

              {phoneVerified && (
                <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Phone Verified
                </p>
              )}

              {smsConfigured && otpSent && !phoneVerified && (
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                  {otpMessage && <p className="text-xs text-slate-700">{otpMessage}</p>}
                  {devCodeHint && (
                    <p className="font-mono text-xs text-[#0F3D6E]">
                      Preview OTP code: <strong>{devCodeHint}</strong>
                    </p>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="Enter 6-digit OTP"
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={otpLoading || !otpCode.trim()}
                      className="rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B7A70]"
                    >
                      Verify OTP
                    </button>
                  </div>
                </div>
              )}
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F3D6E]"
              />
              <span>
                I confirm that all property listings I publish are genuine and comply with the{' '}
                <Link to="/terms" className="font-semibold text-[#0F3D6E] underline">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link to="/owner-policy" className="font-semibold text-[#0F3D6E] underline">
                  Owner Listing Policy
                </Link>
                .
              </span>
            </label>

            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-[#0F3D6E] py-3 text-sm font-semibold text-white hover:bg-[#0B2E54] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving Profile...' : 'Save & Continue to Dashboard'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
