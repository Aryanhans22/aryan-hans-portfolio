import React from 'react';
import { SkillItem } from '../types/portfolio';
import { IconRenderer } from './IconRenderer';

interface SkillCardProps {
  skill: SkillItem;
  index: number;
}

export const SkillCard: React.FC<SkillCardProps> = ({ skill }) => {
  return (
    <div
      className="group rounded-2xl bg-white/[0.03] border border-white/[0.08] px-4 py-3.5 flex items-center gap-3.5 transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-primary)]/45 hover:bg-white/[0.055] hover:shadow-[0_14px_30px_-14px_rgba(245,184,0,0.25)]"
    >
      {/* App-icon style rounded square tile */}
      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#232128] to-[#131216] border border-white/10 shadow-inner flex items-center justify-center text-[var(--accent-primary)] group-hover:text-[#FDE047] group-hover:scale-105 transition-transform shrink-0">
        <IconRenderer name={skill.icon} className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-[var(--text-primary)] truncate">{skill.name}</p>
        <p className="text-[11px] text-[var(--text-secondary)] truncate">{skill.category}</p>
      </div>
    </div>
  );
};
