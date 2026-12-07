import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

export const FaqSection: React.FC = () => {
  const { data } = usePortfolio();

  const visibleFaqs = useMemo(
    () =>
      [...data.faqs]
        .filter((f) => f.visible)
        .sort((a, b) => a.order - b.order),
    [data.faqs],
  );

  const [openId, setOpenId] = useState<string | null>(() => visibleFaqs[0]?.id ?? null);

  if (!data.settings.sectionVisibility.faq || visibleFaqs.length === 0) return null;

  return (
    <section id="faq" className="py-16 sm:py-24 border-t border-white/[0.06]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Sticky Header */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <span className="label-pill mb-4">FAQ</span>
            <h2 className="font-heading text-4xl sm:text-5xl lg:text-[3.35rem] tracking-tight text-[var(--text-primary)] leading-[1.03]">
              Questions, <em className="italic text-[#eba723]">answered.</em>
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[var(--text-secondary)] max-w-md leading-relaxed">
              Clear answers on how I build GoHighLevel workflows, WordPress sites, WooCommerce stores, and custom API integrations.
            </p>
          </div>

          {/* Right Stacked Rounded Accordion Rows */}
          <div className="lg:col-span-7 space-y-3.5">
            {visibleFaqs.map((faq) => {
              const isOpen = openId === faq.id;
              return (
                <div
                  key={faq.id}
                  className={`rounded-2xl transition-colors border ${
                    isOpen
                      ? 'bg-[#15110c] border-[#e5a220]/45'
                      : 'bg-[#120f0b] border-white/10 hover:border-white/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : faq.id)}
                    aria-expanded={isOpen}
                    className="w-full px-5 sm:px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="font-poster text-lg text-[var(--accent-primary)] leading-none mt-0.5">
                        Q
                      </span>
                      <span className="text-sm sm:text-base font-medium text-[var(--text-primary)]">
                        {faq.question}
                      </span>
                    </div>

                    <span
                      className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                        isOpen
                          ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[#070605]'
                          : 'border-white/15 text-[var(--text-primary)]'
                      }`}
                    >
                      {isOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 sm:px-6 pb-5 pl-12 sm:pl-14 text-sm text-[var(--text-secondary)] leading-relaxed">
                          {faq.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
