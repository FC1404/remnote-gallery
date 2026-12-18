import React from 'react';
const paths = {
  eyeOff: 'M3 3l18 18M6.5 6.5C4.4 7.8 2.9 9.8 2 12c1.7 4 5.3 7 10 7 2 0 3.9-.5 5.5-1.5M10 5.2a10 10 0 0 1 2-.2c4.7 0 8.3 3 10 7a14 14 0 0 1-2.1 3.3M9.9 9.9a3 3 0 0 0 4.2 4.2',
  eye: 'M2 12C3.7 8 7.3 5 12 5s8.3 3 10 7c-1.7 4-5.3 7-10 7S3.7 16 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  tiles: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  size: 'M3 5h18v14H3zM6 9h12m-3-2 3 2-3 2M9 7 6 9l3 2M6 15h4',
  zoom: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6M6.5 10h7M10 6.5v7',
  chevron: 'M9 5l7 7-7 7',
  check: 'M4 12l5 5L20 6',
  crop: 'M5 2v15a2 2 0 0 0 2 2h15M2 5h15a2 2 0 0 1 2 2v15',
  stretch: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M3 3l7 7m4 4 7 7M3 21l7-7m4-4 7-7',
  lock: 'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 10V7a5 5 0 0 1 10 0v3M12 14v3',
  unlock: 'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 10V7a5 5 0 0 1 9.8-1.4M12 14v3',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-13M10 10v7m4-7v7',
  sliders: 'M2 7h11m5 0h4M2 17h4m5 0h11M18 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M11 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  row: 'M7 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 12h10',
  type: 'M4 8V5h16v3M12 5v14m-4 0h8',
  plus: 'M5 12h14M12 5v14',
  image:
    'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 4 4 5-6 4 5M10 8a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 1 1 2.8 0',
  file: 'M6 2h8l6 6v12q0 2-2 2H6q-2 0-2-2V4q0-2 2-2ZM14 2v6h6M8 12h8M8 16h6',
  edit: 'M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM15 5l4 4',
  fit: 'M8 3H3v5M16 3h5v5M8 21H3v-5M21 16v5h-5M7 9h10v6H7Z',
  close: 'M6 6l12 12M6 18 18 6',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  moon: 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
  back: 'M20 12H4m7-7-7 7 7 7',
  dots: 'M5 12h.1M12 12h.1M19 12h.1',
};
export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={name === 'dots' ? 3.4 : 1.75}
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
