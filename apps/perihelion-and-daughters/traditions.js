// Every tradition reads the same instant by its own rules. read(m, opts) returns { head, facts: [name, value, meaning?][] }.
import { mod, wrap, SIGNS, RULERS, PLANETS, lahiri, fagan, trueNode, meanNode, body, lon, intlDate, lunar, degree, ordinal, utName, toJdn, J2000, time, utYear } from './core.js';
const A = globalThis.Astronomy;
const signOf = l => Math.floor(mod(l, 360) / 30);
const NEEDS_TIME = ['Veiled', 'The hour of birth would open this.'];

// ---------- symbol tables ----------
const SIGN_TEXT = ['Starts things. Direct, impatient, brave.', 'Builds and keeps. Patient, sensual, stubborn.', 'Asks and connects. Quick, curious, divided.', 'Protects. Tender, tenacious, moody.', 'Shines. Generous, proud, theatrical.', 'Refines. Exact, useful, self-critical.', 'Weighs. Fair, sociable, undecided.', 'Digs. Intense, loyal, secretive.', 'Roams. Hopeful, blunt, restless.', 'Climbs. Disciplined, dry, enduring.', 'Reforms. Independent, principled, detached.', 'Dissolves. Compassionate, dreamy, porous.'];
const ELEMENT = ['Fire', 'Earth', 'Air', 'Water'];
const BABYLON = ['The Hired Man', 'The Stars and the Bull of Heaven', 'The Great Twins', 'The Crab', 'The Lion', 'The Furrow', 'The Scales', 'The Scorpion', 'Pabilsag', 'The Goat-Fish', 'The Great One', 'The Tails'];
export const NAKSHATRAS = [['Ashwini', 'Horse’s head. Healers and quick starters.'], ['Bharani', 'The bearer. Carries heavy things to term.'], ['Krittika', 'The blade. Cuts away what is false.'], ['Rohini', 'The red one. Growth, beauty, appetite.'], ['Mrigashira', 'Deer’s head. The gentle search.'], ['Ardra', 'The teardrop. Storms that clear the air.'], ['Punarvasu', 'The return of the light. Renewal.'], ['Pushya', 'The nourisher. Widely held the kindest star.'], ['Ashlesha', 'The coil. Insight with venom in it.'], ['Magha', 'The throne. Ancestors and authority.'], ['Purva Phalguni', 'Front of the bed. Pleasure and rest.'], ['Uttara Phalguni', 'Back of the bed. Contracts and kindness.'], ['Hasta', 'The hand. Skill and sleight.'], ['Chitra', 'The jewel. Makers of beautiful things.'], ['Swati', 'The young shoot. Bends in wind, stands alone.'], ['Vishakha', 'The forked branch. Single-minded aim.'], ['Anuradha', 'Following success. Devoted friendship.'], ['Jyeshtha', 'The eldest. Seniority and its burdens.'], ['Mula', 'The root. Pulls things up to see beneath.'], ['Purva Ashadha', 'The undefeated. Conviction like water.'], ['Uttara Ashadha', 'The later victory. Lasting wins.'], ['Shravana', 'The ear. Learns by listening.'], ['Dhanishta', 'The drum. Rhythm and wealth.'], ['Shatabhisha', 'A hundred healers. Solitary cures.'], ['Purva Bhadrapada', 'Front of the funeral cot. Fierce ideals.'], ['Uttara Bhadrapada', 'Back of the funeral cot. Deep calm.'], ['Revati', 'The wealthy. Safe passage for travellers.']];
export const DASHA = [['Ketu', 7], ['Venus', 20], ['Sun', 6], ['Moon', 10], ['Mars', 7], ['Rahu', 18], ['Jupiter', 16], ['Saturn', 19], ['Mercury', 17]];
export const DASHA_TEXT = { Ketu: 'letting go, solitude and sudden turns inward', Venus: 'love, comfort, art and money', Sun: 'recognition, authority and the father', Moon: 'home, feeling, the mother and the public', Mars: 'effort, conflict, property and courage', Rahu: 'ambition, foreignness and strong appetite', Jupiter: 'teachers, children, faith and increase', Saturn: 'work, patience, limits and earned standing', Mercury: 'study, trade, writing and quick company' };
const TITHI = ['Pratipada', 'Dvitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dvadashi', 'Trayodashi', 'Chaturdashi'];
const MANSIONS = ['al-Sharaṭān', 'al-Buṭayn', 'al-Thurayyā', 'al-Dabarān', 'al-Haqʿa', 'al-Hanʿa', 'al-Dhirāʿ', 'al-Nathra', 'al-Ṭarf', 'al-Jabha', 'al-Zubra', 'al-Ṣarfa', 'al-ʿAwwāʾ', 'al-Simāk', 'al-Ghafr', 'al-Zubānā', 'al-Iklīl', 'al-Qalb', 'al-Shawla', 'al-Naʿāʾim', 'al-Balda', 'Saʿd al-Dhābiḥ', 'Saʿd Bulaʿ', 'Saʿd al-Suʿūd', 'Saʿd al-Akhbiya', 'al-Fargh al-Muqaddam', 'al-Fargh al-Muʾakhkhar', 'Baṭn al-Ḥūt'];
const MANSION_TEXT = ['the two signs', 'the little belly', 'the Pleiades', 'the follower', 'the white spot', 'the brand', 'the forearm', 'the tip of the nose', 'the glance', 'the forehead', 'the mane', 'the change of weather', 'the barker', 'the unarmed', 'the cover', 'the claws', 'the crown', 'the heart', 'the raised tail', 'the ostriches', 'the empty place', 'luck of the slaughterer', 'luck of the swallower', 'luckiest of the lucky', 'luck of the tents', 'the first spout', 'the second spout', 'belly of the fish'];
export const STEMS = ['Jiǎ', 'Yǐ', 'Bǐng', 'Dīng', 'Wù', 'Jǐ', 'Gēng', 'Xīn', 'Rén', 'Guǐ'], STEM_CH = '甲乙丙丁戊己庚辛壬癸', BRANCH_CH = '子丑寅卯辰巳午未申酉戌亥';
const FIVE = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
export const ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
const ANIMAL_TEXT = ['Clever, thrifty, quick to spot an opening.', 'Steady, strong, slow to forgive.', 'Bold, magnetic, hard to command.', 'Graceful, careful, quietly shrewd.', 'Grand, lucky, impatient with small things.', 'Wise, private, precise.', 'Free, lively, always leaving.', 'Gentle, artistic, prone to worry.', 'Inventive, playful, slippery.', 'Exact, proud, outspoken.', 'Loyal, just, watchful.', 'Generous, sincere, fond of comfort.'];
const STEM_TEXT = ['a tall tree: upright and slow to bend', 'a vine: flexible and persistent', 'the sun: warm and impossible to hide', 'a lamp: focused and attentive', 'a mountain: solid and hard to move', 'a garden: patient and productive', 'an axe: decisive and tested by fire', 'a jewel: refined and exacting', 'the sea: broad and restless', 'the rain: subtle and pervasive'];
const LODGES = '角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫';
const LODGE_EN = ['Horn', 'Neck', 'Root', 'Room', 'Heart', 'Tail', 'Basket', 'Dipper', 'Ox', 'Maiden', 'Void', 'Rooftop', 'Encampment', 'Wall', 'Legs', 'Bond', 'Stomach', 'Hairy Head', 'Net', 'Beak', 'Three Stars', 'Well', 'Ghost', 'Willow', 'Star', 'Spread Net', 'Wings', 'Chariot'];
// J2000 ecliptic longitudes of the determinative star of each lodge
const LODGE_LON = [203.8, 214.5, 225.1, 242.9, 247.8, 256.1, 271.3, 280.2, 304, 311.7, 323.4, 333.4, 353.5, 9.2, 20.8, 34, 46.9, 59.4, 68.5, 83.7, 84.7, 95.3, 125.7, 130.3, 147.3, 155.7, 173.7, 190.7];
const NINE = [['1 White', 'Water', 'Deep, adaptable, easily chilled.'], ['2 Black', 'Earth', 'Devoted, practical, happiest helping.'], ['3 Jade', 'Wood', 'Thunder: loud starts, bright ideas.'], ['4 Green', 'Wood', 'Wind: persuasive, changeable.'], ['5 Yellow', 'Earth', 'The centre: strong, disruptive, pivotal.'], ['6 White', 'Metal', 'Heaven: principled and commanding.'], ['7 Red', 'Metal', 'The lake: charming, fond of pleasure.'], ['8 White', 'Earth', 'The mountain: stubborn, reliable, slow.'], ['9 Purple', 'Fire', 'Flame: brilliant and quick to burn out.']];
const TIB_NINE = ['white', 'black', 'blue', 'green', 'yellow', 'white', 'red', 'white', 'red'];
const ROKUYO = [['Taian', 'Great peace. Good all day; weddings book out.'], ['Shakkō', 'Red mouth. Bad except around noon.'], ['Senshō', 'Quick wins. Lucky in the morning.'], ['Tomobiki', 'Pulls friends along. Avoided for funerals.'], ['Senbu', 'Quick loses. Better in the afternoon.'], ['Butsumetsu', 'Buddha’s death. The unluckiest day.']];
const MAHA = [['Binga', 'Impermanence. Restless, always between places.'], ['Ahtun', 'Extremes. Prospers by excess and risks the same.'], ['Yaza', 'Royalty. Born to be listened to.'], ['Adipati', 'Lordship. A natural leader.'], ['Marana', 'Decline. Watch the health; wins by care.'], ['Thike', 'Wealth. Money finds a way in.'], ['Puti', 'Decay. Success comes after letting go.']];
const MYAN = [['Garuda', 'northeast', 'Sun'], ['Tiger', 'east', 'Moon'], ['Lion', 'southeast', 'Mars'], ['Tusked elephant', 'south', 'Mercury'], ['Rat', 'west', 'Jupiter'], ['Guinea pig', 'north', 'Venus'], ['Nāga', 'southwest', 'Saturn'], ['Tuskless elephant', 'northwest', 'Rahu']];
const THAI = [['Red', 'standing, hands crossed, gazing at the bodhi tree', 'Respectable, observant, confident.'], ['Yellow', 'raising a hand to calm quarrels', 'Good memory, loves travel, cautious.'], ['Pink', 'reclining', 'Active, brave, serious.'], ['Green', 'holding an alms bowl', 'Emotional, diligent, artistic.'], ['Orange', 'seated in meditation', 'Peaceful, honest, good-hearted.'], ['Light blue', 'standing, arms crossed over the chest', 'Fun-loving, friendly, ambitious.'], ['Purple', 'sheltered by the nāga', 'Logical, solitary, self-reliant.'], ['Black', 'in the forest with elephant and monkey', 'Private, determined, unconventional.']];
const WUKU = ['Sinta', 'Landep', 'Ukir', 'Kulantir', 'Tolu', 'Gumbreg', 'Wariga', 'Warigadean', 'Julungwangi', 'Sungsang', 'Dungulan', 'Kuningan', 'Langkir', 'Medangsia', 'Pujut', 'Pahang', 'Krulut', 'Merakih', 'Tambir', 'Medangkungan', 'Matal', 'Uye', 'Menail', 'Prangbakat', 'Bala', 'Ugu', 'Wayang', 'Kelawu', 'Dukut', 'Watugunung'];
const BALI5 = ['Umanis', 'Paing', 'Pon', 'Wage', 'Kliwon'], BALI7 = ['Redite', 'Coma', 'Anggara', 'Buda', 'Wraspati', 'Sukra', 'Saniscara'];
const JAVA5 = [['Legi', 5, 'Sweet: open-handed, light-hearted.'], ['Pahing', 9, 'Sour: driven, acquisitive.'], ['Pon', 7, 'Bitter: proud, fond of an audience.'], ['Wage', 4, 'Salty: loyal, stiff, hard to turn.'], ['Kliwon', 8, 'The centre: eloquent, close to the unseen.']];
const JAVA7 = [['Minggu', 5], ['Senin', 4], ['Selasa', 3], ['Rabu', 7], ['Kamis', 8], ['Jumat', 6], ['Sabtu', 9]];
const TZOLKIN = [['Imix’', 'Crocodile, the first waters. Source and nurture.'], ['Ik’', 'Wind and breath. Messengers.'], ['Ak’b’al', 'Night house. Dreams and thresholds.'], ['K’an', 'Ripe maize. Abundance, and nets that hold.'], ['Chikchan', 'Serpent. Vital force and instinct.'], ['Kimi', 'Death. Ancestors and transformation.'], ['Manik’', 'Deer. Stewardship and firm footing.'], ['Lamat', 'Star. Ripening and luck.'], ['Muluk', 'Water. Offering and payment.'], ['Ok', 'Dog. Loyalty and guidance.'], ['Chuwen', 'Monkey. Weaver of arts and of time.'], ['Eb’', 'The road. Service and the journey.'], ['B’en', 'Reed. Authority of the household.'], ['Ix', 'Jaguar. Earth’s power and secrecy.'], ['Men', 'Eagle. Vision and trade.'], ['Kib’', 'Owl. Old debts and forgiveness.'], ['Kab’an', 'Earth. Thought and movement.'], ['Etz’nab’', 'Flint. The clean cut of truth.'], ['Kawak', 'Storm. Community and upheaval.'], ['Ajaw', 'Lord. Sun, completion and mastery.']];
const HAAB = ['Pop', 'Wo’', 'Sip', 'Sotz’', 'Sek', 'Xul', 'Yaxk’in', 'Mol', 'Ch’en', 'Yax', 'Sak’', 'Keh', 'Mak', 'K’ank’in', 'Muwan', 'Pax', 'K’ayab', 'Kumk’u', 'Wayeb’'];
const TONAL = [['Cipactli', 'Crocodile', 'Tonacatecuhtli'], ['Ehecatl', 'Wind', 'Quetzalcoatl'], ['Calli', 'House', 'Tepeyollotl'], ['Cuetzpalin', 'Lizard', 'Huehuecoyotl'], ['Coatl', 'Serpent', 'Chalchiuhtlicue'], ['Miquiztli', 'Death', 'Tecciztecatl'], ['Mazatl', 'Deer', 'Tlaloc'], ['Tochtli', 'Rabbit', 'Mayahuel'], ['Atl', 'Water', 'Xiuhtecuhtli'], ['Itzcuintli', 'Dog', 'Mictlantecuhtli'], ['Ozomatli', 'Monkey', 'Xochipilli'], ['Malinalli', 'Grass', 'Patecatl'], ['Acatl', 'Reed', 'Tezcatlipoca'], ['Ocelotl', 'Jaguar', 'Tlazolteotl'], ['Cuauhtli', 'Eagle', 'Xipe Totec'], ['Cozcacuauhtli', 'Vulture', 'Itzpapalotl'], ['Ollin', 'Movement', 'Xolotl'], ['Tecpatl', 'Flint', 'Chalchiuhtotolin'], ['Quiahuitl', 'Rain', 'Tonatiuh'], ['Xochitl', 'Flower', 'Xochiquetzal']];
const AKAN = [['Kwasi', 'Akosua', 'of the universe'], ['Kwadwo', 'Adwoa', 'of peace'], ['Kwabena', 'Abena', 'of the ocean'], ['Kwaku', 'Akua', 'of the spider, Ananse'], ['Yaw', 'Yaa', 'of the earth'], ['Kofi', 'Afua', 'of growth'], ['Kwame', 'Ama', 'of God, the ancient one']];
const SIX = ['Fo', 'Nwona', 'Nkyi', 'Kuru', 'Kwa', 'Mono'];
const VINTANA = [['Alahamady', 3], ['Adaoro', 2], ['Adizaoza', 2], ['Asorotany', 3], ['Alahasaty', 2], ['Asombola', 2], ['Adimizana', 3], ['Alakarabo', 2], ['Alakaosy', 2], ['Adijady', 3], ['Adalo', 2], ['Alohotsy', 2]];
const VINTANA_TEXT = ['The strongest destiny, handled with care.', 'Linked with fire.', 'Unsteady at first, settling later.', 'Powerful, long-lived.', 'Good for betrothals.', 'Silver and trade.', 'Powerful and risky; wealth.', 'Harvest and fertility.', 'The most feared, reserved for strong amulets.', 'Solid ground: houses, marriages, investments.', 'Tears and melancholy.', 'Light and changeable.'];
const TONON = VINTANA.flatMap(([n, k], i) => (k === 3 ? ['Vava', 'Vonto', 'Vody'] : ['Vava', 'Vody']).map(p => [p, n, i]));
const MAHINA = ['Hilo', 'Hoaka', 'Kū Kahi', 'Kū Lua', 'Kū Kolu', 'Kū Pau', '‘Ole Kū Kahi', '‘Ole Kū Lua', '‘Ole Kū Kolu', '‘Ole Pau', 'Huna', 'Mōhalu', 'Hua', 'Akua', 'Hoku', 'Māhealani', 'Kulu', 'Lā‘au Kū Kahi', 'Lā‘au Kū Lua', 'Lā‘au Pau', '‘Ole Kū Kahi', '‘Ole Kū Lua', '‘Ole Pau', 'Kāloa Kū Kahi', 'Kāloa Kū Lua', 'Kāloa Pau', 'Kāne', 'Lono', 'Mauli', 'Muku'];
const mahinaText = n => /Ole/.test(n) ? '‘Ole means nothing or without. A time to weed and mend, not to begin.' : /^Kū/.test(n) ? 'Nights of Kū. Upright growth and strong tides.' : /au/.test(n) && n[0] === 'L' ? 'Nights of wood and medicine. Good for healing plants.' : /Kāloa/.test(n) ? 'Nights of Kanaloa. The sea and long vines.' : { Hilo: 'The first thread of light, faint and twisted.', Hoaka: 'The crescent that casts a shadow.', Huna: 'Hidden. The horns of the Moon disappear.', 'Mōhalu': 'Unfolding. Flowers open to match it.', Hua: 'Egg, fruit, seed. Fertile.', Akua: 'The god’s night, nearly full.', Hoku: 'The fullest Moon.', 'Māhealani': 'Full and powerful. Good for all work.', Kulu: 'The Moon begins to drop away.', 'Kāne': 'A night of prayer to Kāne.', Lono: 'A night of prayer to Lono, for rain.', Mauli: 'The last breath of the Moon.', Muku: 'Cut off. No Moon at all.' }[n];
const TREES = [['Birch', 'Beginnings and drive'], ['Rowan', 'Vision and protection'], ['Ash', 'Enchantment and connection'], ['Alder', 'Pathfinding'], ['Willow', 'Memory and the Moon'], ['Hawthorn', 'Contradiction'], ['Oak', 'Stability and strength'], ['Holly', 'Rule and contest'], ['Hazel', 'Knowledge'], ['Vine', 'Balance and refinement'], ['Ivy', 'Survival'], ['Reed', 'Secrets'], ['Elder', 'Endings and freedom']];
const HEB = { Nisan: ['Aries', 'ה He', 'speech'], Iyar: ['Taurus', 'ו Vav', 'thought'], Sivan: ['Gemini', 'ז Zayin', 'movement'], Tamuz: ['Cancer', 'ח Ḥet', 'sight'], Av: ['Leo', 'ט Tet', 'hearing'], Elul: ['Virgo', 'י Yod', 'action'], Tishri: ['Libra', 'ל Lamed', 'touch'], Heshvan: ['Scorpio', 'נ Nun', 'smell'], Kislev: ['Sagittarius', 'ס Samekh', 'sleep'], Tevet: ['Capricorn', 'ע Ayin', 'anger'], Shevat: ['Aquarius', 'צ Tsadi', 'taste'], Adar: ['Pisces', 'ק Qof', 'laughter'] };
const TALMUD = { Sun: 'Eats and drinks of their own, and keeps no secrets.', Venus: 'Rich and given to desire, because fire was hung there.', Mercury: 'Enlightened and wise, for Mercury is the Sun’s scribe.', Moon: 'Bears troubles, builds and demolishes, keeps secrets.', Saturn: 'One whose plans are undone. Others say: whose enemies’ plans are undone.', Jupiter: 'Righteous. A generous person.', Mars: 'Sheds blood: a surgeon, a butcher, a bandit or a circumciser.' };
const EGYPT = ['Thoth', 'Phaophi', 'Hathyr', 'Choiak', 'Tybi', 'Mechir', 'Phamenoth', 'Pharmuthi', 'Pachons', 'Payni', 'Epiphi', 'Mesore'];
const FACES = ['Mars', 'Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter'];
const DREAM = [['Dragon', 'nurtures being'], ['Wind', 'communicates breath'], ['Night', 'dreams intuition'], ['Seed', 'targets awareness'], ['Serpent', 'survives by instinct'], ['Worldbridger', 'equalises opportunity'], ['Hand', 'knows healing'], ['Star', 'beautifies art'], ['Moon', 'purifies flow'], ['Dog', 'loves loyalty'], ['Monkey', 'plays magic'], ['Human', 'influences wisdom'], ['Skywalker', 'explores wakefulness'], ['Wizard', 'enchants receptivity'], ['Eagle', 'creates vision'], ['Warrior', 'questions intelligence'], ['Earth', 'evolves synchronicity'], ['Mirror', 'reflects order'], ['Storm', 'catalyses energy'], ['Sun', 'enlightens life']];
const TONES = ['Magnetic', 'Lunar', 'Electric', 'Self-Existing', 'Overtone', 'Rhythmic', 'Resonant', 'Galactic', 'Solar', 'Planetary', 'Spectral', 'Crystal', 'Cosmic'];

// ---------- shared calculations ----------
export const sexagenary = i => ({ i: mod(i, 60), stem: mod(i, 10), branch: mod(i, 12) });
const pillarName = p => `${STEM_CH[p.stem]}${BRANCH_CH[p.branch]} ${p.stem % 2 ? 'Yin' : 'Yang'} ${FIVE[p.stem >> 1]} ${ANIMALS[p.branch]}`;
export function pillars(m) {
  return m.once('pillars', () => {
    const L = m.pos.Sun.lon; // the solar year opens at 315°
    const y = m.greg.m <= 2 && L >= 270 && L < 315 ? m.greg.y - 1 : m.greg.m === 12 || m.greg.m > 2 ? m.greg.y : L >= 315 || L < 90 ? m.greg.y : m.greg.y - 1;
    const year = sexagenary(y - 4), mi = Math.floor(mod(L - 315, 360) / 30);
    const month = { stem: mod((year.stem % 5) * 2 + 2 + mi, 10), branch: mod(mi + 2, 12) };
    const day = sexagenary(m.jdn + 49 + (m.timeKnown && m.hour >= 23 ? 1 : 0)), hb = Math.floor((m.hour + 1) / 2) % 12;
    const hour = m.timeKnown ? { stem: mod((day.stem % 5) * 2 + hb, 10), branch: hb } : null;
    return { solarYear: y, year, month, day, hour, mi };
  });
}
export const chineseYear = m => sexagenary(lunar(m).year - 4);
export const profile = m => m.ang && signOf(m.ang.asc);
export function lots(m) {
  const { asc } = m.ang, s = m.pos.Sun.lon, l = m.pos.Moon.lon, f = mod(m.day ? asc + l - s : asc + s - l, 360), p = mod(m.day ? asc + s - l : asc + l - s, 360);
  return { fortune: f, spirit: p };
}
export const nineYear = y => mod(10 - y, 9) + 1 > 9 ? 9 : mod(10 - y, 9) + 1;
const aspectNames = [[0, 'joined to'], [60, 'sextile'], [90, 'square'], [120, 'trine'], [180, 'opposite']];
export function aspects(pos, orb = 6) {
  const names = Object.keys(pos), out = [];
  names.forEach((a, i) => names.slice(i + 1).forEach(b => aspectNames.forEach(([deg, word]) => {
    const o = Math.abs(Math.abs(wrap(pos[a].lon - pos[b].lon)) - deg); if (o < orb) out.push({ a, b, deg, word, orb: o });
  })));
  return out.sort((x, y) => x.orb - y.orb);
}
const EXALT = { Sun: 0, Moon: 1, Mercury: 5, Venus: 11, Mars: 9, Jupiter: 3, Saturn: 6 };
export function dignities(m) {
  const tri = [['Sun', 'Jupiter'], ['Venus', 'Moon'], ['Saturn', 'Mercury'], ['Venus', 'Mars']];
  return PLANETS.slice(0, 7).map(p => {
    const l = m.pos[p].lon, s = signOf(l); let n = 0; const why = [];
    if (RULERS[s] === p) n += 5, why.push('rules its sign'); if (EXALT[p] === s) n += 4, why.push('exalted');
    if (tri[s % 4][m.day ? 0 : 1] === p) n += 3, why.push('rules the triplicity'); if (FACES[Math.floor(l / 10) % 7] === p) n += 1, why.push('rules its face');
    if (RULERS[(s + 6) % 12] === p) n -= 5, why.push('in detriment'); if (EXALT[p] === (s + 6) % 12) n -= 4, why.push('in fall');
    return { p, n, why: why.join(', ') || 'no essential dignity' };
  }).sort((a, b) => b.n - a.n);
}
const GATES = [41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3, 27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53, 62, 56, 31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50, 28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60];
export const gate = l => { const x = mod(l - 302, 360) / 5.625; return { g: GATES[Math.floor(x)], line: Math.floor(x % 1 * 6) + 1 }; };
export const CHANNELS = '1-8GT 2-14GS 3-60SR 4-63AH 5-15SG 6-59ES 7-31GT 9-52SR 10-20GT 10-34GS 10-57GP 11-56AT 12-22TE 13-33GT 16-48TP 17-62AT 18-58PR 19-49RE 20-34TS 20-57TP 21-45WT 23-43TA 24-61AH 25-51GW 26-44WP 27-50SP 28-38PR 29-46SG 30-41ER 32-54PR 34-57SP 35-36TE 37-40EW 39-55RE 42-53SR 47-64AH'.split(' ').map(c => { const [, a, b, x] = c.match(/(\d+)-(\d+)(\w\w)/); return [+a, +b, x]; });
export function humanDesign(m) {
  return m.once('hd', () => {
    let t = m.ut - 89.3; for (let i = 0; i < 5; i++) t -= wrap(lon('Sun', t) - m.pos.Sun.lon + 88) / .9856;
    const at = ut => { const s = lon('Sun', ut), n = trueNode(ut); return [s, s + 180, n, n + 180, ...PLANETS.slice(1).filter(p => m.pos[p]).map(p => lon(p, ut))].map(gate); };
    const a = at(m.ut), b = at(t), on = new Set([...a, ...b].map(x => x.g)), ch = CHANNELS.filter(([x, y]) => on.has(x) && on.has(y));
    const defined = new Set(ch.flatMap(c => [...c[2]])), reach = new Set(['T']);
    if (defined.has('T')) for (let k = 0; k < 9; k++) ch.forEach(([, , [x, y]]) => { if (reach.has(x)) reach.add(y); if (reach.has(y)) reach.add(x); });
    const motor = 'SWER'.split('').some(c => reach.has(c));
    const type = !defined.size ? 'Reflector' : defined.has('S') ? (motor ? 'Manifesting Generator' : 'Generator') : motor ? 'Manifestor' : 'Projector';
    return { on: [...on], type, profile: `${a[0].line}/${b[0].line}`, sun: a[0], channels: ch.map(c => `${c[0]}–${c[1]}`), defined: defined.size, designUt: t };
  });
}
const HD_TEXT = { Reflector: 'Rare. Told to wait a lunar month before deciding.', 'Manifesting Generator': 'Told to respond, then move fast.', Generator: 'Told to wait and respond rather than initiate.', Manifestor: 'Told to initiate, and inform others first.', Projector: 'Told to wait for the invitation.' };
export const burmeseYear = jdn => Math.floor((jdn - .5 - 1954168.050623) / (1577917828 / 4320000));
export const maya = jdn => { const d = jdn - 584283, h = mod(d + 348, 365), g = mod(d - 1, 9) + 1; const bk = Math.floor(d / 144000), lc = [bk === 0 ? 13 : mod(bk, 20), ...[[7200, 20], [360, 20], [20, 18], [1, 20]].map(([k, n]) => mod(Math.floor(d / k), n))]; if (bk >= 20) lc.unshift(Math.floor(bk / 20)); return { d, num: mod(d + 3, 13) + 1, name: mod(d + 19, 20), haabDay: h % 20, haabMonth: Math.floor(h / 20), haab: h, lord: g, lc }; };
export const pawukon = jdn => { const i = mod(jdn - 146, 210); return { i, wuku: Math.floor(i / 7), five: mod(i + 1, 5), seven: i % 7 }; };
const dreamKin = m => { const leaps = y => Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400), g = m.greg, leapDay = g.m === 2 && g.d === 29;
  const count = (j, y, mo) => j - (leaps(y) - (mo <= 2 && leaps(y) !== leaps(y - 1) ? 1 : 0)); return { leapDay, kin: mod(count(m.jdn, g.y, g.m) - count(toJdn(1987, 7, 26), 1987, 7) + 33, 260) + 1 }; };
const LOSAR = '4/3 22/2 10/2 1/3 18/2 7/2 25/2 14/2 4/2 23/2 12/2 3/3 20/2 9/2 26/2 16/2 5/2 24/2 13/2 4/3 21/2 10/2 28/2 17/2 7/2 26/2 14/2 4/2 23/2 12/2 2/3 19/2 8/2 27/2 16/2 5/2 24/2 14/2 4/3 21/2 10/2 29/2 17/2 7/2 26/2 15/2 5/3 22/2 11/2 1/3 19/2 8/2 27/2 17/2 5/2 24/2 13/2 3/3 20/2 9/2 28/2 18/2 7/2 26/2 15/2 5/3 22/2 11/2 2/3 19/2 8/2 27/2 17/2 6/2 24/2 13/2 3/3 21/2 9/2 28/2 18/2 7/2 25/2 14/2 5/3 22/2 11/2 2/3 19/2 9/2 27/2 16/2 5/2 24/2 12/2 3/3 21/2 10/2 28/2 18/2 7/2 26/2 14/2 5/3 22/2 12/2 2/3 19/2 9/2 27/2 15/2 6/3 23/2 13/2 3/3 21/2 10/2 29/2 17/2 6/2'.split(' ').map(x => x.split('/').map(Number));
export function tibetanYear(m) {
  const g = m.greg, t = LOSAR[g.y - 1927], [d, mo] = t ?? [18, 2];
  return { y: g.m > mo || g.m === mo && g.d >= d ? g.y : g.y - 1, exact: !!t };
}
// Zi Wei Dou Shu: 0 = Rat palace
const NAYIN = [4, 6, 3, 5, 4, 6, 2, 5, 4, 3, 2, 5, 6, 3, 2, 4, 6, 3, 5, 4, 6, 2, 5, 4, 3, 2, 5, 6, 3, 2];
const ZW = ['Emperor Zǐwēi', 'Tiānjī the strategist', 'Tàiyáng the Sun', 'Wǔqū the general', 'Tiāntóng the contented', 'Liánzhēn the prisoner', 'Tiānfǔ the treasurer', 'Tàiyīn the Moon', 'Tānláng the wolf', 'Jùmén the great gate', 'Tiānxiàng the minister', 'Tiānliáng the elder', 'Qīshā the seven killings', 'Pòjūn the vanguard'];
const ZW_TEXT = ['Dignity, command, a need for good helpers.', 'Planning, restlessness, clever hands.', 'Generosity, public work, overextension.', 'Money made by effort. Blunt speech.', 'Ease, charm, reluctance to struggle.', 'Desire and discipline at war.', 'Stewardship, caution, reserves.', 'Quiet wealth, sensitivity, night work.', 'Appetite, many talents, charisma.', 'Argument, analysis, hidden doors.', 'Service, fairness, good paperwork.', 'Protection, principle, a long view.', 'Solitary courage and sudden change.', 'Breaks things in order to rebuild them.'];
export function ziwei(m) {
  const c = lunar(m), h = Math.floor((m.hour + 1) / 2) % 12, ys = mod(c.year - 4, 10), ming = mod(2 + c.month - 1 - h, 12), shen = mod(2 + c.month - 1 + h, 12);
  const stem = mod((ys % 5) * 2 + 2 + mod(ming - 2, 12), 10); let i = 0; while (i % 10 !== stem || i % 12 !== ming) i++;
  const ju = NAYIN[i >> 1], q = Math.ceil(c.day / ju), diff = q * ju - c.day, z = mod(2 + q - 1 + (diff % 2 ? -diff : diff), 12), f = mod(4 - z, 12);
  const at = [0, -1, -3, -4, -5, -8].map(o => mod(z + o, 12)).concat([0, 1, 2, 3, 4, 5, 6, 10].map(o => mod(f + o, 12)));
  return { ming, shen, ju, z, at };
}
const SUKUYO = '角亢氐房心尾箕斗女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫', SUKU_START = '室奎胃畢參鬼張角氐心斗虛';

// ---------- the traditions ----------
const cyc = (labels, at) => ({ labels, at });
const frac = m => m.hour / 24;
export const TRADITIONS = [
{ id: 'babylon', since: -1800, kind: 'stars', name: 'Babylonian', place: 'Babylon, Iraq', lat: 32.54, lon: 44.42, era: 'Omens from about 1800 BCE, zodiac from the 5th century BCE', ring: 'sidereal',
  about: 'The oldest zodiac on this map. Scribes first read the sky as messages to the king, then cut the Moon’s path into twelve equal signs fixed to the stars. The earliest known birth charts date from 410 BCE and list planets by sign, with no rising sign at all.',
  read(m) {
    const s = p => signOf(m.pos[p].lon - fagan(m.ut)), a = m.nightsSinceNewMoon;
    let e; try { const n = A.SearchLunarEclipse(time(m.ut - 200)); let x = n; while (x.peak.ut < m.ut) { e = x; x = A.NextLunarEclipse(x.peak); } if (!e || Math.abs(x.peak.ut - m.ut) < Math.abs(e.peak.ut - m.ut)) e = x; } catch {}
    return { head: `Sun in ${BABYLON[s('Sun')]}, Moon in ${BABYLON[s('Moon')]}`, facts: [['Moon', BABYLON[s('Moon')], 'The Moon came first in Babylonian lists.'], ['Sun', BABYLON[s('Sun')]], ...['Jupiter', 'Venus', 'Mercury', 'Saturn', 'Mars'].map(p => [`${p} (${{ Jupiter: 'Marduk', Venus: 'Ishtar', Mercury: 'Nabu', Saturn: 'Ninurta', Mars: 'Nergal' }[p]})`, BABYLON[s(p)]]), ['Night of the Moon', `about ${ordinal(Math.max(1, a))} of the lunar month`], ...(e ? [['Nearest lunar eclipse', utName(e.peak.ut), `A ${e.kind} eclipse. Total ones were the gravest omen for kings.`]] : [])] };
  } },
{ id: 'egypt', since: -2100, kind: 'stars', name: 'Egyptian decans', place: 'Dendera, Egypt', lat: 26.14, lon: 32.67, era: 'Star clocks from about 2100 BCE', ring: 'decans',
  about: 'Thirty-six star groups, the decans, each rose for ten days and told the hour of night on coffin lids. Greek-speaking Alexandria folded them into the zodiac as thirds of signs, each with its own face and ruling planet.',
  read(m) {
    const d = m.jdn - 1448638, k = mod(d, 365), dn = l => { const n = Math.floor(mod(l, 360) / 10); return [`${ordinal(n % 3 + 1)} decan of ${SIGNS[Math.floor(n / 3)]}`, `Face of ${FACES[n % 7]}. Decan ${n + 1} of 36.`]; };
    const day = k >= 360 ? `Birth of ${['Osiris', 'Horus', 'Seth', 'Isis', 'Nephthys'][k - 360]}` : `${k % 30 + 1} ${EGYPT[Math.floor(k / 30)]}`;
    return { head: `${dn(m.pos.Sun.lon)[0]}, ${day}`, facts: [['Sun’s decan', ...dn(m.pos.Sun.lon)], ['Moon’s decan', ...dn(m.pos.Moon.lon)], ['Rising decan', ...(m.timeKnown ? dn(m.ang.asc) : NEEDS_TIME)], ['Civil date', day, k >= 360 ? 'One of the five days outside the year, when the gods were born.' : `Season of ${['Inundation', 'Emergence', 'Harvest'][Math.floor(k / 120)]}.`]] };
  }, cycles: [cyc([...EGYPT, 'Epagomenal'], m => mod(m.jdn + frac(m) - 1448638, 365) / 30)] },
{ id: 'hellenistic', since: -100, kind: 'stars', name: 'Hellenistic', place: 'Alexandria, Egypt', lat: 31.2, lon: 29.92, era: '1st century BCE to 7th century CE', ring: 'tropical',
  about: 'Alexandria joined Babylonian signs and Egyptian decans to the rising degree, and the horoscope was born. Houses, aspects, rulers and lots all come from here. Nearly every birth-chart tradition from India to England descends from it.',
  read(m) {
    if (!m.timeKnown) return { head: `Sun in ${SIGNS[signOf(m.pos.Sun.lon)]}. The rest hangs on the hour`, facts: [['Rising sign and lots', ...NEEDS_TIME]] };
    const L = lots(m), a = signOf(m.ang.asc), r = RULERS[a], h = l => mod(signOf(l) - a, 12) + 1;
    const topic = ['life and body', 'livelihood', 'siblings', 'home and parents', 'children', 'illness and labour', 'marriage', 'death and inheritance', 'travel and the divine', 'reputation', 'friends', 'enemies and confinement'];
    return { head: `${SIGNS[a]} rising, a ${m.day ? 'day' : 'night'} chart`, facts: [['Ascendant', degree(m.ang.asc), SIGN_TEXT[a]], ['Sect', m.day ? 'Day' : 'Night', m.day ? 'The Sun leads. Jupiter helps most, Mars troubles most.' : 'The Moon leads. Venus helps most, Saturn troubles most.'], ['Ruler of the chart', `${r} in the ${ordinal(h(m.pos[r].lon))} house`, `Life is steered toward ${topic[h(m.pos[r].lon) - 1]}.`], ['Lot of Fortune', `${degree(L.fortune)}, ${ordinal(h(L.fortune))} house`, `What happens to you gathers around ${topic[h(L.fortune) - 1]}.`], ['Lot of Spirit', `${degree(L.spirit)}, ${ordinal(h(L.spirit))} house`, `What you choose gathers around ${topic[h(L.spirit) - 1]}.`]] };
  } },
{ id: 'jyotish', since: -1000, kind: 'moon', name: 'Jyotish', place: 'Ujjain, India', lat: 23.18, lon: 75.78, era: 'Moon stations from about 1000 BCE, horoscopes from the 2nd century CE', ring: 'nakshatras',
  about: 'India’s astrology puts the Moon first. Its place among 27 star mansions sets a personality and starts a 120-year clock of planetary periods, the dashas. Ujjain was the prime meridian of Indian astronomy.',
  read(m) {
    const l = m.sid('Moon'), n = Math.floor(l / (40 / 3)), el = m.age, t = Math.floor(el / 12), lord = DASHA[n % 9][0], a = m.timeKnown && signOf(m.ang.asc - lahiri(m.ut));
    return { head: `Moon in ${NAKSHATRAS[n][0]}`, facts: [['Birth star', `${NAKSHATRAS[n][0]}, quarter ${Math.floor(l % (40 / 3) / (10 / 3)) + 1}`, NAKSHATRAS[n][1]], ['First dasha', lord, `Life opens in the period of ${lord}: ${DASHA_TEXT[lord]}.`], ['Moon sign', SIGNS[signOf(l)], SIGN_TEXT[signOf(l)]], ['Sun sign', SIGNS[signOf(m.sid('Sun'))]], ['Rising sign', ...(m.timeKnown ? [SIGNS[a], SIGN_TEXT[a]] : NEEDS_TIME)], ['Lunar day', `${t < 15 ? 'Waxing' : 'Waning'} ${t === 14 ? 'Purnima, full Moon' : t === 29 ? 'Amavasya, new Moon' : TITHI[t % 15]}`], ['Rahu, the head', SIGNS[signOf(meanNode(m.ut) - lahiri(m.ut))], 'Where the appetite never feels full.']] };
  } },
{ id: 'persian', since: 750, kind: 'stars', name: 'Persian and Arabic', place: 'Baghdad, Iraq', lat: 33.31, lon: 44.37, era: '3rd to 13th century', ring: 'manazil',
  about: 'Baghdad was founded at a moment chosen by astrologers in 762. Persian and Arabic scholars added world history by Jupiter–Saturn conjunctions, planetary periods called firdaria, and talismans timed by the Moon’s 28 mansions.',
  read(m) {
    const n = Math.floor(m.pos.Moon.lon / (360 / 28)), g = greatConjunction(m.ut);
    return { head: `Moon in ${MANSIONS[n]}, ${MANSION_TEXT[n]}`, facts: [['Lunar mansion', `${MANSIONS[n]}, number ${n + 1}`, `Its name means ${MANSION_TEXT[n]}.`], ['First firdar', m.day ? 'Sun, for 10 years' : 'Moon, for 9 years', 'Day births are handed first to the Sun, night births to the Moon.'], ['World age', `Jupiter met Saturn in ${SIGNS[signOf(g.lon)]}, ${utName(g.ut)}`, `A conjunction in ${ELEMENT[signOf(g.lon) % 4].toLowerCase()}. It rules the twenty years that follow it.`]] };
  } },
{ id: 'jewish', since: 300, kind: 'years', name: 'Jewish mazalot', place: 'Tiberias, Israel', lat: 32.79, lon: 35.53, era: 'Sefer Yetzirah, 2nd to 6th century', ring: 'tropical',
  about: 'The Sefer Yetzirah ties each Hebrew month to a letter, a sign and a human faculty. The sages of the Talmud set down what each planetary hour makes of the child born under it, and those sentences are given here as they were written.',
  read(m) {
    const after = m.timeKnown && m.sun && m.sun.set > m.sun.rise && m.hour > 12, c = intlDate('hebrew', { jdn: m.jdn + (after ? 1 : 0) }), k = c.monthName.replace(/ I+$/, ''), h = HEB[k] ?? ['—', '—', '—'], p = m.timeKnown && m.planetaryHour;
    return { head: `${c.day} ${c.monthName} ${c.year}`, facts: [['Month', c.monthName, `Sign of ${h[0]}. Its faculty is ${h[2]}.`], ['Letter', h[1], 'The letter that formed this month in the Sefer Yetzirah.'], ['Planet of the hour', ...(p ? [p.hour, `Shabbat 156a: “${TALMUD[p.hour]}”`] : NEEDS_TIME)]] };
  }, cycles: [cyc(['Nisan', 'Iyar', 'Sivan', 'Tamuz', 'Av', 'Elul', 'Tishri', 'Heshvan', 'Kislev', 'Tevet', 'Shevat', 'Adar'], m => { const c = intlDate('hebrew', m); return Math.max(0, Object.keys(HEB).indexOf(c.monthName.replace(/ I+$/, ''))) + c.day / 30.5; })] },
{ id: 'ethiopian', since: 1600, kind: 'years', name: 'Ethiopian', place: 'Gondar, Ethiopia', lat: 12.6, lon: 37.47, era: 'Awde Negest, circulating by the 17th century or later', ring: 'tropical',
  about: 'The Awde Negest, or Circle of Kings, finds a star sign by adding the letter values of a person’s name and their mother’s, then dividing by twelve. The year itself belongs to one of four evangelists.',
  read(m) { const c = intlDate('ethiopic', m), e = mod(c.year + 5500, 4); return { head: `Year of ${['John', 'Matthew', 'Mark', 'Luke'][e]}`, facts: [['Ethiopian date', `${c.day} ${c.monthName} ${c.year}`, 'A calendar of thirteen months, seven to eight years behind the Gregorian.'], ['Evangelist of the year', ['John', 'Matthew', 'Mark', 'Luke'][e], ['The eagle.', 'The man.', 'The lion.', 'The ox. His year ends with the leap day.'][e]]] }; },
  cycles: [cyc(['John', 'Matthew', 'Mark', 'Luke'], m => { const c = intlDate('ethiopic', m); return mod(c.year + 5500, 4) + (c.month - 1) / 13; })] },
{ id: 'bazi', since: -1250, kind: 'years', name: 'Chinese Four Pillars', place: 'Luoyang, China', lat: 34.62, lon: 112.45, era: 'Day counts from about 1250 BCE, Four Pillars from the 10th century', ring: 'lodges',
  about: 'Year, month, day and hour each carry one of sixty stem-and-branch pairs. The day stem is you; the other seven characters are your weather. The sixty-day count has run without a break since the Shang oracle bones.',
  read(m) {
    const p = pillars(m), all = [p.year, p.month, p.day, p.hour].filter(Boolean), be = [0, 2, 1, 0, 2, 1, 1, 2, 3, 3, 2, 4], branchEl = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4], n = [0, 0, 0, 0, 0];
    all.forEach(x => { n[x.stem >> 1]++; n[branchEl[x.branch]]++; }); const most = n.indexOf(Math.max(...n)), none = FIVE.filter((_, i) => !n[i]);
    return { head: `Day master ${STEM_CH[p.day.stem]} ${p.day.stem % 2 ? 'Yin' : 'Yang'} ${FIVE[p.day.stem >> 1]}, year of the ${ANIMALS[p.year.branch]}`, facts: [['Year', pillarName(p.year), ANIMAL_TEXT[p.year.branch]], ['Month', pillarName(p.month)], ['Day', pillarName(p.day), `You are ${STEM_TEXT[p.day.stem]}.`], ['Hour', ...(p.hour ? [pillarName(p.hour)] : NEEDS_TIME)], ['Elements', FIVE.map((f, i) => `${f} ${n[i]}`).join(', '), `Strongest in ${FIVE[most].toLowerCase()}${none.length ? `. Missing ${none.join(' and ').toLowerCase()}` : ''}.`]] };
  }, cycles: [cyc(ANIMALS, m => pillars(m).day.branch + frac(m)), cyc([...STEM_CH].map((c, i) => `${c} ${STEMS[i]}`), m => pillars(m).day.stem + frac(m)), cyc(ANIMALS, m => pillars(m).year.branch + mod(m.pos.Sun.lon - 315, 360) / 360)] },
{ id: 'ziwei', since: 1550, kind: 'years', name: 'Purple Star, Zǐ Wēi Dǒu Shù', place: 'Mount Hua, China', lat: 34.48, lon: 110.09, era: 'Received by the hermit Chen Tuan, set down under the Ming', ring: 'lodges',
  about: 'Twelve palaces, and a court of hidden stars that no telescope will show you. The hermit Chen Tuan is said to have received them in his long sleep on Mount Hua. The Purple Emperor takes his seat by the day and hour of birth, and thirteen ministers arrange themselves around him.',
  read(m) {
    if (!m.timeKnown) return { head: 'Built from the hour of birth', facts: [['Life palace', ...NEEDS_TIME]] };
    const z = ziwei(m), here = i => z.at.flatMap((p, k) => p === i ? [k] : []), pal = (o, n) => { const s = here(mod(z.ming - o, 12)); return [n, s.map(k => ZW[k]).join(' with ') || 'Empty', s.map(k => ZW_TEXT[k]).join(' ') || 'Borrows the stars of the palace opposite.']; };
    return { head: `Life palace in ${ANIMALS[z.ming]}: ${here(z.ming).map(k => ZW[k].split(' ')[0] === 'Emperor' ? 'Zǐwēi' : ZW[k].split(' ')[0]).join(' and ') || 'empty'}`, facts: [pal(0, 'Life'), pal(2, 'Marriage'), pal(4, 'Wealth'), pal(8, 'Career'), ['Bureau', `${{ 2: 'Water', 3: 'Wood', 4: 'Metal', 5: 'Earth', 6: 'Fire' }[z.ju]} ${z.ju}`, `The great limits open at the age of ${z.ju}.`]] };
  }, cycles: [cyc(['Life', 'Parents', 'Fortune', 'Property', 'Career', 'Friends', 'Travel', 'Health', 'Wealth', 'Children', 'Marriage', 'Siblings'], m => mod(-ziwei(m).ming, 12) + .5)] },
{ id: 'korean', since: 1400, kind: 'years', name: 'Korean Saju', place: 'Seoul, South Korea', lat: 37.57, lon: 126.98, era: 'Joseon era to today', ring: 'lodges',
  about: 'Saju means four pillars. The chart is shared with China, but Korea adds its own customs, such as samjae: three bad-luck years in a row that arrive for whole groups of animal signs.',
  read(m) { const b = chineseYear(m).branch, s = mod([2, 11, 8, 5][b % 4], 12); return { head: `Born under the ${ANIMALS[b] === 'Goat' ? 'Sheep' : ANIMALS[b]}`, facts: [['Animal', ANIMALS[b] === 'Goat' ? 'Sheep' : ANIMALS[b], ANIMAL_TEXT[b]], ['Samjae years', [0, 1, 2].map(i => ANIMALS[mod(s + i, 12)]).join(', '), 'The entering, resting and leaving years of the three calamities.']] }; },
  cycles: [cyc(ANIMALS.map(a => a === 'Goat' ? 'Sheep' : a), m => chineseYear(m).branch + (lunar(m).month - 1) / 12.5)] },
{ id: 'ninestar', since: 1924, kind: 'years', name: 'Japanese Nine Star Ki', place: 'Kyoto, Japan', lat: 35.01, lon: 135.77, era: 'From the River Map, in its present form since 1924', ring: 'tropical',
  about: 'Nine numbered stars circle a magic square, one per year, month and day. Beside them runs rokuyō, the six-day fortune that still empties wedding halls on the day of Buddha’s death.',
  read(m) { const p = pillars(m), y = nineYear(p.solarYear), g = (y - 1) % 3, s = mod([8, 2, 5][g] - 1 - p.mi, 9), c = lunar(m), r = ROKUYO[(c.month + c.day) % 6]; return { head: `${NINE[y - 1][0]} ${NINE[y - 1][1]}`, facts: [['Year star', `${NINE[y - 1][0]} ${NINE[y - 1][1]}`, NINE[y - 1][2]], ['Month star', `${NINE[s][0]} ${NINE[s][1]}`, NINE[s][2]], ['Rokuyō', ...r]] }; },
  cycles: [cyc(NINE.map(n => n[0]), m => nineYear(pillars(m).solarYear) - 1 + .5), cyc(ROKUYO.map(r => r[0]), m => (lunar(m).month + lunar(m).day) % 6 + frac(m))] },
{ id: 'sukuyo', since: 806, kind: 'moon', name: 'Sukuyōdō', place: 'Mount Kōya, Japan', lat: 34.21, lon: 135.58, era: '9th century', ring: 'lodges',
  about: 'The monk Kūkai brought an esoteric Buddhist star manual back from Tang China in 806. It gives each birth one of 27 lodges, India’s nakshatras in Chinese dress, and is still used for matching people.',
  read(m) { const c = lunar(m), i = mod(SUKUYO.indexOf(SUKU_START[c.month - 1]) + c.day - 1, 27), k = LODGES.indexOf(SUKUYO[i]); return { head: `${SUKUYO[i]} ${LODGE_EN[k]} lodge`, facts: [['Birth lodge', `${SUKUYO[i]} ${LODGE_EN[k]}`, `Belongs to the ${['Azure Dragon of the east', 'Black Tortoise of the north', 'White Tiger of the west', 'Vermilion Bird of the south'][Math.floor(k / 7)]}.`], ['Lunar date', `Month ${c.month}${c.leap ? ' (leap)' : ''}, day ${c.day}`]] }; },
  cycles: [cyc([...SUKUYO], m => mod(SUKUYO.indexOf(SUKU_START[lunar(m).month - 1]) + lunar(m).day - 1, 27) + frac(m))] },
{ id: 'vietnamese', since: -100, kind: 'years', name: 'Vietnamese', place: 'Huế, Vietnam', lat: 16.46, lon: 107.59, era: 'Shared calendar for two millennia', ring: 'lodges',
  about: 'The twelve animals with two differences: the Cat takes the Rabbit’s place and the Water Buffalo takes the Ox’s.',
  read(m) { const s = chineseYear(m), n = { 1: 'Water Buffalo', 3: 'Cat', 7: 'Goat' }[s.branch] ?? ANIMALS[s.branch]; return { head: `${FIVE[s.stem >> 1]} ${n}`, facts: [['Animal', n, s.branch === 3 ? 'Agile, tactful, fond of a quiet house.' : ANIMAL_TEXT[s.branch]], ['Element', FIVE[s.stem >> 1]]] }; },
  cycles: [cyc(ANIMALS.map(a => ({ Ox: 'Buffalo', Rabbit: 'Cat' }[a] ?? a)), m => chineseYear(m).branch + (lunar(m).month - 1) / 12.5)] },
{ id: 'tibetan', since: 1027, kind: 'years', name: 'Tibetan', place: 'Lhasa, Tibet', lat: 29.65, lon: 91.12, era: 'Kālacakra calendar from 1027', ring: 'nakshatras',
  about: 'White calculation came from India and black calculation from China. The year has an animal, an element and one of nine magic-square numbers called mewa. Every twelfth year, when your own animal returns, is an obstacle year. Mongolia keeps a close relative.',
  read(m) { const { y, exact } = tibetanYear(m), s = sexagenary(y - 4), n = nineYear(y), animal = { Rat: 'Mouse', Rabbit: 'Hare', Goat: 'Sheep', Rooster: 'Bird' }[ANIMALS[s.branch]] ?? ANIMALS[s.branch], el = ['Wood', 'Fire', 'Earth', 'Iron', 'Water'][s.stem >> 1];
    return { head: `${el} ${animal}, mewa ${n}`, facts: [['Year', `${s.stem % 2 ? 'Female' : 'Male'} ${el} ${animal}`, ANIMAL_TEXT[s.branch]], ['Mewa', `${n} ${TIB_NINE[n - 1]}`, 'The birthmark number, read for past-life habits.'], ['Royal year', String(y + 127)], ['Sixty-year cycle', `Rabjung ${Math.floor((y - 1027) / 60) + 1}, year ${mod(y - 1027, 60) + 1}`, '']] }; },
  cycles: [cyc(['Mouse', 'Ox', 'Tiger', 'Hare', 'Dragon', 'Snake', 'Horse', 'Sheep', 'Monkey', 'Bird', 'Dog', 'Pig'], m => mod(tibetanYear(m).y - 4, 12) + .5), cyc(TIB_NINE.map((c, i) => `${i + 1} ${c}`), m => nineYear(tibetanYear(m).y) - .5)] },
{ id: 'burmese', since: 1050, kind: 'days', name: 'Burmese Mahabote', place: 'Bagan, Myanmar', lat: 21.17, lon: 94.86, era: 'Bagan period onward', ring: 'nakshatras',
  about: 'The weekday of birth matters most. There are eight, because Wednesday splits at noon, and each owns a direction, a planet and an animal. People still pour water at their own corner of the pagoda. The remainder of the year divided by seven gives a house.',
  read(m) { const w = m.dow === 3 && m.timeKnown && m.hour >= 12 ? 7 : m.dow < 4 ? m.dow : m.dow, a = w === 7 ? MYAN[7] : MYAN[w], y = burmeseYear(m.jdn), h = MAHA[mod(y - (m.dow + 1) % 7, 7)]; return { head: `${a[0]}, house of ${h[0]}`, facts: [['Day sign', a[0], `Ruled by ${a[2]}. Your corner of the pagoda is the ${a[1]}.${m.dow === 3 && !m.timeKnown ? ' After noon it would be the tuskless elephant.' : ''}`], ['House', ...h], ['Burmese year', String(y)]] }; },
  cycles: [cyc(['Garuda', 'Tiger', 'Lion', 'Elephant', 'Rat', 'Guinea pig', 'Nāga'], m => m.dow + frac(m)), cyc(MAHA.map(x => x[0]), m => mod(burmeseYear(m.jdn) - (m.dow + 1) % 7, 7) + .5)] },
{ id: 'thai', since: 1351, kind: 'days', name: 'Thai', place: 'Ayutthaya, Thailand', lat: 14.35, lon: 100.57, era: 'Ayutthaya period onward', ring: 'nakshatras',
  about: 'Each weekday has a colour, a planetary deity and a Buddha posture, and most Thais know theirs. Wednesday night belongs to Rahu and counts as an eighth day.',
  read(m) { const n = m.dow === 3 && m.timeKnown && m.hour >= 18 ? 7 : m.dow, t = THAI[n]; return { head: `${t[0]} day`, facts: [['Colour', t[0], t[2]], ['Buddha image', `The Buddha ${t[1]}`]] }; },
  cycles: [cyc(THAI.slice(0, 7).map(t => t[0]), m => m.dow + frac(m))] },
{ id: 'javanese', since: 1633, kind: 'days', name: 'Javanese weton', place: 'Yogyakarta, Indonesia', lat: -7.8, lon: 110.36, era: 'Reformed by Sultan Agung in 1633', ring: 'nakshatras',
  about: 'A five-day market week runs beside the seven-day week. Together they give 35 birthdays, each with a number called neptu. Families add the neptu of a couple to judge a marriage.',
  read(m) { const f = pawukon(m.jdn).five, n = JAVA7[m.dow][1] + JAVA5[f][1]; return { head: `${JAVA7[m.dow][0]} ${JAVA5[f][0]}, neptu ${n}`, facts: [['Weton', `${JAVA7[m.dow][0]} ${JAVA5[f][0]}`, JAVA5[f][2]], ['Neptu', `${JAVA7[m.dow][1]} + ${JAVA5[f][1]} = ${n}`, n >= 15 ? 'High: carries spiritual weight.' : n >= 11 ? 'Middling: balanced.' : 'Low: light and adaptable.'], ['Next weton', utName(m.jdn - J2000 + 35)]] }; },
  cycles: [cyc(JAVA5.map(j => j[0]), m => pawukon(m.jdn).five + frac(m)), cyc(JAVA7.map(j => j[0]), m => m.dow + frac(m))] },
{ id: 'balinese', since: 1343, kind: 'days', name: 'Balinese Pawukon', place: 'Ubud, Bali', lat: -8.51, lon: 115.26, era: 'From Majapahit Java, 14th century or earlier', ring: 'nakshatras',
  about: 'Weeks of one through ten days all run at once inside a 210-day year. Your birthday, the otonan, returns every 210 days with offerings and a thread tied at the wrist.',
  read(m) { const p = pawukon(m.jdn); return { head: `${BALI7[p.seven]} ${BALI5[p.five]} ${WUKU[p.wuku]}`, facts: [['Week', `${WUKU[p.wuku]}, ${ordinal(p.wuku + 1)} of 30`], ['Day', `${BALI7[p.seven]} ${BALI5[p.five]}`, p.five === 4 ? 'Kliwon days belong to the unseen world.' : ''], ['Next otonan', utName(m.jdn - J2000 + 210)]] }; },
  cycles: [cyc(BALI5, m => pawukon(m.jdn).five + frac(m)), cyc(BALI7, m => pawukon(m.jdn).seven + frac(m)), cyc(WUKU, m => (pawukon(m.jdn).i + frac(m)) / 7)] },
{ id: 'maya', since: -300, kind: 'days', name: 'Maya', place: 'Tikal, Guatemala', lat: 17.22, lon: -89.62, era: 'Day count from about 300 BCE, still kept in the highlands', ring: 'tropical',
  about: 'A 260-day count of 13 numbers and 20 names meshes with a 365-day year; the pair repeats every 52 years. The Long Count runs beneath both, one day at a time from 3114 BCE. K’iche’ daykeepers have never stopped counting.',
  read(m) { const y = maya(m.jdn), t = TZOLKIN[y.name]; return { head: `${y.num} ${t[0]}`, facts: [['Day sign', `${y.num} ${t[0]}`, t[1]], ['Tone', String(y.num), y.num < 5 ? 'A low number: gentle, still gathering force.' : y.num < 10 ? 'A middle number: balanced and steady.' : 'A high number: intense, close to completion.'], ['Year day', `${y.haabDay} ${HAAB[y.haabMonth]}`, y.haabMonth === 18 ? 'One of five nameless days, treated with caution.' : ''], ['Long Count', y.lc.join('.')], ['Lord of the Night', `G${y.lord}`]] }; },
  cycles: [cyc([...Array(13)].map((_, i) => String(i + 1)), m => maya(m.jdn).num - 1 + frac(m)), cyc(TZOLKIN.map(t => t[0]), m => maya(m.jdn).name + frac(m)), cyc(HAAB, m => { const h = maya(m.jdn).haab; return h >= 360 ? 18 + (h - 360 + frac(m)) / 5 : (h + frac(m)) / 20; })] },
{ id: 'aztec', since: 1325, kind: 'days', name: 'Aztec tonalpohualli', place: 'Tenochtitlan, Mexico', lat: 19.43, lon: -99.13, era: '14th to 16th century', ring: 'tropical',
  about: 'The same 260-day count in Nahuatl. A child’s day sign gave them a name and a tonalli, a warmth of fate. Priests could delay the naming ceremony to a better day in the same thirteen.',
  read(m) { const y = maya(m.jdn), t = TONAL[y.name], start = mod(y.name - y.num + 1, 20), yr = mod(m.greg.y - 1519, 52); return { head: `${y.num} ${t[0]}, ${t[1]}`, facts: [['Day', `${y.num} ${t[0]}`, `${t[1]}, protected by ${t[2]}.`], ['Thirteen-day week', `1 ${TONAL[start][0]}`, `Opened by the ${TONAL[start][1].toLowerCase()}, under ${TONAL[start][2]}.`], ['Year', `${yr % 13 + 1} ${['Acatl', 'Tecpatl', 'Calli', 'Tochtli'][yr % 4]}`, 'The year-bearer, who carries every day inside it.']] }; },
  cycles: [cyc([...Array(13)].map((_, i) => String(i + 1)), m => maya(m.jdn).num - 1 + frac(m)), cyc(TONAL.map(t => t[1]), m => maya(m.jdn).name + frac(m))] },
{ id: 'akan', since: 1300, kind: 'days', name: 'Akan day names', place: 'Kumasi, Ghana', lat: 6.69, lon: -1.62, era: 'Centuries old, still in use', ring: 'tropical',
  about: 'Everyone receives a soul name from their weekday of birth, linked to an inner character. A six-day week turns against the seven-day week in a cycle of 42 days, the adaduanan, whose Sundays of Kuru are the royal Akwasidae.',
  read(m) { const a = AKAN[m.dow], c = mod(m.jdn - toJdn(2026, 3, 15) + 27, 42), s = SIX[c % 6], special = { 0: 'Fodwo', 9: 'Awukudae', 18: 'Fofi', 27: 'Akwasidae' }[c]; return { head: `${a[0]} or ${a[1]}`, facts: [['Soul name', `${a[0]} for a boy, ${a[1]} for a girl`, `A child ${a[2]}.`], ['Adaduanan day', `${s}, day ${c + 1} of 42`, special ? `${special}, one of the four sacred days.` : '']] }; },
  cycles: [cyc(SIX, m => mod(m.jdn - toJdn(2026, 3, 15) + 27, 6) + frac(m)), cyc(['Kwasi', 'Kwadwo', 'Kwabena', 'Kwaku', 'Yaw', 'Kofi', 'Kwame'], m => m.dow + frac(m))] },
{ id: 'malagasy', since: 1200, kind: 'moon', name: 'Malagasy vintana', place: 'Antananarivo, Madagascar', lat: -18.91, lon: 47.53, era: 'Arab contact, about the 12th century onward', ring: 'manazil',
  about: 'Vintana is destiny, and it has a direction. Twelve destinies, named from the Arabic zodiac, sit around the walls of the house and across 28 days of the Moon. A diviner called a mpanandro can soften a dangerous one.',
  read(m) { const v = vintana(m), t = TONON[v.day]; return { head: `${t[0]} ${t[1]}`, facts: [['Day destiny', `${t[0]} ${t[1]}`, `${VINTANA_TEXT[t[2]]} ${t[0] === 'Vava' ? 'Vava is the mouth, the opening and strongest day.' : t[0] === 'Vonto' ? 'Vonto is the full middle day.' : 'Vody is the closing, gentlest day.'}`], ['Month', VINTANA[v.month][0], VINTANA_TEXT[v.month]]] }; },
  cycles: [cyc(VINTANA.map(v => v[0]), m => { const d = vintana(m).day; let s = 0; for (let i = 0; i < 12; i++) { if (d < s + VINTANA[i][1]) return i + (d - s + frac(m)) / VINTANA[i][1]; s += VINTANA[i][1]; } })] },
{ id: 'hawaiian', since: 1100, kind: 'moon', name: 'Hawaiian Moon nights', place: 'Hilo, Hawai‘i', lat: 19.72, lon: -155.08, era: 'Polynesian voyaging era to today', ring: 'nakshatras',
  about: 'Each night of the lunar month has a name that tells people when to plant, fish, pray or rest. Māori, Tahitian and other Polynesian calendars name the nights in closely related ways.',
  read(m) { const n = m.nightsSinceNewMoon, i = n < 1 ? 29 : Math.min(29, n - 1); return { head: `Night of ${MAHINA[i]}`, facts: [['Moon night', `${MAHINA[i]}, ${ordinal(i + 1)} of 30`, mahinaText(MAHINA[i])], ['Moonlight', `${Math.round((1 - Math.cos(m.age * Math.PI / 180)) * 50)}% lit`]] }; },
  cycles: [cyc(['Hilo', 'Hoaka', 'Kū', '‘Ole', 'Huna', 'Mōhalu', 'Hua', 'Akua', 'Hoku', 'Māhealani', 'Kulu', 'Lā‘au', '‘Ole', 'Kāloa', 'Kāne', 'Lono', 'Mauli', 'Muku'], m => { const n = Math.max(0, m.nightsSinceNewMoon), i = n < 1 ? 29 : Math.min(29, n - 1); return [0, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 5, 6, 7, 8, 9, 10, 11, 11, 11, 12, 12, 12, 13, 13, 13, 14, 15, 16, 17][i] + .5; })] },
{ id: 'lilly', since: 1647, kind: 'stars', name: 'Early modern European', place: 'London, England', lat: 51.51, lon: -.12, era: 'William Lilly’s Christian Astrology, 1647', ring: 'decans',
  about: 'Lilly answered thousands of questions from his house on the Strand by casting a chart for the moment of asking. Planets were scored like contestants, with points for sign, exaltation, triplicity and face.',
  read(m) { const d = dignities(m), p = m.timeKnown && m.planetaryHour, best = d[0], worst = d.at(-1); return { head: `${best.p} is strongest, ${worst.p} is weakest`, facts: [['Strongest planet', `${best.p}, ${best.n > 0 ? '+' : ''}${best.n}`, `In ${SIGNS[signOf(m.pos[best.p].lon)]}: ${best.why}.`], ['Weakest planet', `${worst.p}, ${worst.n}`, `In ${SIGNS[signOf(m.pos[worst.p].lon)]}: ${worst.why}.`], ['Planetary hour', ...(p ? [`Hour of ${p.hour} on the day of ${p.day}`, `The ${ordinal(p.n)} ${p.daytime ? 'daylight' : 'night'} hour.`] : NEEDS_TIME)]] }; } },
{ id: 'modern', since: 1890, kind: 'stars', name: 'Modern Western', place: 'Zürich, Switzerland', lat: 47.37, lon: 8.54, era: 'Alan Leo in London in the 1890s, Jungian readings from Zürich in the 1930s', ring: 'tropical',
  about: 'Alan Leo set the Sun back on its throne, and the Zürich circle followed the chart down into dream and shadow. Three outer powers, Uranus, Neptune and Pluto, entered as they were sighted, each arriving with the upheaval it governs.',
  read(m) { const s = p => signOf(m.pos[p].lon), a = aspects(m.pos).filter(x => ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars'].includes(x.a)); return { head: `Sun in ${SIGNS[s('Sun')]}, Moon in ${SIGNS[s('Moon')]}${m.timeKnown ? `, ${SIGNS[signOf(m.ang.asc)]} rising` : ''}`, facts: [['Sun', degree(m.pos.Sun.lon), SIGN_TEXT[s('Sun')]], ['Moon', degree(m.pos.Moon.lon), `The private self. ${SIGN_TEXT[s('Moon')]}`], ['Rising', ...(m.timeKnown ? [degree(m.ang.asc), `The first impression. ${SIGN_TEXT[signOf(m.ang.asc)]}`] : NEEDS_TIME)], ...['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'].filter(p => m.pos[p]).map(p => [p, degree(m.pos[p].lon)]), ...a.slice(0, 4).map(x => ['Aspect', `${x.a} ${x.word} ${x.b}`, `${x.orb.toFixed(1)}° from exact. ${{ 0: 'Fused.', 60: 'Cooperative.', 90: 'In friction.', 120: 'At ease.', 180: 'Pulling both ways.' }[x.deg]}`])] }; } },
{ id: 'uranian', since: 1913, kind: 'stars', name: 'Hamburg School', place: 'Hamburg, Germany', lat: 53.55, lon: 9.99, era: 'Alfred Witte, 1910s and 1920s', ring: 'tropical',
  about: 'Witte folded the zodiac onto a 90° dial and read midpoints: the halfway degree between two planets, touched by a third. Precise, mechanical, and banned under the Nazis.',
  read(m) {
    const P = Object.entries(m.pos).map(([k, v]) => [k, v.lon]), out = [];
    P.forEach(([a, x], i) => P.slice(i + 1).forEach(([b, y]) => { const mid = x + wrap(y - x) / 2; P.forEach(([c, z]) => { if (c === a || c === b) return; const o = Math.abs(mod(z - mid + 22.5, 45) - 22.5); if (o < 1) out.push([o, c, a, b]); }); })); out.sort((a, b) => a[0] - b[0]);
    const sm = mod(m.pos.Sun.lon + wrap(m.pos.Moon.lon - m.pos.Sun.lon) / 2, 360);
    return { head: out[0] ? `${out[0][1]} on the midpoint of ${out[0][2]} and ${out[0][3]}` : 'No tight midpoints', facts: [['Sun and Moon midpoint', degree(sm), 'The most personal point on the dial.'], ...out.slice(0, 5).map(([o, c, a, b]) => ['Planetary picture', `${c} = ${a} / ${b}`, `${(o * 60).toFixed(0)} arcminutes from exact.`])] };
  } },
{ id: 'locational', since: 1976, kind: 'stars', name: 'Astrocartography', place: 'San Francisco, USA', lat: 37.77, lon: -122.42, era: 'Jim Lewis, 1970s', ring: 'tropical',
  about: 'Every planet is rising, setting, overhead or underfoot somewhere on Earth at the instant of birth. Draw those places as lines and the globe becomes your chart. The coloured lines on this globe are exactly that.',
  read(m, o) { if (!m.timeKnown) return { head: 'Lines need the minute of birth', facts: [['Lines', ...NEEDS_TIME]] }; const n = o?.nearLines?.(m) ?? []; return { head: n[0] ? `${n[0].planet} ${n[0].angle} at this place` : 'Your lines on the globe', facts: n.slice(0, 5).map(x => [`${x.planet} ${x.angle}`, `${Math.round(x.off * 111)} km away`, x.off < 6 ? 'Close enough to count as strong.' : 'A faint influence at this distance.']) }; } },
{ id: 'humandesign', since: 1987, kind: 'stars', name: 'Human Design', place: 'Ibiza, Spain', lat: 38.98, lon: 1.43, era: 'Ra Uru Hu, 1987', ring: 'gates',
  about: 'For eight days and nights in January 1987 a Voice spoke in a ruined house on Ibiza, and Ra Uru Hu wrote. It gave him sixty-four gates around the wheel of the year, and two births for every person: the one you remember, and the one 88 degrees of Sun before it.',
  read(m) { const h = humanDesign(m); return { head: `${h.type}, profile ${h.profile}`, facts: [['Type', h.type, `${HD_TEXT[h.type]}`], ['Profile', h.profile], ['Conscious Sun', `Gate ${h.sun.g}, line ${h.sun.line}`], ['Defined centres', `${h.defined} of 9`], ['Channels', h.channels.join(', ') || 'None'], ['Design date', utName(h.designUt)]] }; } },
{ id: 'dreamspell', since: 1990, kind: 'days', name: 'Dreamspell', place: 'Maui, Hawai‘i', lat: 20.8, lon: -156.33, era: 'Received by José and Lloydine Argüelles, 1990', ring: 'tropical',
  about: 'A second thirteen-moon count, received in the last years of the great cycle. It lets the leap day fall outside time altogether, and so walks its own road beside the old Maya count. Hear both. Where they differ, the difference speaks.',
  read(m) { const k = dreamKin(m), t = (k.kin - 1) % 13, s = (k.kin - 1) % 20, c = ['Red', 'White', 'Blue', 'Yellow'][s % 4]; return { head: k.leapDay ? '0.0 Hunab Ku, a day outside the count' : `${c} ${TONES[t]} ${DREAM[s][0]}, kin ${k.kin}`, facts: k.leapDay ? [['Leap day', '0.0 Hunab Ku', '29 February has no kin in this system.']] : [['Galactic signature', `${c} ${TONES[t]} ${DREAM[s][0]}`, `The ${DREAM[s][0].toLowerCase()} ${DREAM[s][1]}.`], ['Kin', `${k.kin} of 260`]] }; },
  cycles: [cyc(TONES, m => (dreamKin(m).kin - 1) % 13 + frac(m)), cyc(DREAM.map(d => d[0]), m => (dreamKin(m).kin - 1) % 20 + frac(m))] },
{ id: 'celtic', since: 1946, kind: 'years', name: 'Celtic tree calendar', place: 'Deià, Mallorca', lat: 39.75, lon: 2.65, era: 'Robert Graves, 1946 to 1948', ring: 'tropical',
  about: 'Robert Graves heard thirteen trees speaking through the ogham letters while The White Goddess wrote itself through him. Each holds twenty-eight days. Between the Elder and the Birch lies one day that belongs to no tree.',
  read(m) { const g = m.greg, n = mod(m.jdn - toJdn(g.m === 12 && g.d >= 24 ? g.y : g.y - 1, 12, 24), 400); const leap = toJdn(g.y, 3, 1) - toJdn(g.y, 2, 28) === 2 && (g.m > 2) && !(g.m === 12 && g.d >= 24) ? 1 : 0, i = Math.floor((n - leap) / 28), t = TREES[i]; return t ? { head: t[0], facts: [['Birth tree', t[0], `${t[1]}.`]] } : { head: 'The nameless day', facts: [['Birth tree', 'None', 'The year and a day needs one day that belongs to no tree.']] }; },
  cycles: [cyc(TREES.map(t => t[0]), m => Math.min(12.99, (m.pos.Sun.lon + 88 + 360) % 360 / 360 * 13.03))] },
];
export const DESCENT = [
  ['babylon', 'hellenistic', -100, 'The twelve signs and the wandering gods travel west with Berossus and settle in Alexandria.'], ['egypt', 'hellenistic', -100, 'The thirty-six decans are folded into the signs, three to each.'],
  ['hellenistic', 'jyotish', 150, 'A Greek book of nativities is turned into Sanskrit as the Yavanajataka.'], ['babylon', 'jewish', 300, 'The months keep their Babylonian names in exile and return with them.'],
  ['hellenistic', 'persian', 600, 'Dorotheus and Valens pass through Pahlavi into Arabic.'], ['jyotish', 'persian', 771, 'An Indian astronomer brings the Sindhind to the caliph al-Mansur.'], ['persian', 'lilly', 1200, 'Abu Ma‘shar enters Latin at Toledo and governs Europe for five centuries.'],
  ['persian', 'malagasy', 1200, 'Arab sailors carry the Moon’s mansions to Madagascar.'], ['persian', 'ethiopian', 1600, 'The star books cross the Red Sea into Ge’ez.'], ['jyotish', 'burmese', 1050, 'The nakshatras and the nine planets reach Bagan with the monks.'], ['jyotish', 'thai', 1351, 'Brahmins keep the hours for the court of Ayutthaya.'],
  ['jyotish', 'tibetan', 1027, 'The Kalachakra crosses the Himalaya: the white calculation.'], ['bazi', 'tibetan', 1027, 'Animals, elements and trigrams climb the plateau: the black calculation.'], ['jyotish', 'javanese', 800, 'The Indian year takes root beside the older five-day market week.'], ['javanese', 'balinese', 1343, 'Majapahit carries the Pawukon across the strait, where it never stopped.'],
  ['jyotish', 'sukuyo', 806, 'Twenty-seven lodges travel India, Chang’an and Mount Kōya in a single manuscript.'], ['bazi', 'sukuyo', 806, 'Kūkai sails home from Tang China with the star sutra.'], ['bazi', 'ziwei', 1550, 'The hidden court is drawn up from the stems and branches.'], ['bazi', 'korean', 1400, 'The four pillars are raised in Joseon as Saju.'], ['bazi', 'vietnamese', -100, 'The twelve beasts go south, and the Rabbit becomes a Cat.'], ['bazi', 'ninestar', 1924, 'The nine stars of the River Map are set turning in Japan.'],
  ['maya', 'aztec', 1325, 'The 260 days are counted on in Nahuatl.'], ['maya', 'dreamspell', 1990, 'The count is heard a second time.'], ['lilly', 'modern', 1890, 'Alan Leo relights the English lamp.'], ['modern', 'uranian', 1913, 'Witte hears midpoints under the guns of the Eastern Front.'], ['modern', 'locational', 1976, 'Jim Lewis unrolls the chart across the globe.'], ['modern', 'humandesign', 1987, 'The zodiac gives the wheel.'], ['bazi', 'humandesign', 1987, 'The Book of Changes gives the gates.'],
];
export const byId = Object.fromEntries(TRADITIONS.map(t => [t.id, t]));

export function vintana(m) {
  return m.once('vintana', () => {
    const nm = m.newMoon, offs = m.offset / 24 + J2000 + .5, d0 = Math.max(0, m.jdn - Math.floor(nm + offs));
    const g = m.greg, start = y => A.SearchMoonPhase(0, time(toJdn(y, 3, 6) - J2000 - .5), 31).ut;
    let y = start(g.y); if (y > nm + 2) y = start(g.y - 1);
    const month = Math.min(11, Math.round((nm - y) / 29.53)); let first = 0; for (let i = 0; i < month; i++) first += VINTANA[i][1];
    return { month, day: (first + d0) % 28 };
  });
}
const gcCache = new Map();
export function greatConjunction(ut) { // latest Jupiter–Saturn conjunction before ut
  const key = Math.floor(ut / 200); if (gcCache.has(key)) return gcCache.get(key);
  const f = t => wrap(lon('Jupiter', t) - lon('Saturn', t)); let t = ut, a = f(t);
  for (let i = 0; i < 800; i++) { const u = t - 12, b = f(u); if (a >= 0 && b < 0 && a - b < 20) { let lo = u, hi = t; for (let k = 0; k < 18; k++) { const c = (lo + hi) / 2; f(c) < 0 ? lo = c : hi = c; } const r = { ut: lo, lon: lon('Saturn', lo) }; gcCache.set(key, r); return r; } t = u; a = b; }
  return { ut: t, lon: 0 };
}

// ---------- rings drawn around the sky ----------
const eq = (n, off = () => 0) => ut => Array.from({ length: n }, (_, i) => mod(i * 360 / n + off(ut), 360));
export const RINGS = {
  tropical: { r: [62, 68], labels: SIGNS, starts: eq(12), name: 'Seasonal zodiac' },
  decans: { r: [68.4, 71], labels: Array.from({ length: 36 }, (_, i) => FACES[i % 7]), starts: eq(36), name: 'Egyptian decans' },
  sidereal: { r: [73, 77.5], labels: BABYLON.map(b => b.replace(/^The /, '').replace('Stars and the Bull of Heaven', 'Bull of Heaven')), starts: eq(12, fagan), name: 'Star-fixed zodiac' },
  nakshatras: { r: [78, 82], labels: NAKSHATRAS.map(n => n[0]), starts: eq(27, lahiri), name: 'Indian Moon stations' },
  manazil: { r: [84, 87.5], labels: MANSIONS, starts: eq(28), name: 'Arabic Moon mansions' },
  lodges: { r: [88, 92.5], labels: [...LODGES].map((c, i) => `${c} ${LODGE_EN[i]}`), starts: ut => LODGE_LON.map(l => mod(l + precession2000(ut), 360)), name: 'Chinese lodges' },
  gates: { r: [94.5, 97.5], labels: GATES.map(String), starts: eq(64, () => 302), name: 'I Ching gates' },
};
const precession2000 = ut => { const t = ut / 36525; return (5028.796195 * t + 1.1054348 * t * t) / 3600; };
