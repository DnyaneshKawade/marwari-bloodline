/** The rules of the studbook, in simple words. Hindi and English say the same; a rule changed in one has to be changed in the other. */
export type TermsText = {
  title: string; changed: string; other: string; intro: string; rules: { head: string; lines: string[] }[]
  contact: { head: string; lines: string[]; dummy: string }
}
/** An address at example.com belongs to nobody, so nobody would read a complaint sent there. */
export const isDummy = (email: string) => /@example\.com$/i.test(email)

export const TERMS: Record<'en' | 'hi', TermsText> = {
  en: {
    title: 'Terms', changed: 'Last changed: 23 December 2026', other: 'हिन्दी में पढ़ें',
    intro: 'By registering, you agree to these rules. They keep the records of Marwari horses honest.',
    rules: [
      { head: 'What the studbook is', lines: ['Members write the records. Marwari Studbook is not a government register or a breed society, and a record here does not prove in law who owns a horse.', '"Verified" means that the owner of the sire or dam, or admin, has confirmed it here. It is not a guarantee. See the horse and its papers before you buy or breed.', 'Sales and coverings are agreed between the owners. We take no part in them and take no money for them.'] },
      { head: 'Your account', lines: ['You must be 18 or older. Use your real name and your own mobile number, and keep your password to yourself.', 'Admin approves each new member.'] },
      { head: 'What you may write', lines: ['Write only what you believe to be true. You may list a horse that you do not own, with the name of its real owner.', 'Do not list the same horse twice, invent a bloodline, or claim a horse that is not yours.', 'Do not post anything unlawful, obscene, insulting or false about a person, anything that pretends to be somebody else, or private details of others.'] },
      { head: 'Photos', lines: ['Upload only photos that you took or may use, and only of that horse. You keep your rights in them, and allow us to show them on this site and in the pictures shared from it.', 'If somebody uses your photo without asking, report it and we will check it.'] },
      { head: 'No copying of the studbook', lines: ['Look at the records and share links as you like. Do not copy records or photos in bulk, collect them with a program, or build another site or list from them.', 'We note how many horses each member opens. Whoever copies in bulk is blocked.'] },
      { head: 'Wrong records', lines: ['Owners can correct their own horses on the Edit page.', 'For any other horse, use "Report a mistake" on its page. Admin checks it, and can correct or hide a record.', 'Changes of parents, owner and verified marks stay visible in the list of changes of a horse.'] },
      { head: 'When two people disagree', lines: ['A sire or dam is confirmed by the member who owned it at that time. If that owner is not known, admin decides.', 'If two people claim the same horse, admin may ask both for papers, photos or a DNA report, and decides from them what the studbook shows.', 'This decision is only about the studbook. A dispute about ownership or money belongs in court or with the police.'] },
      { head: 'Deleting', lines: ['You can remove a horse that you listed by mistake. A horse with foals or confirmed coverings stays, because the bloodline of other horses depends on it.', 'To close your account, write to the complaints contact below. We then remove your login, mobile number and email. Horses and their bloodlines stay in the studbook.'] },
      { head: 'If the rules are broken', lines: ['We can remove the entry, or block the member and tell them the reason. We report crimes where the law asks for it.'] },
      { head: 'Changes to these rules', lines: ['When a rule changes, the date at the top changes too, and members see a notice on the site.'] },
    ],
    contact: { head: 'Complaints', lines: ['Write to us about a record, a photo or a member. Send the link of the page and say what is wrong.', 'We confirm that we have your complaint within 24 hours and answer it within 7 days. A request to remove something unlawful is decided within 36 hours, and private or fake pictures of a person within 2 hours.', "If you do not agree with our answer, you can appeal to the Government of India's Grievance Appellate Committee within 30 days."],
      dummy: 'This address does not work yet. Until it does, use "Report a mistake" on the page of the horse.' },
  },
  hi: {
    title: 'नियम', changed: 'आखिरी बदलाव: 23 दिसंबर 2026', other: 'Read in English',
    intro: 'रजिस्टर करने पर आप इन नियमों को मानते हैं। इनसे मारवाड़ी घोड़ों का रिकॉर्ड सच्चा रहता है।',
    rules: [
      { head: 'यह स्टडबुक क्या है', lines: ['रिकॉर्ड सदस्य लिखते हैं। Marwari Studbook सरकारी रजिस्टर या ब्रीड सोसाइटी नहीं है, और यहाँ का रिकॉर्ड कानून में मालिकी का सबूत नहीं है।', '"सत्यापित" का मतलब है कि पिता या माँ के मालिक ने, या एडमिन ने, यहाँ इसकी पुष्टि की है। यह गारंटी नहीं है। खरीदने या प्रजनन से पहले घोड़ा और उसके कागज़ खुद देखें।', 'बिक्री और कवरिंग मालिक आपस में तय करते हैं। हम उसमें शामिल नहीं होते और उसके पैसे नहीं लेते।'] },
      { head: 'आपका खाता', lines: ['आपकी उम्र 18 साल या उससे ज़्यादा होनी चाहिए। अपना असली नाम और अपना ही मोबाइल नंबर दें, और पासवर्ड किसी को न बताएँ।', 'हर नए सदस्य को एडमिन मंज़ूरी देता है।'] },
      { head: 'आप क्या लिख सकते हैं', lines: ['वही लिखें जिसे आप सच मानते हैं। जो घोड़ा आपका नहीं है, उसे भी असली मालिक के नाम के साथ जोड़ सकते हैं।', 'एक घोड़ा दो बार न जोड़ें, झूठी वंशावली न लिखें, और जो घोड़ा आपका नहीं है उसे अपना न बताएँ।', 'गैरकानूनी, अश्लील, अपमानजनक या किसी के बारे में झूठी बात न डालें। किसी और के नाम से न लिखें, और दूसरों की निजी जानकारी न डालें।'] },
      { head: 'फ़ोटो', lines: ['वही फ़ोटो डालें जो आपने खींची है या जिसे इस्तेमाल करने की आपको इजाज़त है, और उसी घोड़े की। फ़ोटो पर हक आपका ही रहता है। आप हमें उसे इस साइट पर और यहाँ से शेयर होने वाली तस्वीरों में दिखाने की इजाज़त देते हैं।', 'कोई बिना पूछे आपकी फ़ोटो लगाए, तो हमें बताएँ। हम जाँच करेंगे।'] },
      { head: 'स्टडबुक की नकल मना है', lines: ['रिकॉर्ड देखें और लिंक शेयर करें, इसमें कोई रोक नहीं है। पर रिकॉर्ड या फ़ोटो थोक में कॉपी न करें, किसी प्रोग्राम से इकट्ठा न करें, और उनसे दूसरी साइट या सूची न बनाएँ।', 'कौन सा सदस्य कितने घोड़े खोलता है, हम इसकी गिनती रखते हैं। थोक में नकल करने वाले को ब्लॉक किया जाता है।'] },
      { head: 'गलत रिकॉर्ड', lines: ['मालिक अपने घोड़े की जानकारी "बदलें" दबाकर खुद ठीक कर सकते हैं।', 'दूसरे घोड़े के लिए उसके पेज पर "ग़लती की शिकायत करें" दबाएँ। एडमिन जाँच करता है, और रिकॉर्ड ठीक कर सकता है या छिपा सकता है।', 'माता-पिता, मालिक और सत्यापित निशान के बदलाव घोड़े के बदलावों की सूची में दिखते रहते हैं।'] },
      { head: 'जब दो लोग सहमत न हों', lines: ['पिता या माँ की पुष्टि वही सदस्य करता है जो उस समय उसका मालिक था। मालिक पता न हो तो एडमिन फैसला करता है।', 'दो लोग एक ही घोड़े को अपना बताएँ, तो एडमिन दोनों से कागज़, फ़ोटो या DNA रिपोर्ट माँग सकता है, और उन्हें देखकर तय करता है कि स्टडबुक में क्या दिखेगा।', 'यह फैसला सिर्फ़ स्टडबुक के लिए है। मालिकी या पैसे का झगड़ा अदालत या पुलिस का मामला है।'] },
      { head: 'हटाना', lines: ['गलती से जोड़ा घोड़ा आप हटा सकते हैं। जिस घोड़े के बच्चे या पक्की कवरिंग दर्ज है, वह रहेगा, क्योंकि दूसरे घोड़ों की वंशावली उस पर टिकी है।', 'खाता बंद करने के लिए नीचे दिए शिकायत संपर्क पर लिखें। तब हम आपका लॉगिन, मोबाइल नंबर और ईमेल हटा देते हैं। घोड़े और उनकी वंशावली स्टडबुक में रहते हैं।'] },
      { head: 'नियम तोड़ने पर', lines: ['हम वह जानकारी हटा सकते हैं, या सदस्य को ब्लॉक करके उसे वजह बता सकते हैं। जहाँ कानून कहता है, वहाँ हम अपराध की सूचना देते हैं।'] },
      { head: 'नियमों में बदलाव', lines: ['नियम बदलने पर ऊपर की तारीख भी बदलती है, और सदस्यों को साइट पर सूचना दिखती है।'] },
    ],
    contact: { head: 'शिकायत', lines: ['किसी रिकॉर्ड, फ़ोटो या सदस्य के बारे में हमें लिखें। पेज का लिंक भेजें और बताएँ कि क्या गलत है।', 'शिकायत मिलने की खबर हम 24 घंटे में देते हैं और जवाब 7 दिन में। गैरकानूनी चीज़ हटाने की माँग पर 36 घंटे में, और किसी इंसान की निजी या नकली तस्वीर पर 2 घंटे में फैसला करते हैं।', 'हमारे जवाब से सहमत न हों, तो 30 दिन में भारत सरकार की Grievance Appellate Committee में अपील कर सकते हैं।'],
      dummy: 'यह पता अभी काम नहीं करता। तब तक घोड़े के पेज पर "ग़लती की शिकायत करें" का इस्तेमाल करें।' },
  },
}
