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
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-[13px] text-[#718096]">
        Loading account...
      </div>
    );
  }

  return (
    <div>
      <div className="banner-coastal-navy relative overflow-hidden border-b border-white/10 text-white">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#4169F5] via-[#7955E8] to-[#16B8A6]"
        />
        <div className="mx-auto max-w-4xl px-4 py-9 sm:px-6 text-center">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#16B8A6]">
            Property Owner Portal
          </p>
          <h1 className="mt-1.5 font-display text-[26px] sm:text-[30px] font-extrabold text-white tracking-tight">
            {firebaseUser ? 'Complete Your Owner Profile' : 'Sign In as Property Owner'}
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-[13px] sm:text-[14px] text-slate-300">
            Renters and visitors never need an account. Only property owners sign in to publish and
            manage rental listings across Odisha.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <div className="surface-architectural rounded-[18px] p-6 sm:p-8">
          {!firebaseUser ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={signInWithGoogle}
                className="btn-gradient-primary flex w-full items-center justify-center gap-3 rounded-[12px] px-5 py-3.5 text-[13px] sm:text-[14px] font-semibold"
              >
                Continue with Google Account
              </button>
              {authError && (
                <p className="rounded-[10px] border border-rose-200 bg-rose-50 p-3 text-[12px] text-rose-800">
                  {authError}
                </p>
              )}
              <div className="border-t border-[#17233D]/10 pt-4 text-[12px] text-[#718096] space-y-1.5">
                <p>• Your Google account secures your listings and enquiry inbox.</p>
                <p>• Complete your owner profile after signing in to publish rental properties.</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCompleteProfile} className="space-y-5">
            <div className="flex items-center justify-between rounded-[12px] border border-[#17233D]/10 bg-[#F7F8FE] p-3.5 text-[12px]">
              <div>
                <p className="font-semibold text-[#17233D]">{firebaseUser.email}</p>
                <p className="text-[#718096]">
                  {firebaseUser.emailVerified ? 'Email verified via Google' : 'Email not verified'}
                </p>
              </div>
              {firebaseUser.emailVerified && (
                <ShieldCheck className="h-5 w-5 text-[#0F9687]" aria-hidden="true" />
              )}
            </div>

            <div>
              <label htmlFor="owner-name" className="block text-[12px] font-semibold text-[#17233D]">
                Full Name *
              </label>
              <input
                id="owner-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2.5 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="owner-type" className="block text-[12px] font-semibold text-[#17233D]">
                Owner Type *
              </label>
              <select
                id="owner-type"
                value={ownerType}
                onChange={(e) => setOwnerType(e.target.value as OwnerType)}
                className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2.5 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
              >
                {OWNER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="owner-mobile" className="block text-[12px] font-semibold text-[#17233D]">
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
                  className="flex-1 rounded-[10px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2.5 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
                {smsConfigured && (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpLoading || !mobile.trim()}
                    className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2 text-[12px] font-semibold text-[#17233D] hover:bg-white disabled:opacity-50 whitespace-nowrap"
                  >
                    <Smartphone className="h-3.5 w-3.5 text-[#4169F5]" />
                    {phoneVerified ? 'Re-verify' : otpSent ? 'Resend OTP' : 'Verify OTP'}
                  </button>
                )}
              </div>

              {!smsConfigured && (
                <p className="mt-1.5 text-[12px] text-[#718096]">
                  Your Google sign-in activates your owner account immediately—no SMS OTP required.
                </p>
              )}

              {phoneVerified && (
                <p className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-medium text-[#0F9687]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Phone Verified
                </p>
              )}

              {smsConfigured && otpSent && !phoneVerified && (
                <div className="mt-3 rounded-[12px] border border-[#17233D]/10 bg-[#F7F8FE] p-3 space-y-2">
                  {otpMessage && <p className="text-[12px] text-[#17233D]">{otpMessage}</p>}
                  {devCodeHint && (
                    <p className="font-mono text-[12px] text-[#4169F5]">
                      Preview OTP code: <strong>{devCodeHint}</strong>
                    </p>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="Enter 6-digit OTP"
                      className="flex-1 rounded-[10px] border border-[#17233D]/15 bg-white px-3 py-2 text-[13px] font-mono text-[#17233D]"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={otpLoading || !otpCode.trim()}
                      className="rounded-[10px] bg-[#0F9687] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#16B8A6]"
                    >
                      Verify OTP
                    </button>
                  </div>
                </div>
              )}
            </div>

            <label className="flex items-start gap-2.5 text-[12px] text-[#718096]">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#17233D]/25 text-[#4169F5]"
              />
              <span>
                I confirm that all property listings I publish are genuine and comply with the{' '}
                <Link to="/terms" className="font-semibold text-[#4169F5] underline">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link to="/owner-policy" className="font-semibold text-[#4169F5] underline">
                  Owner Listing Policy
                </Link>
                .
              </span>
            </label>

            {errorMsg && (
              <div className="rounded-[10px] border border-rose-200 bg-rose-50 p-3 text-[12px] text-rose-800">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="btn-gradient-primary w-full rounded-[12px] py-3 text-[13px] sm:text-[14px] font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving Profile...' : 'Save & Continue to Dashboard'}
            </button>
          </form>
        )}
        </div>
      </div>
    </div>
  );
};
