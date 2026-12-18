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
            ? 'inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF0] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#172033] hover:border-[#5146E5] hover:text-[#5146E5] transition-colors whitespace-nowrap shrink-0 shadow-xs'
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
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF0] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#172033] hover:border-[#5146E5] hover:text-[#5146E5] transition-colors whitespace-nowrap shrink-0 shadow-xs"
        >
          <Share className="h-3.5 w-3.5 text-[#5146E5]" aria-hidden="true" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/50 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-[16px] border border-[#E8EAF0] bg-white p-6 text-[#172033] shadow-2xl">
              <h3 id="ios-install-title" className="font-display text-[17px] font-bold text-[#172033]">
                Install GharSetu Odisha on iOS
              </h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-[13px] text-[#64748B]">
                <li>
                  Tap the <strong className="text-[#172033]">Share</strong> button in the Safari toolbar.
                </li>
                <li>
                  Scroll down and tap <strong className="text-[#172033]">Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-gradient-primary mt-5 w-full rounded-xl py-2.5 text-[13px] font-semibold"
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
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-[#F58A35]/40 bg-[#FFF2E8] px-3.5 py-2 text-[12px] font-bold text-[#9A3412] shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#F58A35]" aria-hidden="true" />
      <span>Connection lost. Live listing changes require internet access.</span>
    </div>
  );
};
