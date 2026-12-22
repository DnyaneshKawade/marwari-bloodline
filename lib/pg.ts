/** Connection options shared by the site and the scripts. Supabase is reached over the internet, so it is always encrypted. Its transaction pooler (port 6543) cannot keep prepared statements. */
export const pg = (url: string) => ({ ...(/\.supabase\.(com|co)[:/]/.test(url) && { ssl: 'require' as const }), prepare: !/:6543\//.test(url) })
