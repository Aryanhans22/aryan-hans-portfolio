/**
 * Centralized Portfolio Data Schema for Aryan Hans Portfolio & Frontend CMS.
 *
 * ARCHITECTURE NOTE:
 * All public website sections and admin dashboard modules read from and write to
 * this unified schema so a future REST API / database layer can replace
 * `storageService.ts` without modifying UI components.
 */

export type SkillCategory =
  | 'CRM & Automation'
  | 'CMS & E-commerce'
  | 'Frontend Development'
  | 'SEO & Integrations'
  | 'Programming & Databases';

export type MediaCategory = 'profile' | 'project' | 'seo' | 'general';

export type ThemeMode = 'dark' | 'light';

export type AnimationIntensity = 'minimal' | 'balanced' | 'dynamic';

export interface SectionVisibility {
  hero: boolean;
  stats: boolean;
  about: boolean;
  skills: boolean;
  experience: boolean;
  projects: boolean;
  education: boolean;
  leadership: boolean;
  faq: boolean;
  contact: boolean;
  finalCta: boolean;
}

export interface WebsiteSettings {
  siteName: string;
  professionalTitle: string;
  logoText: string;
  footerSubtext: string;
  copyrightText: string;
  loadingAnimationEnabled: boolean;
  showAdminLink: boolean;
  autoLockMinutes: number;
  availabilityBadge: string;
  sectionVisibility: SectionVisibility;
}

export interface HeroFloatingCard {
  id: string;
  label: string;
  sublabel: string;
  icon: string;
  visible: boolean;
}

export interface HeroCTA {
  label: string;
  href: string;
  visible: boolean;
}

export interface HeroData {
  badge: string;
  headingLine1: string;
  headingHighlight1: string;
  headingLine2: string;
  headingHighlight2: string;
  description: string;
  profileImageId: string;
  showBadge: boolean;
  showSocialIcons: boolean;
  showIdentityPanel: boolean;
  showOrbitalElements: boolean;
  showStatusIndicator: boolean;
  statusText: string;
  primaryCta: HeroCTA;
  secondaryCta: HeroCTA;
  showResumeButton: boolean;
  resumeButtonLabel: string;
  floatingCards: HeroFloatingCard[];
}

export interface AboutData {
  heading: string;
  paragraphs: string[];
  profileImageId: string;
  location: string;
  currentPosition: string;
  currentCompany: string;
  experienceSummary: string;
  resumeButtonLabel: string;
  visible: boolean;
}

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  icon: string;
  visible: boolean;
  order: number;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location?: string;
  period: string;
  isCurrent: boolean;
  responsibilities: string[];
  visible: boolean;
  order: number;
}

export interface ProjectLiveLink {
  label: string;
  url: string;
}

export type ProjectFilterGroup = 'Websites' | 'Funnel & Landing Pages';

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  filterGroup?: ProjectFilterGroup;
  date: string;
  technologies: string[];
  liveUrl: string;
  secondaryUrl?: string;
  shortDescription: string;
  fullDescription: string;
  highlights: string[];
  imageId: string;
  featured: boolean;
  visible: boolean;
  order: number;
}

export interface EducationItem {
  id: string;
  title: string;
  institution: string;
  location?: string;
  period: string;
  type: 'degree' | 'certification';
  description?: string;
  visible: boolean;
  order: number;
}

export interface LeadershipItem {
  id: string;
  title: string;
  organization: string;
  location: string;
  period: string;
  description: string;
  visible: boolean;
}

export interface ContactFormLabels {
  nameLabel: string;
  namePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  subjectLabel: string;
  subjectPlaceholder: string;
  messageLabel: string;
  messagePlaceholder: string;
  submitLabel: string;
}

export type ContactDeliveryMode = 'smtp' | 'formsubmit' | 'web3forms';

export interface ContactDeliveryConfig {
  mode: ContactDeliveryMode;
  smtpEndpoint: string;
  web3formsAccessKey: string;
}

export interface ContactData {
  heading: string;
  description: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  formLabels: ContactFormLabels;
  delivery: ContactDeliveryConfig;
}

export interface SocialLinkItem {
  id: string;
  platform: string;
  label: string;
  url: string;
  icon: string;
  visible: boolean;
  order: number;
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  visible: boolean;
  order: number;
}

export interface NavigationData {
  items: NavItem[];
  resumeButtonLabel: string;
  showResumeButton: boolean;
  ctaLabel: string;
  ctaHref: string;
  showCtaButton: boolean;
}

export interface SeoData {
  pageTitle: string;
  metaDescription: string;
  keywords: string;
  ogTitle: string;
  ogDescription: string;
  ogImageId: string;
  faviconUrl: string;
}

export interface ThemeData {
  mode: ThemeMode;
  primaryAccent: string;
  secondaryAccent: string;
  primaryBg: string;
  secondaryBg: string;
  textColor: string;
  secondaryTextColor: string;
  glassOpacity: number; // e.g., 0.055
  blurIntensity: number; // px, e.g., 16
  borderRadius: number; // px, e.g., 20
  animationIntensity: AnimationIntensity;
}

export interface MediaAsset {
  id: string;
  name: string;
  url: string; // Public path or base64 data URL
  category: MediaCategory;
  alt: string;
  createdAt: string;
  isDefault?: boolean;
}

export interface ResumeData {
  fileName: string;
  fileUrl: string; // '/Aryan-Hans-Resume.pdf' or base64 data URL
  fileSizeLabel: string;
  updatedAt: string;
  downloadButtonLabel: string;
}

export interface ChangeLogEntry {
  id: string;
  module: string;
  action: string;
  timestamp: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  visible: boolean;
  order: number;
}

export interface PortfolioData {
  version: number;
  lastSavedAt: string;
  settings: WebsiteSettings;
  hero: HeroData;
  about: AboutData;
  skills: SkillItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  leadership: LeadershipItem[];
  languages: string[];
  marqueeItems: string[];
  faqs: FaqItem[];
  contact: ContactData;
  socialLinks: SocialLinkItem[];
  navigation: NavigationData;
  seo: SeoData;
  theme: ThemeData;
  media: MediaAsset[];
  resume: ResumeData;
  recentChanges: ChangeLogEntry[];
}
