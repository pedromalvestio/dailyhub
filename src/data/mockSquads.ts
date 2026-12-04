import { Squad } from '../types';

export const INITIAL_SQUADS: Squad[] = [
  {
    id: 'squad-growth',
    name: 'Growth & Core Platform',
    description: 'Time responsável pelas features de onboarding e core',
    participants: [
      {
        id: 'user-1',
        name: 'Pedro Silva',
        role: 'Tech Lead',
        isMandatory: true,
        avatarColor: '#6366f1', // Indigo
        initials: 'PS',
      },
      {
        id: 'user-2',
        name: 'Mariana Costa',
        role: 'Frontend Dev',
        isMandatory: true,
        avatarColor: '#ec4899', // Pink
        initials: 'MC',
      },
      {
        id: 'user-3',
        name: 'Lucas Almeida',
        role: 'Backend Dev',
        isMandatory: true,
        avatarColor: '#3b82f6', // Blue
        initials: 'LA',
      },
      {
        id: 'user-4',
        name: 'Beatriz Santos',
        role: 'QA Engineer',
        isMandatory: true,
        avatarColor: '#10b981', // Emerald
        initials: 'BS',
      },
      {
        id: 'user-5',
        name: 'Rodrigo Lima',
        role: 'Product Owner',
        isMandatory: false,
        avatarColor: '#f59e0b', // Amber
        initials: 'RL',
      },
      {
        id: 'user-6',
        name: 'Camila Duarte',
        role: 'UI/UX Designer',
        isMandatory: false,
        avatarColor: '#8b5cf6', // Violet
        initials: 'CD',
      },
    ],
  },
  {
    id: 'squad-mobile',
    name: 'Mobile App Squad',
    description: 'Daily do aplicativo iOS e Android',
    participants: [
      {
        id: 'm-1',
        name: 'Gabriel Martins',
        role: 'iOS Specialist',
        isMandatory: true,
        avatarColor: '#0ea5e9',
        initials: 'GM',
      },
      {
        id: 'm-2',
        name: 'Aline Ferreira',
        role: 'Android Specialist',
        isMandatory: true,
        avatarColor: '#14b8a6',
        initials: 'AF',
      },
      {
        id: 'm-3',
        name: 'Thiago Nogueira',
        role: 'Scrum Master',
        isMandatory: false,
        avatarColor: '#f43f5e',
        initials: 'TN',
      },
    ],
  },
];
