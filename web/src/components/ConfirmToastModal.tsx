// src/components/ConfirmToastModal.tsx
'use client';

import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDeleteModal({ isOpen, title, onConfirm, onCancel }: ConfirmDeleteModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div onClick={onCancel} className="fixed inset-0 bg-black/75 backdrop-blur-sm" />
      <div className="relative w-full max-w-sm bg-[#121622] border border-[#242e44] rounded-2xl p-5 shadow-2xl z-10">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4 text-red-400" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="confirm-modal-title" className="text-sm font-bold text-white">
              Hapus Riwayat Tontonan?
            </h3>
            <p className="text-xs text-[#94a3b8] mt-1 leading-relaxed">
              Anda yakin ingin menghapus <strong className="text-white">&ldquo;{title}&rdquo;</strong> dari database riwayat tontonan?
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            onClick={onCancel}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold text-[#a0afc2] hover:text-white bg-[#171d2b] hover:bg-[#1e2638] border border-[#253047] transition cursor-pointer"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            className="px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-[#ed1c24] hover:bg-[#ff2b33] transition cursor-pointer shadow-md shadow-[#ed1c24]/25"
          >
            Ya, Hapus
          </button>
        </div>
      </div>
    </div>
  );
}

export interface ToastMessage {
  type: 'success' | 'error';
  text: string;
}

export function ToastBanner({ toast, onClose }: { toast: ToastMessage | null; onClose: () => void }) {
  if (!toast) return null;

  const isErr = toast.type === 'error';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 max-w-sm flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-2xl text-xs font-semibold ${
        isErr
          ? 'bg-[#1f1215] border-red-500/40 text-red-200'
          : 'bg-[#101e19] border-emerald-500/40 text-emerald-200'
      }`}
    >
      {isErr ? (
        <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
      )}
      <span className="flex-1">{toast.text}</span>
      <button
        onClick={onClose}
        aria-label="Tutup notifikasi"
        className="p-1 text-white/70 hover:text-white cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
