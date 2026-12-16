import React, { useState } from 'react';
import { Lock, Delete, ShieldCheck, KeyRound } from 'lucide-react';

interface PinLockScreenProps {
  mode: 'setup' | 'unlock';
  userName: string;
  expectedPin?: string;
  onUnlock: () => void;
  onSavePin: (pin: string) => void;
  onSkipSetup?: () => void;
  onForgotPin?: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  mode,
  userName,
  expectedPin,
  onUnlock,
  onSavePin,
  onSkipSetup,
  onForgotPin,
}) => {
  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isConfirmStep = mode === 'setup' && firstPin !== null;

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    setError(null);
    const next = pin + digit;
    setPin(next);

    if (next.length === 4) {
      setTimeout(() => {
        if (mode === 'unlock') {
          if (next === expectedPin) {
            setPin('');
            onUnlock();
          } else {
            setError('Incorrect PIN. Please try again.');
            setPin('');
          }
        } else {
          // setup mode
          if (!firstPin) {
            setFirstPin(next);
            setPin('');
          } else if (next === firstPin) {
            setPin('');
            setFirstPin(null);
            onSavePin(next);
          } else {
            setError('PINs did not match. Try again.');
            setFirstPin(null);
            setPin('');
          }
        }
      }, 120);
    }
  };

  const handleBackspace = () => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const title =
    mode === 'unlock'
      ? `Welcome back, ${userName.split(' ')[0]}`
      : isConfirmStep
        ? 'Confirm 4-Digit PIN'
        : 'Set 4-Digit App PIN';

  const subtitle =
    mode === 'unlock'
      ? 'Enter your 4-digit PIN to open StudyDo'
      : isConfirmStep
        ? 'Re-enter your 4-digit PIN to confirm'
        : 'Protect your syllabus checklists & study files';

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="min-h-screen bg-studydo-mesh flex items-center justify-center p-4">
      <div className="w-full max-w-sm clay-white rounded-[32px] p-6 sm:p-7 text-center space-y-6">
        <div className="flex flex-col items-center space-y-2.5">
          <div className="w-14 h-14 rounded-2xl clay-sky flex items-center justify-center text-[#2563EB]">
            {mode === 'unlock' ? <Lock className="w-7 h-7" /> : <ShieldCheck className="w-7 h-7" />}
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#181A20]">{title}</h1>
            <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
          </div>
        </div>

        {/* 4 PIN Dots */}
        <div className="flex items-center justify-center gap-4 py-1">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full transition-all duration-150 ${
                  filled
                    ? 'bg-[#2563EB] scale-110 shadow-[0_4px_10px_rgba(37,99,235,0.4)]'
                    : 'bg-[#EEF3FB] clay-groove'
                }`}
              />
            );
          })}
        </div>

        {error && (
          <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl py-2 px-3">
            {error}
          </p>
        )}

        {/* Tactile Clay Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3 max-w-[260px] mx-auto">
          {digits.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="h-14 rounded-2xl clay-white text-lg font-extrabold text-[#181A20] clay-press hover:bg-blue-50/40"
            >
              {d}
            </button>
          ))}

          <div className="flex items-center justify-center">
            {mode === 'setup' && onSkipSetup ? (
              <button
                type="button"
                onClick={onSkipSetup}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 px-2 py-2"
              >
                Skip
              </button>
            ) : (
              <KeyRound className="w-4 h-4 text-slate-300" />
            )}
          </div>

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl clay-white text-lg font-extrabold text-[#181A20] clay-press hover:bg-blue-50/40"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            className="h-14 rounded-2xl clay-lavender text-[#181A20] flex items-center justify-center clay-press"
            title="Backspace"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {mode === 'unlock' && onForgotPin && (
          <button
            type="button"
            onClick={onForgotPin}
            className="text-xs font-bold text-slate-400 hover:text-rose-600 transition"
          >
            Forgot PIN? Sign out
          </button>
        )}
      </div>
    </div>
  );
};
