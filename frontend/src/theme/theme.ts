/**
 * Премиум-тема Gift Shop.
 *
 * Палитра: расширенная бирюза (от night до light) + золото (с shimmer-оттенком)
 *          + айвори/крем для светлых секций.
 * Шрифты: Playfair Display (heading) + Cormorant Garamond Italic (display)
 *         + Manrope (body) + JetBrains Mono (метки/цифры).
 *
 * Глобальные keyframes для shimmer-gold и satin-sweep объявлены через CssBaseline,
 * чтобы их можно было использовать в любом компоненте по имени.
 */
import { createTheme, ThemeOptions } from '@mui/material/styles';

import '@fontsource/playfair-display/400.css';
import '@fontsource/playfair-display/500.css';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/700.css';

import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/300-italic.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/500-italic.css';

import '@fontsource/manrope/300.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/600.css';

import '@fontsource/jetbrains-mono/300.css';
import '@fontsource/jetbrains-mono/400.css';

// === Цветовые токены — единое место правды для всей темы ===
export const colors = {
  // Бирюза (5 оттенков)
  azure: '#5BAFB5',
  azureLight: '#E1F5EE',
  azureDark: '#2D7A7F',
  azureDeep: '#1A4F52', // для тёмных секций
  azureNight: '#0F3438', // самый глубокий, для футера/Story

  // Золото (5 оттенков, включая shimmer)
  gold: '#D4AF37',
  goldLight: '#E8C967',
  goldShimmer: '#F5DC95', // для бликов в анимациях
  goldPale: '#FFFEF5', // почти белый блик
  goldDark: '#B8973A',

  // Тёплый бекграунд
  ivory: '#FAF7F0',
  cream: '#F5EFE3',
  paper: '#FFFFFF',

  // Текст
  ink: '#1C2833',
  textDark: '#1C2833', // алиас, чтобы не ломать старые импорты
  textMuted: '#5A6470',
  whisper: '#9AA4B0',
};

// === Имена шрифтов как переменные, чтобы не повторять строки ===
export const fonts = {
  serif: '"Playfair Display", "Cormorant Garamond", Georgia, serif',
  display: '"Cormorant Garamond", "Playfair Display", Georgia, serif',
  sans: '"Manrope", -apple-system, BlinkMacSystemFont, "Helvetica", sans-serif',
  mono: '"JetBrains Mono", ui-monospace, "Courier New", monospace',
};

const themeOptions: ThemeOptions = {
  palette: {
    primary: {
      main: colors.azure,
      dark: colors.azureDark,
      light: colors.azureLight,
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: colors.gold,
      dark: colors.goldDark,
      light: colors.goldLight,
      contrastText: colors.azureNight,
    },
    background: {
      default: colors.ivory,
      paper: colors.paper,
    },
    text: {
      primary: colors.ink,
      secondary: colors.textMuted,
    },
  },

  typography: {
    fontFamily: fonts.sans,
    fontWeightLight: 300,
    fontWeightRegular: 400,
    fontWeightMedium: 500,
    fontWeightBold: 600,
    // Заголовки — Playfair Display
    h1: { fontFamily: fonts.serif, fontWeight: 500, fontSize: '3.5rem', lineHeight: 1.05, letterSpacing: '-0.01em' },
    h2: { fontFamily: fonts.serif, fontWeight: 500, fontSize: '2.5rem', lineHeight: 1.1, letterSpacing: '-0.005em' },
    h3: { fontFamily: fonts.serif, fontWeight: 500, fontSize: '2rem', lineHeight: 1.15 },
    h4: { fontFamily: fonts.serif, fontWeight: 500, fontSize: '1.5rem', lineHeight: 1.2 },
    h5: { fontFamily: fonts.serif, fontWeight: 500, fontSize: '1.25rem', lineHeight: 1.3 },
    h6: { fontFamily: fonts.serif, fontWeight: 500, fontSize: '1.1rem', lineHeight: 1.35 },
    body1: { fontWeight: 300, fontSize: '1rem', lineHeight: 1.65 },
    body2: { fontWeight: 300, fontSize: '0.9rem', lineHeight: 1.6 },
    button: {
      textTransform: 'none',
      fontWeight: 500,
      letterSpacing: '0.05em',
    },
  },

  shape: {
    borderRadius: 2, // очень острые углы — премиальнее
  },

  components: {
    // Глобальный CSS — keyframes и базовые стили
    MuiCssBaseline: {
      styleOverrides: `
        @keyframes shimmer-gold {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        @keyframes satin-sweep {
          0%, 30% { left: -150%; }
          70%, 100% { left: 150%; }
        }
        @keyframes fade-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes word-up {
          from { opacity: 0; transform: translateY(40px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shimmer-text {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        @keyframes float-orb {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(30px, -30px); }
        }
        @keyframes pulse-glow {
          0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
          50% { transform: translate(-50%, -50%) scale(1.15); opacity: 0.6; }
        }
        @keyframes rotate {
          to { transform: rotate(360deg); }
        }
        @keyframes scroll-pulse {
          0%, 100% { transform: scaleY(1); opacity: 1; }
          50% { transform: scaleY(0.4) translateY(20px); opacity: 0.3; }
        }
        @keyframes marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }

        html { scroll-behavior: smooth; }
        body { -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
        ::selection { background: ${colors.gold}; color: ${colors.azureNight}; }
      `,
    },

    MuiButton: {
      styleOverrides: {
        root: {
          paddingLeft: '28px',
          paddingRight: '28px',
          letterSpacing: '0.08em',
          fontWeight: 500,
        },
        containedPrimary: {
          boxShadow: 'none',
          background: `linear-gradient(135deg, ${colors.azureDark} 0%, ${colors.azure} 50%, ${colors.azureDark} 100%)`,
          '&:hover': {
            boxShadow: `0 0 0 1px ${colors.gold}, 0 8px 24px rgba(45, 122, 127, 0.25)`,
            background: `linear-gradient(135deg, ${colors.azureDark} 0%, ${colors.azure} 50%, ${colors.azureDark} 100%)`,
          },
        },
        outlined: {
          borderColor: 'rgba(45, 122, 127, 0.4)',
          '&:hover': {
            borderColor: colors.gold,
            background: 'rgba(212, 175, 55, 0.04)',
          },
        },
      },
    },

    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },

    MuiCard: {
      styleOverrides: {
        root: {
          border: `1px solid ${colors.cream}`,
          transition: 'border-color 0.3s, transform 0.3s, box-shadow 0.3s',
          '&:hover': {
            borderColor: colors.gold,
            transform: 'translateY(-3px)',
            boxShadow: '0 18px 48px rgba(28, 40, 51, 0.08)',
          },
        },
      },
    },

    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(250, 247, 240, 0.85)',
          color: colors.ink,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          boxShadow: 'none',
          borderBottom: `1px solid rgba(212, 175, 55, 0.15)`,
        },
      },
    },

    MuiChip: {
      styleOverrides: {
        root: {
          fontFamily: fonts.mono,
          fontWeight: 400,
          fontSize: '0.7rem',
          letterSpacing: '0.15em',
          textTransform: 'uppercase',
          borderRadius: 2,
        },
        colorPrimary: {
          backgroundColor: colors.azureLight,
          color: colors.azureDark,
        },
        colorSecondary: {
          backgroundColor: 'rgba(212, 175, 55, 0.12)',
          color: colors.goldDark,
        },
      },
    },

    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
      },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            transition: 'all 0.3s',
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: colors.gold,
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: colors.azureDark,
              borderWidth: 1,
            },
          },
          '& .MuiInputLabel-root.Mui-focused': {
            color: colors.azureDark,
          },
        },
      },
    },

    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: 'rgba(212, 175, 55, 0.2)',
        },
      },
    },
  },
};

export const theme = createTheme(themeOptions);
