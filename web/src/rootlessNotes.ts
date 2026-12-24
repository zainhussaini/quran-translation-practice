/**
 * Plain-English learning explanations for the most frequent rootless words
 * (particles, prepositions, pronouns, demonstratives, etc.) in the Quran.
 * Key format: `${lemma}|${tag}` matching Quranic Arabic Corpus morphology tags.
 * Covers ~89% of all rootless word occurrences across the Quran.
 */
const NOTES_BY_LEMMA_TAG: Record<string, string> = {
  // Prepositions
  'min|P':
    'مِن (min) = "from", "of", or "out of" (often "some of"). Note the kasra—don’t confuse it with مَن (man, "who / whoever").',
  'fiY|P':
    'فِي (fī) = "in", "inside", or "about/concerning". Turns the following noun into the genitive case (kasra ending).',
  'EalaY`|P':
    'عَلَىٰ (ʿalā) = "on", "upon", "over", or "against". Often expresses obligation or burden (e.g., عَلَيْكُمْ = "upon you").',
  '<ilaY`|P':
    'إِلَىٰ (ilā) = "to" or "toward" (direction or destination). With a pronoun suffix it becomes إِلَيْكَ (ilayka, "to you").',
  'Ean|P':
    'عَن (ʿan) = "from", "about", or "away from". Often paired with turning away, asking about, or forgiving someone.',
  'Hat~aY`|P':
    'حَتَّىٰ (ḥattā) = "until" (time/limit) or "so that" (purpose).',
  'maE|LOC':
    'مَعَ (maʿa) = "with" or "along with" (accompaniment).',

  // inna & accusative particles
  '<in~|ACC':
    'إِنَّ (inna) = "indeed", "surely", or "verily" — adds strong emphasis at the start of a statement. Notice the shadda + fatha; compare with إِنْ (in, "if").',
  '>an~|ACC':
    'أَنَّ (anna) = "that" — introduces a factual clause (usually after verbs like "know", "see", or "say"). Notice the shadda; compare with أَنْ (an, "to / that" before a verb).',
  'laEal~|ACC':
    'لَعَلَّ (laʿalla) = "so that perhaps" / "maybe" / "in order that" — expresses hope or expected outcome.',

  // Relative pronouns & subordinators
  '{l~a*iY|REL':
    'الَّذِي (alladhī) = "the one who / which / that". Changes for gender and number: الَّتِي (fem.), الَّذِينَ (masc. pl., "those who").',
  'maA|REL':
    'مَا (mā) = "what" or "whatever / that which". Context distinguishes it from the negative مَا ("not").',
  'man|REL':
    'مَن (man) = "who" or "whoever / the one who". Note the fatha—don’t confuse it with مِن (min, "from").',
  '>an|SUB':
    'أَن (an) = "to" or "that" — usually precedes a present-tense verb and puts it in the subjunctive mood (fatha ending).',

  // Negation & prohibition
  'laA|NEG':
    'لَا (lā) = "no" or "not". Negates a statement or a present/future action (e.g., لَا تَأْخُذُهُ = "does not overtake Him"). With a noun, it often means "there is no …".',
  'laA|PRO':
    'لَا (lā) = "do not!" — a command prohibiting an action (unlike the descriptive "not"). It puts the following verb in the jussive mood.',
  'maA|NEG':
    'مَا (mā) = "not" — most commonly negates a past-tense verb (e.g., مَا كَانَ = "was not"). Context separates it from مَا ("what").',
  'lam|NEG':
    'لَمْ (lam) = "did not" — followed by a present-tense verb form, but gives it a **past** negative meaning (e.g., لَمْ يَلِدْ = "He did not beget").',
  'lan|NEG':
    'لَنْ (lan) = "will never / will not" — strong negation of a **future** action.',
  '<in|NEG':
    'إِنْ (in) = "not" — a rarer negative use of إِنْ, often paired with إِلَّا ("except") to mean "only / nothing but".',

  // Restriction / exception
  '<il~aA|RES':
    'إِلَّا (illā) = "except" or "unless". Often follows a negation (لَا … إِلَّا) to express exclusivity ("none … except").',
  '<il~aA|EXP':
    'إِلَّا (illā) = "except" or "unless". Often follows a negation (لَا … إِلَّا) to express exclusivity ("none … except").',

  // Pronouns
  'huwa|PRON': 'هُوَ (huwa) = "he" or "it" (standalone 3rd-person masculine singular pronoun).',
  'hiy|PRON': 'هِيَ (hiya) = "she" or "it" (standalone 3rd-person feminine singular pronoun).',
  'humo|PRON': 'هُمْ (hum) = "they / them" (3rd-person masculine plural pronoun).',
  'hum|PRON': 'هُمْ (hum) = "they / them" (3rd-person masculine plural pronoun).',
  'humu|PRON': 'هُمُ (humu) = "they / them" (variant vowelization before a joining alif).',
  'hu,|PRON': 'ـهُ (-hu) = "him / his / it" (attached pronoun suffix on a verb, noun, or preposition).',
  'hi.|PRON': 'ـهِ (-hi) = "him / his / it" (same as ـهُ, shifted to kasra for smooth pronunciation after i/y sounds).',
  'haA|PRON': 'ـهَا (-hā) = "her / its / it" (attached 3rd-person feminine singular pronoun; also used for non-human plurals).',
  'kumo|PRON': 'ـكُمْ (-kum) = "you / your" (2nd-person masculine plural attached pronoun).',
  '>antumo|PRON': 'أَنْتُمْ (antum) = "you" (standalone 2nd-person masculine plural pronoun).',
  '>anta|PRON': 'أَنْتَ (anta) = "you" (standalone 2nd-person masculine singular pronoun).',
  'naHonu|PRON': 'نَحْنُ (naḥnu) = "we" (standalone 1st-person plural pronoun).',
  '>anaA|PRON': 'أَنَا (anā) = "I" (standalone 1st-person singular pronoun).',

  // Demonstratives
  '*a`lik|DEM':
    'ذَٰلِكَ (dhālika) = "that" (pointing to something distant or elevated in status/importance).',
  'ha`*aA|DEM':
    'هَٰذَا (hādhā) = "this" (masculine singular demonstrative; feminine is هَٰذِهِ).',
  '>uwla`^}ik|DEM':
    'أُولَٰئِكَ (ulāʾika) = "those" (plural demonstrative—often emphasizes a specific group just described).',

  // Conditionals & time
  '<in|COND':
    'إِنْ (in) = "if" (introduces a possible condition). Note the sukun—don’t confuse it with إِنَّ (inna, "indeed").',
  'law|COND':
    'لَوْ (law) = "if" (usually a hypothetical or contrary-to-fact condition: "if only / if they had…").',
  'man|COND':
    'مَن (man) = "whoever" (starts a conditional sentence: "whoever does X, then Y").',
  '<i*aA|T':
    'إِذَا (idhā) = "when / whenever" — usually refers to a **future** or expected event (e.g., on the Day of Judgment).',
  '<i*|T':
    'إِذْ (idh) = "when" (literally "[remember] when") — refers to a **past** event.',
  'lam~aA|T':
    'لَمَّا (lammā) = "when" (past time, right after something happened). With a present verb it means "not yet".',

  // Conjunctions & discourse particles
  'qad|CERT':
    'قَدْ (qad) = "indeed / certainly / already" before a **past** verb (emphasis). Before a **present** verb, it softens to "may / sometimes".',
  'vum~|CONJ':
    'ثُمَّ (thumma) = "then / afterward" — connects actions with a gap or pause in time (unlike فَ, which implies immediately).',
  '>aw|CONJ': 'أَوْ (aw) = "or".',
  '>am|CONJ': 'أَمْ (am) = "or" (used specifically in questions between alternatives).',
  'bal|RET':
    'بَلْ (bal) = "rather / nay / instead" — corrects or pushes past a previous claim.',
  'hal|INTG':
    'هَلْ (hal) = turns a statement into a yes/no question ("is…?", "have…?", "did…?").',
  'maA|INTG':
    'مَا (mā) = "what?" (question word, e.g., مَا أَدْرَاكَ = "what will make you know?").',

  // Other very common rootless words
  '>ay~uhaA|N':
    'أَيُّهَا (ayyuhā) = "O [you]!" — always follows يَا to address someone formally (e.g., يَا أَيُّهَا الَّذِينَ آمَنُوا = "O you who believe").',
  '*uw|N':
    'ذُو (dhū) = "possessor of / owner of / full of" (changes case: ذَا / ذِي; plural: أُولُو).',
};

const FALLBACK_BY_POS: Record<string, string> = {
  Preposition:
    'A preposition (حَرْف جَرّ) linking a noun or pronoun to the rest of the phrase and placing it in the genitive case.',
  Pronoun:
    'A pronoun standing in for a noun (no three-letter root in Arabic). Check person, gender, and number in the hint.',
  Demonstrative:
    'A demonstrative word ("this / that / these / those") used for pointing (no three-letter root).',
  'Relative Pronoun':
    'A relative pronoun ("who / which / what") introducing a descriptive clause.',
  Negation:
    'A negation particle used to deny a statement or action (no three-letter root).',
  Prohibition:
    'A prohibition particle ("do not…") introducing a negative command.',
  Conditional:
    'A conditional word ("if / whoever") connecting a condition to its result.',
  Conjunction:
    'A conjunction connecting words, phrases, or clauses.',
  'Accusative Particle':
    'An emphasis/clause particle from the إِنَّ family (no three-letter root).',
};

export function getRootlessNote(word: {
  bw?: string;
  lem?: string;
  tag?: string;
  pos?: string;
}): string | null {
  if (word.bw) return null;
  if (word.pos === 'Initials' || word.pos === 'Proper Noun') return null;

  if (word.lem && word.tag) {
    const exact = NOTES_BY_LEMMA_TAG[`${word.lem}|${word.tag}`];
    if (exact) return exact;
  }

  return word.pos ? (FALLBACK_BY_POS[word.pos] ?? null) : null;
}
