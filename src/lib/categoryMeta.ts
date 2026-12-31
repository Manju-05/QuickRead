import { NewsCategory } from '@/types/news';

export type CardLayoutVariant = 'job' | 'opportunity' | 'editorial';

export function getCategoryLayoutVariant(
  category: NewsCategory
): CardLayoutVariant {
  if (category === 'Govt Jobs' || category === 'IT & Jobs') return 'job';
  if (category === 'Hackathons' || category === 'Internships') {
    return 'opportunity';
  }
  return 'editorial';
}

export function getCategoryBulletLabels(
  category: NewsCategory
): [string, string, string] {
  switch (category) {
    case 'Govt Jobs':
      return ['Sector & Board', 'Qualification', 'Dates & Official Updates'];
    case 'IT & Jobs':
      return ['Role & Type', 'Location & Pay', 'How to Apply'];
    case 'Hackathons':
      return ['Format & Host', 'Eligibility', 'Rewards & Timeline'];
    case 'Internships':
      return ['Track & Mode', 'Eligibility', 'Selection & Tips'];
    case 'AI Models':
      return ['Release', 'Performance', 'Use It For'];
    case 'Agents':
      return ['Capability', 'Impact', 'Watch Out'];
    case 'New Languages':
      return ['New Feature', 'Why Switch', 'Best Fit'];
    case 'Dev Tools':
      return ['What Shipped', 'DX Gain', 'Try It'];
    case 'Trending on X/HN':
    default:
      return ['The Buzz', 'Signal', 'Worth Exploring'];
  }
}
