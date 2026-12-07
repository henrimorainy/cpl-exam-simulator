import { Check } from "lucide-react";

type ToastProps = {
  message: string | null;
  nonce: number;
};

export default function Toast({ message, nonce }: ToastProps) {
  if (!message) return null;
  return (
    <div
      key={nonce}
      className="toast fixed bottom-6 z-[120] flex items-center gap-2.5 rounded-full bg-ink px-4 py-2.5 text-[12.5px] font-medium text-white shadow-[0_18px_40px_-12px_rgba(20,16,30,.55)]"
      role="status"
      aria-live="polite"
    >
      <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-400/90 text-ink">
        <Check size={11} strokeWidth={3.2} />
      </span>
      {message}
    </div>
  );
}
