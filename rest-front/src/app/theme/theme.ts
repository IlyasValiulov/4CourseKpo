import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',

    primary: {
      main: '#2196F3',
      light: '#64B5F6',
      dark: '#1976D2',
      contrastText: '#FFFFFF',
    },

    secondary: {
      main: '#EAF5FF',
      contrastText: '#333333',
    },

    background: {
      default: '#FFFFFF',
      paper: '#FFFFFF',
    },

    text: {
      primary: '#333333',
      secondary: '#757575',
    },

    error: {
      main: '#D32F2F',
    },

    success: {
      main: '#2E7D32',
    },
  },

  typography: {
    fontFamily: ['Arial', 'Helvetica', 'sans-serif'].join(','),

    h1: {
      fontSize: '2rem',
      fontWeight: 700,
    },

    h2: {
      fontSize: '1.75rem',
      fontWeight: 600,
    },

    h3: {
      fontSize: '1.5rem',
      fontWeight: 600,
    },

    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },

  shape: {
    borderRadius: 8,
  },

  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          transition: 'background-color 0.2s ease, box-shadow 0.2s ease',

          '&:hover': {
            backgroundColor: '#64B5F6',
          },
        },
      },
    },

    MuiTextField: {
      defaultProps: {
        fullWidth: true,
        size: 'medium',
      },
    },

    MuiCard: {
      styleOverrides: {
        root: {
          transition: 'box-shadow 0.2s ease, transform 0.2s ease',

          '&:hover': {
            boxShadow: '0 4px 16px rgba(33, 150, 243, 0.12)',
          },
        },
      },
    },
  },
});
