import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './remotion/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
};
export default config;
