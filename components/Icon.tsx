const P = {
  tree: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
  // A speech bubble with a spark, for the assistant.
  spark: 'M12.500 4.500H6a2.500 2.500 0 0 0-2.500 2.500v13.500l4-3H18a2.500 2.500 0 0 0 2.500-2.500v-2M8 10h4M8 13.500h7M18.500 2.500c.4 2.400 1.200 3.200 3.500 3.500-2.300.4-3.100 1.200-3.500 3.500-.4-2.300-1.200-3.100-3.500-3.500 2.300-.3 3.100-1.100 3.500-3.500Z',
  language: 'M3.5 6h9M8 3.5V6c0 4-2 7-5 8.500M5 9c1 2.500 3.500 4.500 6 5.500M12 20.500l4-10 4 10M13.500 17h5',
  more: 'M5 12h.01M12 12h.01M19 12h.01', less: 'M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6zM4 4l16 16',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0zM6 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0z', lock: 'M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  filter: 'M4 7h16M7 12h10M10 17h4', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.2 16.2 21 21', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'M4 12.5l5.5 5.5L20 7', x: 'M6 6l12 12M18 6 6 18', dash: 'M7 12h10',
  phone: 'M6 3.500h3.500l1.500 4.500-2.200 1.700a12 12 0 0 0 5.500 5.500l1.700-2.200 4.500 1.500V18a2.500 2.500 0 0 1-2.500 2.500A15.500 15.500 0 0 1 3.500 6 2.500 2.500 0 0 1 6 3.500Z', chat: 'M4 5h16v11H11l-5 4v-4H4z', pin: 'M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21Zm0-9a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z', rupee: 'M7 4.500h10M7 9h10M7 4.500h3.500a4.500 4.500 0 0 1 0 9H7l7 6.500', flag: 'M5.500 21V4h12l-2.500 4 2.500 4h-12', pair: 'M9 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm6 4a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
  mic: 'M12 4a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-5 0v-5A2.5 2.5 0 0 1 12 4zM6 11.5a6 6 0 0 0 12 0M12 17.5V21',
  ask: 'M4 5h16v11h-8l-5 4v-4H4ZM9.800 8.800a2.200 2.200 0 1 1 3 2c-.5.2-.8.5-.8 1M12 13.600v.1',
  play: 'M8 5v14l11-7Z',
  calendar: 'M5 6h14v14H5ZM5 10.500h14M9 3.500V8M15 3.500V8',
  approve: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17ZM8 12.300l2.800 2.800L16.200 9.600',
  award: 'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm-3-1-2 8 5-3 5 3-2-8',
  home: 'M3.5 10.5 12 3.5l8.5 7V20.5h-6v-6h-5v6h-6z', bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8.5c.8-4 3.800-5.500 7.500-5.500s6.700 1.500 7.500 5.500',
  bookmark: 'M6 4h12v17l-6-4.5L6 21z', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  share: 'M12 15V4M8 7.5l4-4 4 4M5 12v8h14v-8', back: 'M15 5l-7 7 7 7', next: 'm9 5 7 7-7 7', dna: 'M7 3c0 6 10 6 10 12v6M17 3c0 6-10 6-10 12v6M8.500 6h7M8.500 18h7M10 12h4', move: 'M4 9h15l-4-4M20 15H5l4 4', edit: 'M5 19h3.500L19 8.500 15.500 5 5 15.500Z', farm: 'M4 20V10l8-5 8 5v10h-5v-6H9v6Z', camera: 'M4 8h4l1.500-2.500h5L16 8h4v11H4Zm8 8.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z',
} as const
export type IconName = keyof typeof P
export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name]} /></svg>
/** The medallion, with the ear tips touching. */
// eslint-disable-next-line @next/next/no-img-element
export const Logo = ({ size = 44 }: { size?: number }) => <img src="/logo.svg?3" alt="" width={size} height={size} />
