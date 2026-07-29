import type { ResumeData } from '@/lib/resume/schema'

/**
 * The only resume content an unpaid visitor's browser ever receives.
 *
 * The public gallery renders this, not the visitor's own data — which is the
 * point. There is no way to type your details into a free preview and
 * screenshot the result, because the free preview does not accept input at
 * all. It is written to look like strong, real work so the gallery still sells
 * the product.
 */
export const SAMPLE_RESUME: ResumeData = {
  basics: {
    fullName: 'Ananya Sharma',
    headline: 'Senior Product Engineer',
    email: 'ananya.sharma@example.com',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    website: 'ananyasharma.dev',
    linkedin: 'linkedin.com/in/ananyasharma',
    github: 'github.com/ananyasharma',
    summary:
      'Product engineer with six years building payment and identity systems at scale. Led the migration that cut checkout failures by 38% across 4M monthly transactions. Comfortable owning a problem end to end, from schema design through to the dashboard the support team actually uses.',
  },
  experience: [
    {
      id: 'exp1',
      company: 'Razorfin Technologies',
      role: 'Senior Product Engineer',
      location: 'Bengaluru',
      startDate: 'Mar 2022',
      endDate: '',
      current: true,
      bullets: [
        'Rebuilt the checkout retry pipeline, lifting payment success from 91.2% to 96.8% and recovering an estimated ₹4.1 crore in annualised volume.',
        'Designed the idempotency layer behind 4M monthly webhook deliveries, eliminating duplicate settlement incidents entirely.',
        'Mentored four engineers through their first production on-call rotation; two have since been promoted.',
      ],
    },
    {
      id: 'exp2',
      company: 'Nimbus Commerce',
      role: 'Product Engineer',
      location: 'Remote',
      startDate: 'Jul 2020',
      endDate: 'Feb 2022',
      current: false,
      bullets: [
        'Shipped the multi-currency catalogue that opened sales in 14 new markets within two quarters.',
        'Cut p95 API latency from 840ms to 210ms by replacing N+1 lookups with batched loaders.',
      ],
    },
    {
      id: 'exp3',
      company: 'Kettle Labs',
      role: 'Full Stack Developer',
      location: 'Pune',
      startDate: 'Jun 2019',
      endDate: 'Jun 2020',
      current: false,
      bullets: [
        'Built the internal analytics console used daily by the 30-person operations team.',
        'Introduced integration testing to a codebase that had none, taking release rollbacks from roughly one a week to two in a year.',
      ],
    },
  ],
  education: [
    {
      id: 'edu1',
      institution: 'BMS College of Engineering',
      degree: 'B.E.',
      field: 'Computer Science',
      startDate: '2015',
      endDate: '2019',
      score: '8.7 CGPA',
    },
  ],
  skills: [
    {
      id: 'sk1',
      category: 'Languages',
      items: ['TypeScript', 'Python', 'Go', 'SQL'],
    },
    {
      id: 'sk2',
      category: 'Platform',
      items: ['PostgreSQL', 'Redis', 'Kafka', 'AWS', 'Docker'],
    },
    {
      id: 'sk3',
      category: 'Practice',
      items: ['System design', 'Incident response', 'Technical writing'],
    },
  ],
  projects: [
    {
      id: 'pr1',
      name: 'Ledgerlite',
      description:
        'Open-source double-entry ledger for small fintechs. 1.8k stars and used in production by three companies.',
      link: 'github.com/ananyasharma/ledgerlite',
      tech: ['Go', 'PostgreSQL'],
    },
    {
      id: 'pr2',
      name: 'UPI Reconciliation Toolkit',
      description:
        'Command line tool that reconciles UPI settlement files against internal ledgers. Adopted by two payment teams to close books in hours instead of days.',
      link: 'github.com/ananyasharma/upi-recon',
      tech: ['Python', 'DuckDB'],
    },
  ],
  certifications: [
    {
      id: 'ce1',
      name: 'AWS Solutions Architect — Associate',
      issuer: 'Amazon Web Services',
      date: '2023',
      link: '',
    },
    {
      id: 'ce2',
      name: 'Certified Kubernetes Application Developer',
      issuer: 'Cloud Native Computing Foundation',
      date: '2022',
      link: '',
    },
  ],
  sectionOrder: [
    'summary',
    'experience',
    'skills',
    'education',
    'projects',
    'certifications',
  ],
}
