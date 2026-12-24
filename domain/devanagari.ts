/** Writes Hindi in English letters, the way people type it on a phone: "पुणे में काला घोड़ा" becomes "pune mein kala ghoda". The readers of questions then need to know one spelling only. */
const VOWELS: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', ऍ: 'e' }
const SIGNS: Record<string, string> = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e' }
const LETTERS: Record<string, string> = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h' }
/** Letters with a dot below, which many keyboards leave out. */
const DOTTED: Record<string, string> = { ज: 'z', फ: 'f' }
/** Words that people type in another way than they are written, or that mean the same as a word the readers know. */
const WORDS: Record<string, string> = {
  दाम: 'daam', में: 'mein', मे: 'mein', और: 'aur', या: 'ya', नर: 'stallion', सांड: 'stallion', साँड: 'stallion', घोड़ी: 'ghodi', मादा: 'mare', बछेड़ा: 'bachhera', बछेड़े: 'bachhere', बछेड़ी: 'bachheri', स्टैलियन: 'stallion', स्टेलियन: 'stallion', मेयर: 'mare', कोल्ट: 'colt', फिली: 'filly', जेल्डिंग: 'gelding', गेल्डिंग: 'gelding',
  स्टड: 'stud', सर्विस: 'service', सेवा: 'service', कवरिंग: 'covering', फीस: 'fee', चार्ज: 'charge', शुल्क: 'fee', उपलब्ध: 'available', अवेलेबल: 'available', डीएनए: 'dna', वेरिफाइड: 'verified', सत्यापित: 'verified', इंच: 'inch', सेमी: 'cm', महीने: 'mahine', साल: 'saal', वर्ष: 'varsh', उम्र: 'umar', ऊंचाई: 'unchai', ऊंचे: 'unche', ऊंचा: 'uncha', ऊंची: 'unchi', लंबे: 'lambe', लंबा: 'lamba', लंबी: 'lambi', ऊपर: 'upar', ज्यादा: 'zyada', अधिक: 'zyada', कम: 'kam', तक: 'tak', हजार: 'hazar', लाख: 'lakh', रुपये: 'rupaye', रुपए: 'rupaye', रुपया: 'rupaye', रूपये: 'rupaye', सफेद: 'safed', अबलक: 'ablak', नुकरा: 'nukra', कुमैत: 'kumed', कुमेद: 'kumed', महुआ: 'mahua', नीला: 'nila', ग्रे: 'grey', ब्लैक: 'black', व्हाइट: 'white', संजाब: 'sanjab', चम्बा: 'chamba', चंबा: 'chamba', पैदा: 'paida', जन्मे: 'paida', जन्म: 'janam', दिखाओ: 'dikhao', दिखाएँ: 'dikhao', दिखाएं: 'dikhao', चाहिए: 'chahiye', पास: 'paas', मालिक: 'malik', वाले: 'wale', वाला: 'wala', वाली: 'wali', लिए: 'liye', लिये: 'liye', नीचे: 'niche',
  // Places whose name in English letters is not how it is written in Hindi.
  पंजाब: 'punjab', गुजरात: 'gujarat', महाराष्ट्र: 'maharashtra', मध्य: 'madhya', उत्तर: 'uttar', प्रदेश: 'pradesh', दिल्ली: 'delhi', कर्नाटक: 'karnataka', बंगाल: 'bengal', पश्चिम: 'west', केरल: 'kerala', छत्तीसगढ़: 'chhattisgarh', उत्तराखंड: 'uttarakhand', उत्तराखण्ड: 'uttarakhand', झारखण्ड: 'jharkhand', आंध्र: 'andhra', बेंगलुरु: 'bangalore', मुंबई: 'mumbai',
  बाड़मेर: 'barmer', चित्तौड़गढ़: 'chittorgarh', भीलवाड़ा: 'bhilwara', झालावाड़: 'jhalawar', बांसवाड़ा: 'banswara', डूंगरपुर: 'dungarpur', हनुमानगढ़: 'hanumangarh', श्रीगंगानगर: 'ganganagar', गंगानगर: 'ganganagar', प्रतापगढ़: 'pratapgarh', प्रतापगढ: 'pratapgarh', टोंक: 'tonk', जालौर: 'jalore', चूरू: 'churu', पुष्कर: 'pushkar', कच्छ: 'kachchh', अहमदाबाद: 'ahmedabad', मेहसाणा: 'mahesana', अहमदनगर: 'ahmednagar', नासिक: 'nashik', नाशिक: 'nashik', सोलापुर: 'solapur', सांगली: 'sangli', अमृतसर: 'amritsar', लुधियाना: 'ludhiana', बठिंडा: 'bathinda', गुड़गांव: 'gurugram', इंदौर: 'indore', लखनऊ: 'lucknow', धौलपुर: 'dholpur', झुंझुनूं: 'jhunjhunu', झुंझुनू: 'jhunjhunu', राजसमंद: 'rajsamand', राजसमन्द: 'rajsamand', जलगांव: 'jalgaon', भावनगर: 'bhavnagar', जामनगर: 'jamnagar', वडोदरा: 'vadodara', संगरूर: 'sangrur', मेरठ: 'meerut', गोवा: 'goa',
}
const plain = (w: string) => w.normalize('NFD').replace(/\u093c/g, '').replace(/\u0901/g, '\u0902')
const KNOWN = new Map(Object.entries(WORDS).map(([k, v]) => [plain(k), v]))

function spell(word: string) {
  const s = [...word.normalize('NFD')], out: string[] = []
  /** Places in "out" where an "a" is only understood and not written. */
  const silent: number[] = []
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c in LETTERS) {
      const dot = s[i + 1] === '\u093c', next = s[i + (dot ? 2 : 1)]
      out.push(dot && DOTTED[c] || LETTERS[c])
      if (dot) i++
      if (next === '\u094d') i++
      else if (next !== undefined && next in SIGNS) { out.push(SIGNS[next]); i++ } else { silent.push(out.length); out.push('a') }
    } else if (c in VOWELS) out.push(VOWELS[c])
    else if (c === '\u0902' || c === '\u0901') out.push('n')
    else if (c === '\u0903') out.push('h')
    else out.push(c)
  }
  // It is not spoken at the end of a word, nor between two spoken vowels with one letter on each side: jodhapura is jodhpur.
  const vowel = (x: string | undefined) => x !== undefined && /^[aeiou]/.test(x)
  if (silent.at(-1) === out.length - 1 && out.length > 2) out[out.length - 1] = ''
  for (const at of silent.toReversed()) if (at > 1 && at < out.length - 2 && vowel(out[at - 2]) && !vowel(out[at + 1]) && vowel(out[at + 2])) out[at] = ''
  return out.join('')
}
export function inEnglishLetters(text: string) {
  if (!/[\u0900-\u097f]/.test(text)) return text
  return text.replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966)).replace(/।/g, ' ').replace(/[\u0900-\u0963\u0970-\u097f]+/g, w => KNOWN.get(plain(w)) ?? spell(w)).replace(/\bek (?=lakh|hazar)/g, '1 ')
}
