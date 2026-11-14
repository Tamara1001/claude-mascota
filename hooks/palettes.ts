// Color palettes for the side panel (the panel has its own theme selector; the app theme is a separate mod).

type Pal = {
  s0: string; s1: string; s2: string; s3: string
  t1: string; t2: string; t3: string
  accent: string; danger: string; success: string; warning: string; pro: string
}

export const PALS: Record<string, Pal> = {
  neon: {
    s0: '#0c1020', s1: '#121830', s2: '#192040', s3: '#151b36',
    t1: '#e3e8f6', t2: '#bcc6e0', t3: '#929dc4',
    accent: '#ff5fa2', danger: '#ff4d5e', success: '#4fe3b0', warning: '#f3c56b', pro: '#a98bff',
  },
  violeta: {
    s0: '#170b22', s1: '#1d0f2b', s2: '#231334', s3: '#1f1130',
    t1: '#f1e4f5', t2: '#d6c0de', t3: '#a98cb8',
    accent: '#e879f9', danger: '#f4607a', success: '#7fd1b0', warning: '#e9c98a', pro: '#b79bf0',
  },
  bosque: {
    s0: '#0c1613', s1: '#111d19', s2: '#14231e', s3: '#112019',
    t1: '#e3efdc', t2: '#c0d3b8', t3: '#8fa890',
    accent: '#7fc59a', danger: '#e5766a', success: '#8fcf86', warning: '#d9c27e', pro: '#a9a4d6',
  },
  cálido: {
    s0: '#1b1210', s1: '#231815', s2: '#2a1c18', s3: '#251914',
    t1: '#f6e8d2', t2: '#dcc7ac', t3: '#aa9378',
    accent: '#e3a15e', danger: '#e5645a', success: '#9cc27a', warning: '#e3b567', pro: '#c49ae0',
  },
}
