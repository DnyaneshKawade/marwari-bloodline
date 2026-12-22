/** Connection options shared by the site and the scripts. Supabase is reached over the internet, so it is always encrypted. */
export const pg = (url: string) => /\.supabase\.(com|co)[:/]/.test(url) ? { ssl: 'require' as const } : {}
