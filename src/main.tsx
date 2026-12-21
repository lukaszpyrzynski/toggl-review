import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';
import { createTheme, MantineProvider } from '@mantine/core';
import { createRoot } from 'react-dom/client';
import App from './App';

const theme = createTheme({ cursorType: 'pointer', primaryColor: 'violet', fontFamily: 'Inter, system-ui, -apple-system, Segoe UI, sans-serif', defaultRadius: 'md', components: { Badge: { styles: { root: { textTransform: 'none', fontWeight: 600, letterSpacing: 0 } } } } });

createRoot(document.getElementById('root')!).render(
  <MantineProvider theme={theme}>
    <App />
  </MantineProvider>,
);
