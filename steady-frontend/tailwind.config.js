/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#1B47DB",
        success: "#27AE60",
        warning: "#F59E0B",
        danger: "#EF4444",
        background: "#F4F7F9",
        sidebar: "#232E32",
      },
      fontFamily: {
        inter: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
