export interface HeroStat {
  id: string;
  value: string;
  label: string;
}

export interface BrandConfig {
  name: string;
  pillars: string[];
  tagline: string;
  businessTagline: string;
  city: string;
  phones: string[];
  whatsappNumber: string;
  email: string;
  instagramHandle: string;
  instagramUrl: string;
  youtubeUrl: string;
  announcementEnabled: boolean;
  announcementText: string;
}

export interface HeroConfig {
  badge: string;
  headlineLine1: string;
  headlineLine2: string;
  headlineAccent: string;
  subheadline: string;
  primaryCta: string;
  secondaryCta: string;
  featuredReelId: string;
  stats: HeroStat[];
}

export interface ServiceItem {
  id: string;
  category: 'event' | 'digital';
  title: string;
  shortDesc: string;
  storyHook: string;
  storyBeats: [string, string, string];
  turnaround: string;
  startingPrice: string;
  icon: string;
  featured: boolean;
  visible: boolean;
}

export interface ReelItem {
  id: string;
  title: string;
  client: string;
  category: string;
  location: string;
  duration: string;
  views: string;
  posterUrl: string;
  videoUrl: string;
  externalUrl: string;
  storySummary: string;
  editTags: string[];
  featured: boolean;
  visible: boolean;
}

export interface ProcessChapter {
  id: string;
  number: string;
  phase: 'SHOOT' | 'EDIT' | 'CREATE';
  pillarTitle: string;
  headline: string;
  story: string;
  metricsLabel: string;
  gearNotes: string[];
}

export interface PackageItem {
  id: string;
  name: string;
  badge: string;
  price: string;
  subtitle: string;
  delivery: string;
  features: string[];
  popular: boolean;
  visible: boolean;
}

export interface TestimonialItem {
  id: string;
  clientName: string;
  eventOrBrand: string;
  location: string;
  quote: string;
  impactBadge: string;
  rating: number;
  visible: boolean;
}

export interface SectionVisibility {
  showHero: boolean;
  showServices: boolean;
  showPortfolio: boolean;
  showEditingBay: boolean;
  showProcess: boolean;
  showPackages: boolean;
  showTestimonials: boolean;
  showDigitalCard: boolean;
  showBooking: boolean;
}

export interface BookingInquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  serviceType: string;
  eventDate: string;
  location: string;
  budget: string;
  storyBrief: string;
  status: 'new' | 'contacted' | 'booked' | 'completed' | 'archived';
  notes: string;
  createdAt: string;
}

export interface EditingBayConfig {
  rawVideoUrl: string;
  finalVideoUrl: string;
  posterUrl: string;
  title: string;
  subtitle: string;
}

export interface SiteData {
  brand: BrandConfig;
  hero: HeroConfig;
  editingBay?: EditingBayConfig;
  reelCategories?: string[];
  services: ServiceItem[];
  reels: ReelItem[];
  processChapters: ProcessChapter[];
  packages: PackageItem[];
  testimonials: TestimonialItem[];
  sections: SectionVisibility;
  updatedAt: string;
}
