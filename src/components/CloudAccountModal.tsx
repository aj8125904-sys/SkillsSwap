import { AlertCircle, ArrowRight, Loader2, ShieldCheck, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { DEMO_MEMBERS } from '../engine/seed';

interface CloudAccountModalProps {
  rollNumber: string;
  authLoading: boolean;
  authError: string | null;
  onClose: () => void;
  onGoogleSignIn: (profile: { displayName: string; rollNumber: string; avatarUrl: string }) => void;
}

const PRESET_AVATARS = DEMO_MEMBERS.map((m) => ({
  id: m.id,
  label: m.name.split(' ')[0],
  url: m.avatarUrl,
}));

async function compressImageToDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const scale = Math.max(size / bitmap.width, size / bitmap.height);
  const dw = bitmap.width * scale;
  const dh = bitmap.height * scale;
  ctx.drawImage(bitmap, (size - dw) / 2, (size - dh) / 2, dw, dh);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.82);
}

export function CloudAccountModal({
  rollNumber,
  authLoading,
  authError,
  onClose,
  onGoogleSignIn,
}: CloudAccountModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [rollDraft, setRollDraft] = useState(rollNumber);
  const [selectedAvatar, setSelectedAvatar] = useState(PRESET_AVATARS[0].url);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose an image file (PNG, JPG, or WebP).');
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setSelectedAvatar(dataUrl);
    } catch {
      setUploadError('Could not process that photo. Try a different image.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#06122E]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-sync-modal-title"
    >
      <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#0F265B] border border-[#0B1F4B]/18 dark:border-[#3A5FA8]/70 p-6 sm:p-7 space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign-in dialog"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#54688E] dark:text-[#9EB2D6] hover:bg-[#0B1F4B]/8 dark:hover:bg-[#173574]"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1.5 pr-6">
          <p className="text-xs font-mono font-semibold text-[#4D7C0F] dark:text-[#B5F062] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Real-Time Cloud Sync</span>
          </p>
          <h2
            id="cloud-sync-modal-title"
            className="font-display-heading text-3xl text-[#0B1F4B] dark:text-[#F3F1E2]"
          >
            Sign In to SkillSwap Cloud
          </h2>
          <p className="text-xs sm:text-sm text-[#42567C] dark:text-[#B6C7E6]">
            Sync your offers, time-credit wallet, bookings, and reviews live across devices via Firebase. You can return to the 5-member peer switcher anytime.
          </p>
        </div>

        {/* Avatar Picker + Photo Upload */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#0B1F4B] dark:text-[#F3F1E2]">
              Profile Avatar
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1F4B] dark:text-[#B5F062] hover:underline"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Photo</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handlePhotoUpload(e.target.files?.[0])}
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {PRESET_AVATARS.map((av) => {
              const active = selectedAvatar === av.url;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setSelectedAvatar(av.url)}
                  title={`Select ${av.label} avatar`}
                  className={`rounded-full p-0.5 border-2 transition-transform ${
                    active
                      ? 'border-[#0B1F4B] dark:border-[#B5F062] scale-105'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={av.url}
                    alt={av.label}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                </button>
              );
            })}
            {!PRESET_AVATARS.some((a) => a.url === selectedAvatar) && (
              <div className="rounded-full p-0.5 border-2 border-[#0B1F4B] dark:border-[#B5F062]">
                <img
                  src={selectedAvatar}
                  alt="Uploaded custom avatar"
                  className="w-10 h-10 rounded-full object-cover"
                />
              </div>
            )}
          </div>
          {uploadError && (
            <p className="text-xs text-rose-600 dark:text-rose-300">{uploadError}</p>
          )}
        </div>

        {/* Roll Number & Display Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="cloud-roll-input"
              className="block text-xs font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] mb-1"
            >
              Roll Number
            </label>
            <input
              id="cloud-roll-input"
              type="text"
              value={rollDraft}
              onChange={(e) => setRollDraft(e.target.value)}
              placeholder="2601010037"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF9F3] dark:bg-[#0B1F4B] border border-[#0B1F4B]/20 dark:border-[#3457A0]/70 text-sm font-mono text-[#0B1F4B] dark:text-[#F3F1E2] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
            />
          </div>
          <div>
            <label
              htmlFor="cloud-name-input"
              className="block text-xs font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] mb-1"
            >
              Display Name (Optional)
            </label>
            <input
              id="cloud-name-input"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Uses Google name"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF9F3] dark:bg-[#0B1F4B] border border-[#0B1F4B]/20 dark:border-[#3457A0]/70 text-sm text-[#0B1F4B] dark:text-[#F3F1E2] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
            />
          </div>
        </div>

        {authError && (
          <div
            role="alert"
            className="rounded-xl p-3 border border-rose-400/60 bg-rose-50 dark:bg-rose-950/60 text-xs text-rose-900 dark:text-rose-100 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-300" />
            <span>{authError}</span>
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            data-testid="google-signin-btn"
            disabled={authLoading}
            onClick={() =>
              onGoogleSignIn({
                displayName: displayName.trim(),
                rollNumber: rollDraft.trim() || rollNumber,
                avatarUrl: selectedAvatar,
              })
            }
            className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B] hover:opacity-92 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {authLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Connecting to SkillSwap Cloud...</span>
              </>
            ) : (
              <>
                <span>Continue with Google</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-[#42567C] dark:text-[#B6C7E6] hover:underline"
          >
            Continue in Instant Multi-Member Workspace
          </button>
        </div>
      </div>
    </div>
  );
}
