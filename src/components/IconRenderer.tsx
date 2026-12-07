import React from 'react';
import {
  Braces,
  Briefcase,
  CalendarCheck,
  CalendarClock,
  Code2,
  Coffee,
  Cpu,
  CreditCard,
  Database,
  FileSearch,
  Filter,
  Gauge,
  GitBranch,
  Github,
  Globe,
  Grid,
  Layers,
  Layout,
  Linkedin,
  Mail,
  Paintbrush,
  Palette,
  Phone,
  Plug,
  Puzzle,
  SearchCheck,
  Send,
  Server,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Table2,
  Terminal,
  Twitter,
  Workflow,
  Youtube,
  Zap,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Braces,
  Briefcase,
  CalendarCheck,
  CalendarClock,
  Code2,
  Coffee,
  Cpu,
  CreditCard,
  Database,
  FileSearch,
  Filter,
  Gauge,
  GitBranch,
  Github,
  Globe,
  Grid,
  Layers,
  Layout,
  Linkedin,
  Mail,
  Paintbrush,
  Palette,
  Phone,
  Plug,
  Puzzle,
  SearchCheck,
  Send,
  Server,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Table2,
  Terminal,
  Twitter,
  Workflow,
  Youtube,
  Zap,
};

export const AVAILABLE_ICON_NAMES = Object.keys(ICON_MAP);

interface IconRendererProps {
  name: string;
  className?: string;
}

export const IconRenderer: React.FC<IconRendererProps> = ({ name, className = 'w-5 h-5' }) => {
  const Component = ICON_MAP[name] || Sparkles;
  return <Component className={className} />;
};
