/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
  ],
  // Giao diện chỉ có bản sáng: không theo chế độ tối của Windows (chữ sẽ thành trắng trên nền sáng).
  darkMode: 'class',
  theme: {
    extend: {},
  },
  plugins: [],
};
