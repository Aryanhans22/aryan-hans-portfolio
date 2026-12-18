import React from 'react';
import { motion } from 'framer-motion';

interface LoadingScreenProps {
  logoText: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ logoText }) => {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.22, ease: 'easeOut' } }}
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#070605] pointer-events-none"
    >
      <div aria-hidden="true" className="absolute inset-0 grain-overlay" />
      <motion.div
        initial={{ opacity: 0.6, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18 }}
        className="relative z-10 flex flex-col items-center gap-3 text-center px-6"
      >
        <span className="font-poster text-5xl sm:text-6xl gold-type tracking-wider">
          {logoText}
        </span>
        <span className="label-pill">30+ Funnels · GoHighLevel &amp; WordPress</span>

        <div className="mt-3 w-44 h-[2px] rounded-full bg-white/10 overflow-hidden">
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '0%' }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="h-full w-full bg-gradient-to-r from-[#f7cf6a] via-[#e5a220] to-[#c98a10]"
          />
        </div>
      </motion.div>
    </motion.div>
  );
};
