const P = {
  search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14Zm5 12 5 5', plus: 'M12 5v14M5 12h14', check: 'm5 12.5 4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6 6 18', dash: 'M7 12h10',
  award: 'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm-3-1-2 8 5-3 5 3-2-8',
  home: 'M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4Z', bell: 'M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15ZM10 21h4', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8.5c.8-4 3.800-5.500 7.500-5.500s6.700 1.500 7.500 5.500',
  share: 'M12 15V4m-4 3.500L12 3.500l4 4M5 12v8h14v-8', back: 'M15 5l-7 7 7 7', next: 'm9 5 7 7-7 7', dna: 'M7 3c0 6 10 6 10 12v6M17 3c0 6-10 6-10 12v6M8.500 6h7M8.500 18h7M10 12h4', move: 'M4 9h15l-4-4M20 15H5l4 4', edit: 'M5 19h3.500L19 8.500 15.500 5 5 15.500Z', farm: 'M4 20V10l8-5 8 5v10h-5v-6H9v6Z', camera: 'M4 8h4l1.500-2.500h5L16 8h4v11H4Zm8 8.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z',
} as const
export type IconName = keyof typeof P
export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name]} /></svg>
/** The two inward-curving ears that only Marwari horses have. */
export const Ears = ({ size = 28 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 48 48" fill="currentColor" aria-hidden="true"><path d="M21 44C6 36 3 17 23 4c-4 9-3 15 0 21 2 5 2 12-2 19Z" /><path d="M27 44c15-8 18-27-2-40 4 9 3 15 0 21-2 5-2 12 2 19Z" /></svg>
