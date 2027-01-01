import React, { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Crown,
  Landmark,
  AlertCircle,
  Smartphone,
  X,
} from 'lucide-react';
import { PaymentSettings, PremiumPaymentRequest, ShopUser } from '../types';
import { formatRelativeDate } from '../lib/assets';

interface PremiumPaymentModalProps {
  currentUser: ShopUser | null;
  paymentSettings: PaymentSettings;
  userRequests: PremiumPaymentRequest[];
  onSubmitRequest: (data: {
    method: 'upi' | 'bank';
    utrNumber: string;
    note?: string;
  }) => void;
  onRequireAuth: () => void;
  onClose: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export const PremiumPaymentModal: React.FC<PremiumPaymentModalProps> = ({
  currentUser,
  paymentSettings,
  userRequests,
  onSubmitRequest,
  onRequireAuth,
  onClose,
  onNotify,
}) => {
  const price = paymentSettings.monthlyPrice || 99;
  const hasUpi = Boolean(paymentSettings.upiId.trim());
  const hasBank = Boolean(
    paymentSettings.accountNumber.trim() && paymentSettings.ifscCode.trim()
  );
  const hasAnyPaymentAccount = hasUpi || hasBank;

  const [method, setMethod] = useState<'upi' | 'bank'>(hasUpi ? 'upi' : 'bank');
  const [utrNumber, setUtrNumber] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const latestRequest = [...userRequests].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )[0];
  const pendingRequest = userRequests.find((r) => r.status === 'pending') ?? null;

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      onNotify(`${label} copied.`, 'success');
    } catch {
      onNotify(`Could not copy ${label}. Please copy manually.`, 'error');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!currentUser) {
      onClose();
      onRequireAuth();
      return;
    }
    if (!hasAnyPaymentAccount) {
      setError('Admin payment account details are not set yet.');
      return;
    }
    const cleanUtr = utrNumber.trim();
    if (cleanUtr.length < 6) {
      setError('Please enter a valid UTR / Transaction Reference ID (minimum 6 characters).');
      return;
    }
    onSubmitRequest({
      method,
      utrNumber: cleanUtr,
      note: note.trim(),
    });
    setUtrNumber('');
    setNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0D1526] border border-slate-700/80 p-5 sm:p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
              <Crown className="h-4 w-4" />
              RD Pro Learning Plan
            </p>
            <h3 className="text-xl font-bold text-white mt-1">₹{price} / month</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Transfer ₹{price} to the account below. Premium unlocks only after verification.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close payment window"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Plan Benefits */}
        <ul className="space-y-2 text-xs text-slate-200 border-y border-slate-800/80 py-3.5">
          <li className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            Full access to UFS, eMMC & 5G Network IC tutorials
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            Admin-verified motherboard schematic walkthroughs
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            Unlocked for 30 days once transfer is approved
          </li>
        </ul>

        {/* Pending Verification Banner */}
        {pendingRequest ? (
          <div className="rounded-xl bg-amber-950/35 border border-amber-500/40 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
              <Clock className="h-4 w-4 shrink-0" />
              Payment Verification Pending
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              We received your ₹{pendingRequest.amount} {pendingRequest.method === 'upi' ? 'UPI' : 'Bank'} transfer details.
              Premium videos will stay locked until Admin verifies and approves your payment.
            </p>
            <div className="rounded-lg bg-[#060A12] border border-slate-800 px-3 py-2 text-xs font-mono text-slate-200 space-y-0.5">
              <p>UTR / Ref: {pendingRequest.utrNumber}</p>
              <p className="font-sans text-[11px] text-slate-400">
                Submitted {formatRelativeDate(pendingRequest.createdAt)}
              </p>
            </div>
          </div>
        ) : (
          <>
            {latestRequest?.status === 'rejected' && (
              <div className="rounded-xl bg-rose-950/35 border border-rose-500/40 p-3.5 flex items-start gap-2.5 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  Your previous transfer request (UTR: {latestRequest.utrNumber}) was not verified.
                  Please check your payment and resubmit the correct UTR ID.
                </span>
              </div>
            )}

            {/* Account Transfer Details */}
            {!hasAnyPaymentAccount ? (
              <div className="rounded-xl bg-[#060A12] border border-slate-800 p-4 text-center space-y-1.5">
                <Landmark className="h-6 w-6 text-amber-400 mx-auto" />
                <p className="text-sm font-semibold text-white">
                  Account details not added yet
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Admin needs to add a UPI ID or Bank Account in{' '}
                  <span className="text-slate-200 font-medium">My Account → Admin Panel → Payments</span>{' '}
                  before accepting ₹{price} transfers.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-300">
                  Step 1 — Transfer ₹{price} to RD Account
                </p>

                {hasUpi && (
                  <div className="rounded-xl bg-[#060A12] border border-slate-800 p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400">
                        <Smartphone className="h-3.5 w-3.5" />
                        Scan QR or Pay via UPI
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy('UPI ID', paymentSettings.upiId)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 px-2.5 py-1 text-[11px] font-semibold text-slate-200 cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        Copy UPI
                      </button>
                    </div>

                    {paymentSettings.qrImageUrl && (
                      <div className="rounded-xl bg-white p-2.5 max-w-[230px] mx-auto shadow-lg">
                        <img
                          src={paymentSettings.qrImageUrl}
                          alt={`UPI QR Code for ${paymentSettings.accountHolderName || 'RD Mobile Repair Pro'}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-auto rounded-lg object-contain"
                        />
                      </div>
                    )}

                    <div className="text-center space-y-0.5">
                      {paymentSettings.accountHolderName && (
                        <p className="text-xs font-semibold text-white">
                          {paymentSettings.accountHolderName}
                        </p>
                      )}
                      <p className="text-sm font-mono font-bold text-blue-300 break-all">
                        {paymentSettings.upiId}
                      </p>
                    </div>

                    <a
                      href={`upi://pay?pa=${encodeURIComponent(paymentSettings.upiId)}&pn=${encodeURIComponent(paymentSettings.accountHolderName || 'RD Mobile Repair Pro')}&am=${encodeURIComponent(String(price))}&cu=INR&tn=${encodeURIComponent('RD Mobile Repair Pro Premium')}`}
                      className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
                    >
                      <Smartphone className="h-4 w-4" />
                      Pay ₹{price} in UPI App (GPay / PhonePe / Navi)
                    </a>

                    {paymentSettings.supportPhone && (
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs">
                        <span className="text-slate-400">
                          UPI / Help No:{' '}
                          <span className="font-mono text-slate-100 font-semibold">
                            {paymentSettings.supportPhone}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy('UPI Number', paymentSettings.supportPhone)}
                          className="text-[11px] font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                        >
                          Copy No.
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {hasBank && (
                  <div className="rounded-xl bg-[#060A12] border border-slate-800 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400">
                        <Landmark className="h-3.5 w-3.5" />
                        Bank Account Transfer
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy('Account Number', paymentSettings.accountNumber)
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 px-2.5 py-1 text-[11px] font-semibold text-slate-200 cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        Copy A/C
                      </button>
                    </div>
                    <div className="space-y-1 text-xs text-slate-300">
                      {paymentSettings.accountHolderName && (
                        <p>
                          Holder:{' '}
                          <span className="text-white font-medium">
                            {paymentSettings.accountHolderName}
                          </span>
                        </p>
                      )}
                      {paymentSettings.bankName && (
                        <p>
                          Bank:{' '}
                          <span className="text-white font-medium">
                            {paymentSettings.bankName}
                          </span>
                        </p>
                      )}
                      <p className="font-mono tabular-nums">
                        A/C:{' '}
                        <span className="text-white font-semibold">
                          {paymentSettings.accountNumber}
                        </span>
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono tabular-nums">
                          IFSC:{' '}
                          <span className="text-white font-semibold">
                            {paymentSettings.ifscCode}
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={() => handleCopy('IFSC Code', paymentSettings.ifscCode)}
                          className="text-[11px] text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                        >
                          Copy IFSC
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {!hasUpi && paymentSettings.supportPhone && (
                  <p className="text-[11px] text-slate-400">
                    Payment help: <span className="font-mono text-slate-200">{paymentSettings.supportPhone}</span>
                  </p>
                )}

                {/* Transfer Verification Form */}
                <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-slate-800/80">
                  <p className="text-xs font-semibold text-slate-300">
                    Step 2 — Enter Transfer Reference (UTR ID)
                  </p>

                  {hasUpi && hasBank && (
                    <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#060A12] border border-slate-800 p-1">
                      <button
                        type="button"
                        onClick={() => setMethod('upi')}
                        className={`min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer ${
                          method === 'upi' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Paid via UPI
                      </button>
                      <button
                        type="button"
                        onClick={() => setMethod('bank')}
                        className={`min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer ${
                          method === 'bank' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Paid via Bank
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      UTR / Transaction ID *
                    </label>
                    <input
                      type="text"
                      required
                      value={utrNumber}
                      onChange={(e) => setUtrNumber(e.target.value)}
                      placeholder="12-digit UTR or bank ref number"
                      className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Sender Name / Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. Paid from PhonePe / GPay"
                      className="w-full min-h-[42px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}

                  <button
                    type="submit"
                    className="w-full min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors cursor-pointer"
                  >
                    {currentUser
                      ? `Submit ₹${price} Transfer for Verification`
                      : 'Sign In to Submit Transfer'}
                  </button>
                </form>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
