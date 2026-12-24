const P = {
  language: 'M3.5 6h9M8 3.5V6c0 4-2 7-5 8.500M5 9c1 2.500 3.500 4.500 6 5.500M12 20.500l4-10 4 10M13.500 17h5',
  settings: 'M12 15.200a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400ZM10.300 3h3.400l.5 2.500 1.800 1 2.400-.8 1.700 2.900-1.900 1.700v2.100l1.900 1.700-1.700 2.900-2.400-.8-1.800 1-.5 2.500h-3.400l-.5-2.500-1.800-1-2.400.8-1.700-2.900 1.900-1.700v-2.100L3.900 8.600l1.700-2.900 2.400.8 1.800-1Z', lock: 'M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  filter: 'M4 7h16M7 12h10M10 17h4', search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14Zm5 12 5 5', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'm5 12.5 4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6 6 18', dash: 'M7 12h10',
  phone: 'M6 3.500h3.500l1.500 4.500-2.200 1.700a12 12 0 0 0 5.500 5.500l1.700-2.200 4.500 1.500V18a2.500 2.500 0 0 1-2.500 2.500A15.500 15.500 0 0 1 3.500 6 2.500 2.500 0 0 1 6 3.500Z', chat: 'M4 20l1.300-4A8 8 0 1 1 8.300 19Z', pin: 'M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21Zm0-9a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z', rupee: 'M7 4.500h10M7 9h10M7 4.500h3.500a4.500 4.500 0 0 1 0 9H7l7 6.500', flag: 'M5.500 21V4h12l-2.500 4 2.500 4h-12', pair: 'M9 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm6 4a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
  mic: 'M12 3.500a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3ZM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3',
  ask: 'M4 5h16v11h-8l-5 4v-4H4ZM9.800 8.800a2.200 2.200 0 1 1 3 2c-.5.2-.8.5-.8 1M12 13.600v.1',
  play: 'M8 5v14l11-7Z',
  calendar: 'M5 6h14v14H5ZM5 10.500h14M9 3.500V8M15 3.500V8',
  award: 'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm-3-1-2 8 5-3 5 3-2-8',
  home: 'M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4Z', bell: 'M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15ZM10 21h4', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8.5c.8-4 3.800-5.500 7.500-5.500s6.700 1.500 7.500 5.500',
  bookmark: 'M6.5 4h11v16.5L12 16l-5.5 4.5Z', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  share: 'M12 15V4m-4 3.500L12 3.500l4 4M5 12v8h14v-8', back: 'M15 5l-7 7 7 7', next: 'm9 5 7 7-7 7', dna: 'M7 3c0 6 10 6 10 12v6M17 3c0 6-10 6-10 12v6M8.500 6h7M8.500 18h7M10 12h4', move: 'M4 9h15l-4-4M20 15H5l4 4', edit: 'M5 19h3.500L19 8.500 15.500 5 5 15.500Z', farm: 'M4 20V10l8-5 8 5v10h-5v-6H9v6Z', camera: 'M4 8h4l1.500-2.500h5L16 8h4v11H4Zm8 8.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z',
} as const
export type IconName = keyof typeof P
export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name]} /></svg>
/** The medallion, with the ear tips touching. */
// eslint-disable-next-line @next/next/no-img-element
export const Logo = ({ size = 44 }: { size?: number }) => <img src="/logo.svg?3" alt="" width={size} height={size} />
