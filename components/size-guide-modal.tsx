'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { SizeChart } from '@/types';
import { optimizeCloudinaryUrl } from '@/lib/utils';

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SizeGuideModal({ isOpen, onClose }: SizeGuideModalProps) {
  const [charts, setCharts] = useState<SizeChart[] | null>(null);
  const [error, setError] = useState('');

  // Load charts the first time the popup opens
  useEffect(() => {
    if (!isOpen || charts !== null) return;
    const load = async () => {
      try {
        setError('');
        const response = await fetch('/api/size-charts', { cache: 'no-store' });
        if (!response.ok) throw new Error();
        setCharts((await response.json()) as SizeChart[]);
      } catch {
        setError('Size guide could not be loaded.');
      }
    };
    load();
  }, [isOpen, charts]);

  // Close on Escape and lock background scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-110 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Size guide"
        >
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl max-h-[90vh] flex flex-col bg-background border border-border shadow-2xl"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-border">
              <h2 className="text-[10px] uppercase tracking-[0.3em] font-bold">Size Guide</h2>
              <button
                onClick={onClose}
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Close size guide"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-10">
              {error ? (
                <p className="text-sm text-red-500 text-center py-12">{error}</p>
              ) : charts === null ? (
                <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground text-center py-12 animate-pulse">
                  Loading size guide...
                </p>
              ) : charts.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-12">
                  No size charts available yet.
                </p>
              ) : (
                charts.map((chart) => (
                  <div key={chart._id}>
                    {chart.title && (
                      <h3 className="text-xs uppercase tracking-[0.2em] font-bold mb-4">{chart.title}</h3>
                    )}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={optimizeCloudinaryUrl(chart.imageUrl)}
                      alt={chart.title || 'Size chart'}
                      loading="lazy"
                      className="w-full h-auto border border-border"
                    />
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
