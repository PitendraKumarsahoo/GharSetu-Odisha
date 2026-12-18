import React, { useState } from 'react';
import { Download, Share, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'header' | 'banner' }> = ({
  variant = 'banner',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'header'
            ? 'inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#172747] px-3.5 py-2 text-[12px] font-medium text-white hover:border-[#4169F5] transition-colors whitespace-nowrap shrink-0'
            : 'btn-gradient-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold whitespace-nowrap shrink-0'
        }
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#172747] px-3.5 py-2 text-[12px] font-medium text-white hover:border-[#4169F5] transition-colors whitespace-nowrap shrink-0"
        >
          <Share className="h-3.5 w-3.5" aria-hidden="true" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/65 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-2xl border border-[#17233D]/10 bg-white p-6 text-[#17233D] shadow-2xl">
              <h3 id="ios-install-title" className="font-display text-[17px] font-bold text-[#17233D]">
                Install GharSetu Odisha on iOS
              </h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-[13px] text-[#718096]">
                <li>
                  Tap the <strong className="text-[#17233D]">Share</strong> button in the Safari toolbar.
                </li>
                <li>
                  Scroll down and tap <strong className="text-[#17233D]">Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#F1F2FC] py-2.5 text-[13px] font-semibold text-[#17233D] hover:bg-[#E4E7F9] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#F28A35] px-3.5 py-2 text-[12px] font-semibold text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Connection lost. Live listing changes require internet access.</span>
    </div>
  );
};
