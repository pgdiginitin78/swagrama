/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ayuDark: "#263d21",
        ayuMid: "#4a7c2c",
        ayuLight: "#8fbc8f",
        ayuBrown: "#882E2E",
        ayuTulsi: "#3f6b4f",
        ayuTulsiDark: "#263d21",
        ayuHerbal: "#e8f3e8",
        ayuSaffron: "#f4b860",
        ayuMysticBlue: "#4F5FFF",
        ayuOrange: "#d4731c",
        ayuLightBlue: "#4a90a4",
        gold: "#FFD700",

        border: "#e5e7eb",
        input: "#e5e7eb",
        ring: "#3b82f6",
        background: "#ffffff",
        foreground: "#0f172a",

        primary: {
          DEFAULT: "#0f172a",
          foreground: "#f8fafc",
        },
        secondary: {
          DEFAULT: "#f1f5f9",
          foreground: "#0f172a",
        },
        destructive: {
          DEFAULT: "#ef4444",
          foreground: "#f8fafc",
        },
        muted: {
          DEFAULT: "#f1f5f9",
          foreground: "#64748b",
        },
        accent: {
          DEFAULT: "#f1f5f9",
          foreground: "#0f172a",
        },
        popover: {
          DEFAULT: "#ffffff",
          foreground: "#0f172a",
        },
        card: {
          DEFAULT: "#ffffff",
          foreground: "#0f172a",
        },

        sidebar: {
          DEFAULT: "#f8fafc",
          foreground: "#0f172a",
          primary: "#0f172a",
          "primary-foreground": "#f8fafc",
          accent: "#f1f5f9",
          "accent-foreground": "#0f172a",
          border: "#e5e7eb",
          ring: "#3b82f6",
        },
        forest: {
          DEFAULT: "#1a4d2e",
          light: "#2d6a4f",
        },
        lime: {
          DEFAULT: "#b8e986",
          light: "#d4f1c5",
        },
        earth: {
          DEFAULT: "#8b4513",
          light: "#a0522d",
        },
        cream: {
          DEFAULT: "#faf8f3",
          dark: "#f5f1e8",
        },
        booking: {
          bg: "#f8fafc",
          surface: "#ffffff",
          primary: "#10b981",
          primaryLight: "#ecfdf5",
          primaryDark: "#059669",
          secondary: "#84cc16",
          secondaryLight: "#f7fee7",
          accent: "#f59e0b",
          accentLight: "#fffbeb",
          border: "#e2e8f0",
          text: "#1e293b",
          label: "#64748b",
          iconBg: "#f1f5f9",
        },
      },
      backgroundImage: {
        "gradient-forest": "linear-gradient(135deg, #1a4d2e 0%, #2d6a4f 100%)",
        "gradient-earth": "linear-gradient(135deg, #8b4513 0%, #a0522d 100%)",
        "gradient-lime": "linear-gradient(135deg, #b8e986 0%, #d4f1c5 100%)",
        footerBg:
          "linear-gradient(135deg, #f0e6d2 0%, #e8dcc4 25%, #d4c5a9 50%, #e8dcc4 75%, #f0e6d2 100%)",
      },
      boxShadow: {
        nature: "0 10px 40px -10px rgba(26, 77, 46, 0.3)",
        earth: "0 10px 40px -10px rgba(139, 69, 19, 0.3)",
      },
      fontFamily: {
        display: ["Inter", "sans-serif"],
        sans: ["Inter", "sans-serif"],
      },
      borderRadius: {
        lg: "0.5rem",
        md: "calc(0.5rem - 2px)",
        sm: "calc(0.5rem - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
        "wave-ltr": {
          "0%, 100%": {
            transform: "translate3d(-5%, 0, 0)",
          },
          "50%": {
            transform: "translate3d(5%, 0, 0)",
          },
        },
        "wave-rtl": {
          "0%, 100%": {
            transform: "translate3d(5%, 0, 0)",
          },
          "50%": {
            transform: "translate3d(-5%, 0, 0)",
          },
        },
        "wave-ltr-wide": {
          "0%, 100%": {
            transform: "translate3d(-6.5%, 0, 0)",
          },
          "50%": {
            transform: "translate3d(6%, 0, 0)",
          },
        },
        "wave-rtl-wide": {
          "0%, 100%": {
            transform: "translate3d(6%, 0, 0)",
          },
          "50%": {
            transform: "translate3d(-6.5%, 0, 0)",
          },
        },
        "wave-flow-ltr": {
          "0%, 100%": {
            transform: "translate3d(-5.5%, 0px, 0)",
          },
          "35%": {
            transform: "translate3d(2%, -1.5px, 0)",
          },
          "65%": {
            transform: "translate3d(5.8%, 1px, 0)",
          },
        },
        "wave-flow-rtl": {
          "0%, 100%": {
            transform: "translate3d(5.8%, 0px, 0)",
          },
          "35%": {
            transform: "translate3d(-2%, 1.5px, 0)",
          },
          "65%": {
            transform: "translate3d(-5.5%, -1px, 0)",
          },
        },
        "wave-base-ltr": {
          "0%, 100%": {
            transform: "translate3d(-3.5%, 0, 0)",
          },
          "50%": {
            transform: "translate3d(3.5%, 0, 0)",
          },
        },
        "wave-base-rtl": {
          "0%, 100%": {
            transform: "translate3d(3.5%, 0, 0)",
          },
          "50%": {
            transform: "translate3d(-3.5%, 0, 0)",
          },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "wave-a1": "wave-ltr 4.8s ease-in-out 0s infinite",
        "wave-a2": "wave-rtl 6.3s ease-in-out -1.7s infinite",
        "wave-a3": "wave-ltr-wide 7.9s ease-in-out -3.5s infinite",
        "wave-a4": "wave-rtl-wide 5.3s ease-in-out -2.4s infinite",
        "wave-a5": "wave-flow-ltr 8.7s ease-in-out -4.3s infinite",
        "wave-a6": "wave-flow-rtl 5.9s ease-in-out -0.9s infinite",
        "wave-b1": "wave-rtl 4.5s ease-in-out -1.2s infinite",
        "wave-b2": "wave-ltr 7.1s ease-in-out -3.8s infinite",
        "wave-b3": "wave-flow-rtl 8.3s ease-in-out -5.2s infinite",
        "wave-b4": "wave-flow-ltr 5.1s ease-in-out -2.1s infinite",
        "wave-b5": "wave-rtl-wide 6.7s ease-in-out -4.6s infinite",
        "wave-b6": "wave-ltr-wide 9.2s ease-in-out -1.5s infinite",
        "wave-base-1": "wave-base-ltr 6.4s ease-in-out 0s infinite",
        "wave-base-2": "wave-base-rtl 8.1s ease-in-out -2.3s infinite",
        "wave-base-3": "wave-base-ltr 5.7s ease-in-out -3.8s infinite",
        "wave-base-4": "wave-base-rtl 9.3s ease-in-out -1.4s infinite",
        "wave-base-5": "wave-base-ltr 7.4s ease-in-out -5.1s infinite",
        "wave-base-6": "wave-base-rtl 6.1s ease-in-out -4.2s infinite",
      },
    },
  },
  plugins: [],
};
