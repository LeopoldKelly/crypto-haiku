import crypto from 'crypto';

// 计算确定性 seed
const projectName = "CryptoHaiku";
const network = "sepolia";
const yearMonth = "202501";
const contractName = "CryptoHaiku.sol";
const seedString = `${projectName}${network}${yearMonth}${contractName}`;
const seed = crypto.createHash('sha256').update(seedString).digest('hex');

// 根据 seed 选择设计维度（示例）
const seedNum = parseInt(seed.substring(0, 8), 16);
const designSystem = ['Material Design 3', 'Fluent Design', 'Neumorphism', 'Glassmorphism', 'Minimal'][seedNum % 5];
const colorScheme = seedNum % 8; // 0-7 对应 A-H

export const designTokens = {
  system: designSystem,
  seed: seed,

  colors: {
    light: {
      primary: '#0891b2', // B组 (Blue/Cyan/Teal) - 专业科技风格，适合禅境
      secondary: '#06b6d4',
      accent: '#0891b2',
      background: '#ffffff',
      surface: '#f8fafc',
      text: '#0f172a',
      textSecondary: '#64748b',
      border: '#e2e8f0',
    },
    dark: {
      primary: '#22d3ee',
      secondary: '#67e8f9',
      accent: '#06b6d4',
      background: '#0f172a',
      surface: '#1e293b',
      text: '#f8fafc',
      textSecondary: '#94a3b8',
      border: '#334155',
    },
  },

  typography: {
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'], // Sans-Serif - 现代清晰
      mono: ['JetBrains Mono', 'monospace'],
    },
    scale: 1.25, // 现代清晰的字号阶梯
    sizes: {
      xs: '0.75rem',    // 12px
      sm: '0.875rem',   // 14px
      base: '1rem',     // 16px
      lg: '1.25rem',    // 20px
      xl: '1.563rem',   // 25px
      '2xl': '1.953rem', // 31px
      '3xl': '2.441rem', // 39px
    },
  },

  spacing: {
    unit: 8, // 基础间距单位 8px
  },

  borderRadius: {
    sm: '8px',  // 中等圆角，禅意而现代
    md: '12px',
    lg: '16px',
    xl: '20px',
  },

  shadows: {
    sm: '0 1px 2px rgba(0,0,0,0.05)',
    md: '0 4px 6px rgba(0,0,0,0.1)',  // 中等阴影
    lg: '0 10px 15px rgba(0,0,0,0.15)',
  },

  transitions: {
    duration: 200, // 标准动效时长
    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },

  layout: 'sidebar', // 侧边栏布局

  density: {
    compact: {
      padding: { sm: '8px 12px', md: '12px 20px', lg: '16px 28px' },
      gap: '12px',
    },
    comfortable: {
      padding: { sm: '12px 20px', md: '20px 28px', lg: '24px 36px' },
      gap: '16px',
    },
  },
};
