import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';
import { createTheme, MantineProvider } from '@mantine/core';
import { createRoot } from 'react-dom/client';
import App from './App';

// Warm tones tuned for WCAG AA: white on [6] is 5.2:1, [9] on light backgrounds is over 6:1
const warn = ['#fff4e6', '#ffe8cc', '#ffd8a8', '#ffc078', '#ffa94d', '#ff922b', '#c2410c', '#b33c06', '#a33a00', '#9a3412'] as const;
const theme = createTheme({ colors: { warn: warn as unknown as [string, string, string, string, string, string, string, string, string, string] }, cursorType: 'pointer', primaryColor: 'violet', fontFamily: 'Inter, system-ui, -apple-system, Segoe UI, sans-serif', defaultRadius: 'md', components: { Badge: { styles: { root: { textTransform: 'none', fontWeight: 600, letterSpacing: 0 } } } } });

createRoot(document.getElementById('root')!).render(
  <MantineProvider theme={theme}>
    <App />
  </MantineProvider>,
);
