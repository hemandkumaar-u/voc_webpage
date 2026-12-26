export const ROLE_OPTIONS = [
  { value: 'scout_guide', label: 'Scout / Guide' },
  { value: 'cub_bulbul', label: 'Cub / Bulbul' },
  { value: 'rover_ranger', label: 'Rover / Ranger' },
  { value: 'scouter_leader', label: 'Scouter / Leader' },
  { value: 'admin', label: 'Admin' },
] as const;

export const ADVANCEMENT_PATHWAYS = {
  cub_bulbul: ['Pravesh', 'Pratham Charan', 'Dwitiya Charan', 'Tritiya Charan', 'Golden Arrow'],
  scout_guide: ['Pravesh', 'Pratham Sopan', 'Dwitiya Sopan', 'Tritiya Sopan', 'Rajya Puraskar', 'Rashtrapati Award'],
  rover_ranger: ['Pravesh', 'Nipun', 'Rajya Puraskar', 'Rashtrapati Rover / Ranger'],
} as const;

export const BADGE_STAGES = [
  { value: 'pravesh', label: 'Pravesh' },
  { value: 'charan', label: 'Charan (Cub/Bulbul)' },
  { value: 'pratham_sopan', label: 'Pratham Sopan' },
  { value: 'dwitiya_sopan', label: 'Dwitiya Sopan' },
  { value: 'tritiya_sopan', label: 'Tritiya Sopan' },
  { value: 'nipun', label: 'Nipun (Rover/Ranger)' },
  { value: 'golden_arrow', label: 'Golden Arrow' },
  { value: 'rajya_puraskar', label: 'Rajya Puraskar' },
  { value: 'rashtrapati_award', label: 'Rashtrapati Award' },
  { value: 'proficiency', label: 'Proficiency Badge' },
] as const;

export const TECH_STACK_ITEMS = [
  'React 19',
  'TypeScript',
  'Vite',
  'Modular CSS3',
  'Node.js',
  'Express 5',
  'MongoDB',
  'Mongoose',
  'Cloudinary',
  'JWT Auth',
] as const;
