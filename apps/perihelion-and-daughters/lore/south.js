// What five southern and eastern traditions say of a birth, condensed from the texts named above each table.
import { mod, PLANETS, lahiri, intlDate, ordinal } from '../core.js';
import { burmeseYear } from '../traditions.js';

// Brihat Jataka, tr. Chidambaram Iyer 1885: chapter 16, birth stars
const STARS = [
  "Fond of ornaments, fine looking, popular, skilled in work and intelligent.",
  "Successful at work, truthful, free from disease, able and free from grief.",
  "A glutton, fond of other men’s wives, of bright appearance and wide fame.",
  "Truthful, never covetous, clean in habits, sweet in speech, firm in views and fine looking.",
  "Without fixed principles, able, timid, well spoken, active, rich and given to sexual pleasures.",
  "Insincere, quick to anger, ungrateful, troublesome and addicted to wicked deeds.",
  "Devout, patient, good-natured and quiet; lives in comfort, holds wrong views, is sickly and thirsty, and pleased with trifles.",
  "In control of desire, generally liked, learned, rich and fond of charity.",
  "Inattentive to other people’s work, eats anything, sinful, ungrateful and skilled in cheating.",
  "Has many servants, honours gods and ancestors and is engaged in important work.",
  "Sweet in speech, liberal in gifts, wandering in habit; serves under kings.",
  "Generally liked, earns by learning and lives in comfort.",
  "Active and full of resources; shameless and merciless, a thief and a drunkard.",
  "Wears clothes and flowers of many colours; has beautiful eyes and limbs.",
  "Mild and quiet, self-controlled, skilled in trade, merciful, sweet in speech and charitable; bears thirst badly.",
  "Jealous of other people’s prosperity, tight with money, bright looking, distinct in speech; skilled at earning and at starting quarrels.",
  "Rich, lives in foreign lands, bears hunger badly and wanders from place to place.",
  "Has few friends; very cheerful, virtuous and quick to anger.",
  "Proud, rich, happy, harmless to others, firm in views; lives in luxury.",
  "Has an agreeable partner; proud and attached to friends.",
  "Obedient, learned in the rules of virtue, grateful; has many friends, returns favours and is generally liked.",
  "Prosperous, learned, rich and widely known, with a liberal-minded partner.",
  "Liberal in gifts, rich, brave and fond of music, yet tight with money.",
  "Harsh in speech, truthful, independent; suffers grief, conquers enemies and starts work without thinking.",
  "Suffers from grief; distinct in speech, skilled at earning, tight with money, and puts it at a partner’s disposal.",
  "An able speaker, happy and virtuous, with two generations depending on them; conquers enemies.",
  "Perfect of limb, liked by all, deeply learned, never covetous and rich.",
];
// Chapter 17, the Moon in the signs
const MOONS = [
  "Relents quickly, likes vegetables and hot food, loves travel, sex and women, makes friends with skill; has damaged nails and a wounded head; haughty, fickle, afraid of water, keeps no lasting wealth.",
  "Fine looking with a beautiful walk; liberal, influential, patient, loyal to friends, a great eater, fond of women; bears misfortune, suffers from phlegm, is parted from relatives, wealth and sons; happy young and old.",
  "Sharp, witty and sweet in speech; reads other people’s thoughts, is good at games, eats a great deal, is fond of women and music, skilled in love and dance.",
  "Walks fast, has an excellent friend, has wealth that grows and shrinks like the Moon, is subject to the influence of women and won over by kind words, loves water and forests.",
  "Quick to anger and long angry over trifles; haughty, hates women; suffers from hunger, thirst, belly-ache, toothache and worry; fond of meat, forests and hills; liberal, bold in a fight, fixed in principles, attached to the mother.",
  "Modest and mild of eye and walk; truthful, intelligent, sweet in speech, skilled in dance, music and painting; fond of sex; lives in foreign lands and enjoys other people’s houses.",
  "Respects holy people; intelligent, never covetous, tall, fond of travel, rich, a trader; subject to the influence of women; thin of limb and sickly; protects the family, yet is disgraced and rejected by it.",
  "Broad of eye and chest; parted from parents and teachers, and ill when young; respected by kings; not straightforward, and at pains to conceal sins.",
  "Liberal, an author, powerful in speech, busy with many works, of deep and inventive mind; hates relatives; yields to kindness and never to force.",
  "Attached to partner and children, open to advice, amiable, a writer; slow at work, wandering, tight with money, cannot bear cold, shameless and merciless.",
  "Tall and rough-skinned; deaf; attached to other men’s wives and drawn to other people’s wicked deeds; rises and falls by turns; fond of flowers and perfumes, loyal to friends, walks without tiring.",
  "Trades in goods of the sea, is fond of partner and clothes, subject to the influence of women, puts enemies to shame; rich, happy and learned.",
];
// Chapter 18, Satyacharya on the rising sign
const RISING = [
  "Quick to anger, brings on quarrels, acts against own views, tight with money, suffers grief; parted young from parents and teacher; helps relatives, travels abroad. Meets death by weapons, poison, bile, the people around them, fire, rain, prison or a fall.",
  "Liberal, a spendthrift, treats parents badly, does wicked deeds; fond of work, earns much, always fond of the partner; suffers from weapons. Meets death by weapons, ropes or animals in foreign lands, or by overwork, water, a spear, want of exercise or four-footed beasts.",
  "Sweet in speech, does excellent work, liked by teachers; of small understanding, not very active, puts others to disgrace; earns and spends much; free from serious disease. Meets death by snake-bite, poison, animals or water.",
  "Without fixed principles, timid, haughty; spends other people’s property, is disgraced by relatives and enemies, loses children, has disease of the genitals; grateful, quick to understand, a master over others. Meets death by a neck ornament or rope, phlegm, broken bones, a sword cut or dropsy.",
  "Severe, tight with money, sinful by nature, annoys relatives, keeps hidden; supports the family by many kinds of work; renowned, able and energetic; ails in waist, knees and teeth. Meets death by weapons, harmful animals, poison, wood, disease, water creatures or starvation.",
  "Sweet in speech, very beautiful, rich, skilled in work, inclined to virtue; tight with money, on bad terms with brothers and sisters; receives wounds. Meets death by four-footed beasts, weapons, bile, grief, fire or rope.",
  "Harsh, starts work without thinking, grateful, acquires much, famous for generosity, virtuous, fond of a fight; hides from trouble with relatives, loses the partner, suffers grief. Meets death by a famous man, relatives, tame beasts, sweating, parting from what is desired, or a tiring journey.",
  "Harsh, a master over others, protects a large family, spends much; hated by relatives, loses virtue; lives without comfort, has their own people for enemies, suffers many diseases; bad-tempered over the partner; yields to a foe from fear of the sword. Meets death by prison, blows, a sword cut, bad diseases or fire.",
  "Skilled in work, bold in a fight, learned in law, respected by many; loses property to thieves, fire or the king; troubles brothers, is indifferent to virtue, quarrels with the partner. Meets death by four-footed beasts, snakes, the king or prison.",
  "Timid, starts work without thinking, tight with money, lives in plenty, gains by courage, keeps fasts; suffers prison and disease. Meets death by children, wind, weapons, the king, poison, a fall, an elephant, bile or indigestion.",
  "Inactive and harsh, fond of wicked deeds, hated by relatives, teachers, enemies and friends; wastes money, gives none to charity, makes a show of virtue; acquires much; suffers from phlegm in the chest. Meets death by pains in the belly, vomiting, or drugs given by women.",
  "A sage, active, remarkable for both gain and loss, inclined to virtue, helps the father; has good servants and relatives, and bad enemies. Meets death by disease, corrupted blood, snake-bite, a lion, leaders of men, venereal disease, drugs, fasting or a tiring journey.",
];
// Chapter 13, the Moon counted from the Sun, and planets beside the Moon
const PHASE = [
  "poor",
  "moderate",
  "excellent",
];
const YOGA = {"s": ["Sunapha", "Self-made property, intelligence, wealth and renown."], "a": ["Anapha", "Influence and authority, freedom from disease, control over the passions, renown, neat dress, freedom from grief."], "d": ["Durudhura", "Pleasures of every kind, wealth, liberality in gifts and good servants."], "k": ["Kemadruma", "Dirty, poor, given to grief, wicked, does deeds beneath their rank, serves others; some writers cancel it when a planet sits with the Moon."]};
const YPLANET = {"Mars": "active, fond of a fight, wealthy, acts without thinking", "Mercury": "skilled in work, well spoken, learned in music and the arts", "Jupiter": "wealthy and virtuous, always in comfort, respected by the king", "Venus": "very wealthy, enjoying every pleasure", "Saturn": "enjoys other people’s property, takes up various works, leads parties of people"};
// Chapter 14, two planets in one sign
const PAIRS = {"Sun Moon": "a maker of engines, and a worker in stone", "Sun Mars": "addicted to sinful deeds", "Sun Mercury": "skilled in work, intelligent, famous, living in comfort", "Sun Jupiter": "cruel, and works for others", "Sun Venus": "earns by public sports and weapons", "Sun Saturn": "skilled in metalwork and earthenware", "Moon Mars": "earns by selling works of art, liquor and pots; a trouble to the mother", "Moon Mercury": "sweet in speech, skilled at interpreting literature, popular and famous", "Moon Jupiter": "defeats enemies, important in the family, not firm in views, very rich", "Moon Venus": "skilled in cloth: weaving, stitching, dyeing, trading", "Moon Saturn": "poor, and treats the father badly", "Mars Mercury": "deals in roots, oil and works of art; skilled in duels", "Mars Jupiter": "chief of a town, and acquires money", "Mars Venus": "protects cattle, fights duels, skilled in work, goes after other men’s wives, a gambler", "Mars Saturn": "given to grief, a liar, despised by others", "Mercury Jupiter": "skilled in duels, fond of music, learned in dance", "Mercury Venus": "well spoken, a ruler over people", "Mercury Saturn": "skilled at deceiving, and rejects a teacher’s advice", "Jupiter Venus": "learned in a respected subject, wealthy, of many virtues", "Jupiter Saturn": "a barber, a potman or a cook", "Venus Saturn": "short-sighted, helped to wealth by a young woman’s friendship, skilled in writing and painting"};
// Brihat Samhita, tr. Subrahmanya Sastri 1946: chapter 69, the five great persons
const GREAT = {"Mars": ["Ruchaka", "heroic, cruel, hardy, a leader of people and of a gang of thieves; clever in spells and black magic; destroys enemies; dies at 70 by weapon or fire"], "Mercury": ["Bhadra", "steady in mind, tolerant, grateful, versed in the arts, brave, fond of contemplation; does not tolerate relatives; rules for 80 years and dies at a place of pilgrimage"], "Jupiter": ["Hamsa", "a voice sweet as a swan’s; takes pleasure in water; holds power for 90 years and meets the end in a forest"], "Venus": ["Malavya", "of cultured mind, gaining wealth by prowess; lives 70 years and dies in a sacred place"], "Saturn": ["Sasa", "roguish, fond of other men’s wives, fickle, heroic, devoted to the mother, a lover of forests, mountains and rivers; afflicted with colic or fistula; dies at 70"]}, OWN = { Mars: [0, 7, 9], Mercury: [2, 5], Jupiter: [8, 11, 3], Venus: [1, 6, 11], Saturn: [9, 10, 6] };
// Chapter 104, the Moon passing through the houses counted from the birth Moon
const TRANSIT = [
  "gives excellent dishes, couches and shawls",
  "reduces honour and wealth and brings impediments",
  "brings clothes, wealth, success and happiness",
  "makes one lose trust in others",
  "brings humiliation, illness, grief and an obstructed journey",
  "brings wealth and happiness and destroys enemies and diseases",
  "brings vehicles, honour, couches, food and money",
  "frightens like a snake stepped on by accident",
  "causes imprisonment, agony, suffering and stomach disease",
  "gives a position of authority and the task accomplished",
  "brings prosperity, meetings with friends, riches and joy",
  "brings expenses, and blemishes by one’s own action",
];
const GOOD = { Sun: [3, 6, 10, 11], Mars: [3, 6, 11], Mercury: [2, 4, 6, 8, 10, 11], Jupiter: [2, 5, 7, 9, 11], Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12], Saturn: [3, 6, 11] };
const OLD = PLANETS.slice(0, 7), rasi = (m, p) => Math.floor(m.sid(p) / 30), cap = s => s[0].toUpperCase() + s.slice(1);

const jyotish = {
  birth(m) {
    const s = Object.fromEntries(OLD.map(p => [p, rasi(m, p)])), out = [], lagna = m.timeKnown && m.ang ? Math.floor(mod(m.ang.asc - lahiri(m.ut), 360) / 30) : null;
    out.push(['Born under this star', STARS[Math.floor(m.sid('Moon') / (40 / 3))]], ['Moon in the sign', MOONS[s.Moon]]);
    if (lagna !== null) out.push(['Rising sign', RISING[lagna]]);
    const at = d => OLD.slice(2).filter(p => mod(s[p] - s.Moon, 12) === d), two = at(1), twelve = at(11), y = YOGA[two.length && twelve.length ? 'd' : two.length ? 's' : twelve.length ? 'a' : 'k'], by = [...two, ...twelve][0];
    out.push(['Beside the Moon', y[0], y[1] + (by ? ` From ${by}: ${YPLANET[by]}.` : '')]);
    const great = lagna !== null && Object.keys(GREAT).find(p => OWN[p].includes(s[p]) && mod(s[p] - lagna, 3) === 0);
    if (great) out.push(['Great person', GREAT[great][0], cap(`${GREAT[great][1]}.`)]);
    const pair = Object.keys(PAIRS).filter(k => { const [a, b] = k.split(' '); return s[a] === s[b]; })[0];
    if (pair) out.push(['Together', pair.replace(' ', ' and '), cap(`${PAIRS[pair]}.`)]);
    out.push(['Moon from the Sun', cap(PHASE[mod(s.Moon - s.Sun, 3)]) + ' in conduct, wealth, knowledge, intelligence and skill']);
    while (out.flat().join(' ').length > 1050) out.pop(); // the lesser rules come last
    return out;
  },
  between(natal, now) {
    const from = p => mod(rasi(now, p) - rasi(natal, 'Moon'), 12) + 1, t = TRANSIT[from('Moon') - 1], good = Object.keys(GOOD).filter(p => GOOD[p].includes(from(p)));
    return [...(t ? [`The Moon, passing the ${ordinal(from('Moon'))} place from the birth Moon, ${t}`] : []), ...(good.length ? [`Well placed from the birth Moon today: ${good.join(', ')}`] : [])];
  },
};

// The Burman, Shway Yoe 1910: character by weekday, planet years, the count of eights, the hostile pairs
const BCHAR = [
  "Parsimonious.",
  "Jealous.",
  "Honest.",
  "Short-tempered, but soon calm again.",
  "Mild.",
  "Talkative.",
  "Hot-tempered and quarrelsome.",
  "Short-tempered but soon calm, and more so than the morning-born.",
];
const BNAME = [
  "A, or any vowel",
  "K, Kh, G, Gh or Ng",
  "S, Hs, Z, Zh or Ny",
  "L or W",
  "P, Hp, B, Hb or M",
  "Th or H",
  "T, Ht, D, Dh or N",
  "Y, or the Y sounded R",
];
const HOUSE = [
  "change",
  "fame",
  "kingship",
  "leadership",
  "extremity",
  "wealth",
  "sickness",
];
const BPLANET = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu'], BDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday morning', 'Thursday', 'Friday', 'Saturday', 'Wednesday afternoon'];
const ROUND = [0, 1, 2, 3, 6, 4, 7, 5], YEARS = [6, 15, 8, 17, 10, 19, 12, 21]; // clockwise from the north-east
const HOSTILE = [3, 5, 7, 0, 6, 1, 4, 2], FRIEND = [4, 3, 5, 1, 0, 2, 7, 6];
const span = (day, age) => { let i = ROUND.indexOf(day), from = 0; for (age = mod(age, 108); ; i = (i + 1) % 8) { if (age < from + YEARS[i]) return { day: ROUND[i], from, to: from + YEARS[i] }; from += YEARS[i]; } };
const saturn = day => { let from = 0; for (let i = ROUND.indexOf(day); ROUND[i] !== 6; i = (i + 1) % 8) from += YEARS[i]; return [from, from + 10]; };
const ageOf = (natal, now) => now.y - natal.y - (now.m < natal.m || now.m === natal.m && now.d < natal.d ? 1 : 0);
const bday = m => m.dow === 3 && m.timeKnown && m.hour >= 12 ? 7 : m.dow;
const house = (m, day) => mod(burmeseYear(m.jdn) - ((day === 7 ? 3 : day) + 1) % 7, 7);

const burmese = {
  birth(m) {
    const d = bday(m), [a, b] = saturn(d), good = [1, 5, 2, 3].flatMap(h => [0, 1, 2, 3, 4, 5, 6].filter(p => house(m, p) === h).map(p => `${BPLANET[p]} (${HOUSE[h]})`)), out = [];
    out.push(['Character of the day', BCHAR[d]], ['Letters of the day', BNAME[d], 'A respectable family begins the name with a letter of the birth day.']);
    if (house(m, d) === 5) out.push(['House of the birth planet', 'Wealth', 'Born in the house of wealth: respected by peers, of high ideals, self-made and generous.']);
    out.push(['Planets in the good houses', good.join(', ')], ['Friend day', BDAY[FRIEND[d]]], ['Hostile day', BDAY[HOSTILE[d]], 'By the old rhyme of the hostile pairs, if the two marry they will certainly have a short life.']);
    let from = 0; const run = ROUND.map((_, i) => ROUND[(ROUND.indexOf(d) + i) % 8]).map(p => `${BPLANET[p]} to ${from += YEARS[ROUND.indexOf(p)]}`);
    out.push(['Planet years', run.join(', '), 'The ages at which each planet’s rule ends.'], ['Saturn’s years', `Ages ${a} to ${b}`, 'Years of danger, when a person does most of the stupid and vicious things of a life.']);
    return out;
  },
  between(natal, now) {
    const age = ageOf(natal, now); if (age < 0) return [];
    const d = bday(natal), p = span(d, age), y = ROUND[(ROUND.indexOf(d) + (age % 8 || 1) - 1) % 8], easy = [1, 3, 4, 5].includes(y);
    return [`Age ${age} is in ${BPLANET[p.day]}’s years, whose house at birth is ${HOUSE[house(natal, p.day)]}`, `By the count of eights, this year falls to ${BPLANET[y]}, ${easy ? 'happy in its influence' : y > 5 ? 'of a particularly sinister influence' : 'not so good'}`];
  },
};

// Tamra Phrommachat: the figure for each animal year and weekday (Sunday with Saturday, then Monday to Friday)
const FIGURES = [
  "A deity riding a rat. Quick-witted, rarely outdone, always has reasons, disagrees with the partner.",
  "A deity in a royal barge. Rises in public service; trade by water or in other lands goes well, by land less so.",
  "A woman riding an ox. Not their own master; nothing comes without work; tough, sturdy and harmless to everyone.",
  "A woman keeping house. Prosperous, backed into high office, well spoken, loved by people.",
  "A man pounding rice. Hard toil of body and mind for a living; others often try to draw them into crime; money does not stay; always wandering.",
  "A deity riding a naga. Cruel and touchy, quick to anger, soon over it; cares little for friends, travels alone; always meets obstacles and trouble.",
  "A person riding an ox. Rich but uneasy, moody and self-willed; company, but few true friends; does well elsewhere.",
  "A prisoner in the stocks. Trouble among relatives over inheritance, ending in court, or else constant illness; money goes on trifles.",
  "A person on a fine Sindh horse. Lucky in business with foreigners, invited abroad, rises fast in public service.",
  "A quarrelling couple. Trouble comes from their own mouth; argues with superiors, is seldom promoted, has enemies wherever they live.",
  "A child riding an ox. Advances on their own legs; hard when young, successful when grown, easier with age.",
  "A person riding a naga. Cruel, quick to anger, moody, leans on power; feared while it lasts, ignored once it goes.",
  "A giant spirit riding a tiger. Cruel, quick to anger, soon over it, self-willed; talks believably, likes to swear oaths; good in office.",
  "A person surrounded by attendants. Rises fast in service, liked by elders, helped by friends; speaks with reason, attracts.",
  "A woman riding a naga. A grumbler without reason; a man is moody and jealous, a woman much loved; minds other people’s business more than their own.",
  "A man lying in a royal house. At ease, well supported, quick to rise; trade and farming both pay.",
  "A woman keeping house. Respects elders, speaks little but with reason, loves peace; hard-working and stingy.",
  "A lord riding a naga. Powerful and respected, but drunk on power, unsure, gullible, fond of flattery; quarrelsome, brings trouble on self and family.",
  "A woman riding a rabbit. A smooth, successful life with goods and money, free from illness, but unlucky with partners.",
  "A lord on a fine Sindh horse. High rank; leaves work that later generations remember; crowds gather wherever they go.",
  "A person in a boat, shaded by a parasol. Fortunate, rarely meets hardship; property is waiting from birth.",
  "Madri gathering forest fruit for her family. Parted from loved things, without a home and falsely accused; troubled early, comfortable in the end.",
  "Two men quarrelling. Trouble from their own words; warned not to be gullible and not to pass on gossip.",
  "A person riding a naga. Brave and bold in speech, trusted by people, high in fortune; often ill and in poor health, and must take care.",
  "A deity riding a naga. Hot-tempered, soon over it, but keeps envy long in the heart; powerful in office.",
  "A lord seated on a dais. Fortunate, respected and feared, often lucky; office, farming and trade all pay.",
  "A person under punishment. Troubled in body and mind, with enemies always waiting to do harm; often ill, at a cost of time and money.",
  "A mahout. Falls on hard times; works for superiors who do not see the good done; money does not stay; followers only bring trouble.",
  "A nobleman on horseback. Comfortable, served wherever they go, often travels far.",
  "A lord riding a naga. Hot-headed, self-willed, boastful, lords it over others, always in a hurry; serves superiors well.",
  "A person riding a snake. Powerful, with many followers, feared; cruel, sharp-tongued, not very just in the use of power.",
  "A lord on a tour of inspection. Loved and respected, fair, a protector; cannot sit still, loves to travel.",
  "People quarrelling. Often sickly, with parents parted; a man has many loves; a woman is unlucky with a partner.",
  "A lord seated on a dais. Much property and many who depend on them; rises above others; farm and trade yield well.",
  "A mahout. Falls on hard times; does other people’s bidding until no longer their own master; little saved; trouble over partners.",
  "A lord riding a naga. Stubborn, arrogant about their post, hot-headed, soon over it; advances in office, loses in trade.",
  "A deity on horseback. Gentle and polite, excellent with the public; better in farming or trade than in office, where others envy.",
  "A mahout. Few relatives or friends, a hard living, obstructed and blamed at work, losing in trade; very unlucky.",
  "A quarrelling couple. Many enemies; spends on the wrong things; disputes in court or at home.",
  "A deity on a fine Sindh horse. High in fortune, loved wherever they go; office, farming and business all prosper.",
  "A lord on a litter. Rises high even from a humble family; quick-witted, with many friends and followers.",
  "A deity riding a naga. Self-willed, impatient for success, careless of justice, misuses power; rises fast; no one cares when they fall; makes many enemies.",
  "A goddess riding a goat. Charitable, generous to all, honest and intelligent; does best in their own business.",
  "A drunkard paddling a boat. Always falling ill; money and loved things do not stay; a hard living.",
  "A deity on a fine Sindh horse. Powerful and respected, favoured by elders; away from home does less well and falls ill.",
  "A lady seated on a dais. Lucky, always receiving gifts, with many followers; peaceful and happy.",
  "A person riding an elephant. Parted from family and in hardship when young, wanders far without a home, comfortable in old age.",
  "A deity riding a naga. Quick to anger, soon over it, self-willed, insolent, boastful, stubborn, ambitious beyond their means; strong in office, poor in trade.",
  "A giant riding a monkey. Cruel and fierce; hard put to find a living or a home.",
  "A deity under the white parasol. Fortunate, a leader of people, honest and no good at cheating; does well elsewhere.",
  "People quarrelling. Disputes everywhere, little happiness, many enemies; money does not stay; a cheat by nature and often punished.",
  "A quarrelling couple. Partnerships do not last; without relatives or friends, often held down; likes rough company and is drawn to low and crooked ways.",
  "A person riding an elephant. Parted from parents and hard pressed when young; authority and fair means later.",
  "A deity riding a naga. Quick to anger, soon over it; respected in office; pleasure-loving and sensual.",
  "A giant riding a rooster. Savage, quick to anger, soon over it, self-willed, domineering; does well elsewhere.",
  "A lord on horseback. Fortunate, promoted fast, often moves house; farming and trade pay.",
  "A lord seated on a dais. Powerful, well backed with money, rises in office; a man is a flirt, a woman unlucky in love.",
  "A deity riding an elephant. Orphaned young and leaves home, travels far and often, powerful in office, grows rich.",
  "A market woman with goods on a pole. Obstacles and weariness; hard going without schooling.",
  "A lord riding a naga. Quick in everything, hot-headed, soon over it, stubborn, ruled by moods; rises high in office.",
  "A spirit woman riding a dog. Cruel, wicked and vile, self-willed, brought to hardship by partners; earns enough not to be poor.",
  "A lord on a dais, fanned by an attendant. Powerful, head of others; farm and business thrive; well served.",
  "A deity seated on a throne. Kind-hearted, comfortable, untroubled, quick to advance.",
  "A lord riding an elephant. Tired in body, easy in mind; favoured by elders, widely honoured; travels and moves house often.",
  "A lord on horseback. Loves to travel in search of fortune; moral and respected; often transferred; good at distant trade.",
  "A deity riding a naga. Quick to anger, soon over it, self-willed; good in business, poor in office.",
  "A woman riding a pig. Slow and clumsy in manner; earns enough, but money does not stay.",
  "A lord carried in a litter. Charitable and respected, someone others lean on; rises in office.",
  "A lord seated on a dais. Powerful, honoured in other towns, charming in talk, loved by people.",
  "A deity riding an elephant. Likes to serve superiors, advances with honour, does best in other towns.",
  "A lord seated on a dais. Famous, high in rank, with many followers, feared; unlucky with partners.",
  "A deity riding a naga. Restless, self-willed, in a hurry; at odds with superiors and colleagues; many enemies, losses in trade.",
];
const YEAR = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig']; // each begins on 13 April
// Another text on the weekdays, Sunday to Saturday
const TDAY = [
  "Garuda, of stone. Liked by all, charitable at heart, quick to believe others; trouble and sorrow at 21, angry disputes at 25; must guard their speech at 26 and 27; gains after that.",
  "Tiger, of wood. Eloquent and overreaching; quick to anger, soon over it; foul-mouthed, makes enemies, scatters money; trouble at 15 through bad company, misfortune to beware at 30, happy past 50.",
  "Lion, of iron. Inclined to soldiering, with friends everywhere; favours go unseen, money does not stay, kin cannot be relied on; sorrow at 15, raging illness at 25, grief up to 40, then happiness.",
  "Dog, of ash. Illness and lawsuits at 13. Hard-working and haughty, well informed; favours go unseen, money does not stay; leaves home; bold in speech without pausing to think; illness and danger at 58.",
  "Rat, of water. Fierce and very clever; loves study, expert with the pen and in talk; grief and misfortune at 15.",
  "Rat, of wind. Very ambitious and overbearing, foul-mouthed; seldom angry and soon over it; makes money fast and wastes it; illness at 11, rich in friends at 25, fairly well off at 40.",
  "Naga, of fire. Fierce, with anger like flame; a great rowdy with a vile streak, drawn to hooligans; lustful, with many wives; loves a noisy good time; loses something loved at 15, moves at 20, has money seized and disputes at 30, good fortune after.",
];
// The calendar months, April to March
const TMONTH = [
  "Fun-loving and open-hearted, fond of gambling and travel; dislikes work and only plays; does well away from the birthplace.",
  "Serious, polite and gentle, at ease with all ranks; tireless for the common good; envied by colleagues.",
  "Good-looking and charming, flirtatious, skilled at pleasing talk, fastidious in dress; haughty towards their own sex, who envy them.",
  "Unreliable in speech, does not keep promises, forgetful, not fond of work; roams; teaches what they cannot do; likes bad friends; acts rich while poor; meets hardship even if born to wealth.",
  "Honest and dutiful, keeps their word, brave; blunt to the point of offence; quick to anger, soon over it; too serious about work.",
  "Unlucky and without backers, must support themselves; hardship from childhood, better from middle age; ruled by lust, spares no one’s child or spouse; coarse and lewd in speech; some sincerity and morals; takes no advantage and lets none be taken.",
  "Sweet in speech, honest, a lover of truth; does as they please; money does not stay; likes bad company; an easy childhood, then hard middle years, often cheated by friends.",
  "Born to comfort, yet often troubled by disease; wise and well liked, but haughty; forgets themselves in power, is rude, and makes many enemies by it; fastidious in dress; wants to stand out and be praised.",
  "Calm, just, faithful and compassionate; but untidy in work, awkward in company, without initiative, led by other people’s opinions; intelligent but lazy.",
  "Impetuous, quick to anger and soon over it; cruel, envious, vengeful; says one thing and means another; charitable in old age; many enemies seek their life.",
  "Of wavering mind; hasty and careless in work, acts for show, makes trouble for others; sweet and flattering in speech; charming, crafty and full of tricks.",
  "Faint-hearted, with groundless fears; fun-loving, fond of beauty; forgets home, seeks fortune elsewhere; sweet in speech, touchy, gullible, very stubborn at times; often troubled by disease.",
];
const BYDAY = [1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1]; // Rat to Pig: 1 where the book prefers birth by day
// Taksa: eight places counted from the birth day
const TAKSA = [
  ["Boriwan", "family and dependants"],
  ["Ayu", "life and the way of living"],
  ["Det", "authority, honour and study"],
  ["Si", "money, blessing and luck"],
  ["Mula", "inheritance and family standing"],
  ["Utsaha", "diligence and the results of work"],
  ["Montri", "patrons and helpers"],
  ["Kalakini", "evil, enemies and obstacles"],
];
const TORDER = [0, 1, 2, 3, 6, 4, 7, 5], TNAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Wednesday night'];
const LETTERS = ['all vowels', 'ก ข ค ฆ ง', 'จ ฉ ช ซ ฌ ญ', 'ฎ ฏ ฐ ฑ ฒ ณ', 'บ ป ผ ฝ พ ฟ ภ ม', 'ศ ษ ส ห ฬ ฮ', 'ด ต ถ ท ธ น', 'ย ร ล ว'], FOE = [2, 4, 0, 5, 1, [3, 6], 5, null];
const tday = m => m.dow === 3 && m.timeKnown && m.hour >= 18 ? 7 : m.dow, place = (day, n) => TORDER[(TORDER.indexOf(day) + n) % 8];
const tyear = m => mod(m.y - 4 - (m.m < 4 || m.m === 4 && m.d < 13 ? 1 : 0), 12);

const thai = {
  birth(m) {
    const d = tday(m), a = tyear(m), [fig, ...rest] = FIGURES[a * 6 + (m.dow === 6 ? 0 : m.dow)].split('. '), out = [[`${YEAR[a]} year, ${TNAME[m.dow]}`, fig, rest.join('. ')]];
    if (TDAY[d]) out.push(['Emblem of the day', ...(([e, ...r]) => [e, r.join('. ')])(TDAY[d].split('. '))]);
    out.push(['Birth month', TMONTH[mod(m.m - 4, 12)]]);
    if (m.timeKnown && m.sun) { const day = m.sun.rise > m.sun.set; out.push([`Born by ${day ? 'day' : 'night'}`, `${day === !!BYDAY[a] ? 'The' : 'Not the'} better half for this year`]); }
    out.push(['Day of fortune', TNAME[place(d, 3)], cap(`${TAKSA[3][1]}.`)], ['Day of patrons', TNAME[place(d, 6)], cap(`${TAKSA[6][1]}.`)], ['Day of misfortune', TNAME[place(d, 7)], `${cap(TAKSA[7][1])}; a name should avoid its letters: ${LETTERS[place(d, 7)]}.`]);
    out.push(['Friend day', TNAME[FRIEND[d]], FOE[d] === null ? undefined : `Hostile day: ${[FOE[d]].flat().map(x => TNAME[x]).join(' and ')}.`].filter(x => x !== undefined));
    return out;
  },
  between(natal, now) {
    const age = ageOf(natal, now), d = tday(natal), t = tday(now), k = TAKSA[mod(TORDER.indexOf(t) - TORDER.indexOf(d), 8)]; if (age < 0) return [];
    return [`Today, ${TNAME[t]}, stands in the birth day’s place of ${k[1]} (${k[0]})`, `By the great Taksa this is a time ruled by ${BPLANET[span(d, age).day]}`];
  },
};

// Talmud, Shabbat 156a: what Rabbi Yehoshua ben Levi’s notebook says of each day of the week
const WEEK = [
  "All one thing: wholly for the best or wholly for the worst, because light and darkness were created on that day.",
  "Short-tempered, because the upper and lower waters were divided on that day.",
  "Rich and promiscuous, because plants were created on that day, which grow abundantly but mixed together without boundaries.",
  "Wise and enlightened, because the lights were hung in the heavens on that day.",
  "One who performs acts of kindness, because fish and birds were created on that day, fed by God’s kindness alone.",
  "A seeker. Rav Naḥman bar Yitzḥak: one who seeks out commandments.",
  "Will die on the Sabbath, because the great day was desecrated for their sake; and will be called a person of great sanctity, having been born on the sacred day.",
];
// Sefer Yetzirah, Gra version, chapter 4: the letter of each day; short version, chapter 5: the part of the body formed with each month
const LETTER = [
  "Bet, king over wisdom. With it were formed the Moon and the right eye.",
  "Gimel, king over wealth. With it were formed Mars and the right ear.",
  "Dalet, king over seed. With it were formed the Sun and the right nostril.",
  "Kaf, king over life. With it were formed Venus and the left eye.",
  "Pe, king over dominion. With it were formed Mercury and the left ear.",
  "Resh, king over peace. With it were formed Saturn and the left nostril.",
  "Tav, king over grace. With it were formed Jupiter and the mouth.",
];
const OPPOSITE = [
  "folly",
  "poverty",
  "desolation",
  "death",
  "servitude",
  "war",
  "ugliness",
];
const LIMB = {"Nisan": "the right hand", "Iyar": "the left hand", "Sivan": "the right foot", "Tamuz": "the left foot", "Av": "the right kidney", "Elul": "the left kidney", "Tishri": "the liver", "Heshvan": "the spleen", "Kislev": "the gall", "Tevet": "the first stomach", "Shevat": "the stomach", "Adar": "the gizzard"};
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Sabbath'];
const dusk = m => m.timeKnown && m.sun && m.sun.set > m.sun.rise && m.hour > 12 ? 1 : 0; // the day begins at sunset
const hebrew = m => intlDate('hebrew', { jdn: m.jdn + dusk(m) }), hmonth = c => c.monthName.replace(/ I+$/, '');

const jewish = {
  birth(m) {
    const w = (m.dow + dusk(m)) % 7, limb = LIMB[hmonth(hebrew(m))], [head, ...rest] = LETTER[w].split('. '), out = [[`Born on ${w === 6 ? 'the Sabbath' : `a ${DAY[w]}`}`, WEEK[w], 'Rabbi Ḥanina objected that the hour, not the day, decides. Rabbi Yoḥanan held that no constellation rules Israel.'], ['Letter of the day', head, `${rest.join('. ')}${OPPOSITE[w] ? ` Its opposite is ${OPPOSITE[w]}.` : ''}`]];
    if (limb) out.push(['Part of the body', cap(limb), 'Formed with the letter of the birth month.']);
    return out;
  },
  between(natal, now) {
    const a = hebrew(natal), b = hebrew(now), k = hmonth(b), out = [];
    if (a.day === b.day && hmonth(a) === k && b.year > a.year) out.push('Today is the Hebrew birthday. The Jerusalem Talmud reports the belief that no one easily falls on their birthday.');
    if (k === 'Av') out.push('This is Av, when fortune is bad: Rav Pappa advises keeping out of lawsuits.');
    if (k === 'Adar') out.push('This is Adar, when fortune is good: Rav Pappa advises having lawsuits heard now.');
    return out;
  },
};

// Awde Negest: the stars set over the months, Megabit to Yekatit
const KOKEB = [
  ["Hamal", "the ram", "fire", "Bright-minded, very forceful and bold, gifted in speech; wins through by firmness; joins factions, though not deceitful; gives even if they must borrow; cannot tell friend from enemy. Lustful. Old age passes in grief, perhaps with a long imprisonment. Gravely ill at 15 and 22; misfortune at 50. Must beware of fire and flood. Dies at 82."],
  ["Sawr", "the ox", "earth", "Gentle and secretive, fond of ornament, stingy; vain, self-righteous, jealous and envious; oppresses those below; fearless, fickle, trusted by no one and trusting none; takes no advice. A glutton, drunk on a little drink. Money runs out late in life, and eye disease threatens in old age. Ill at 9; death threatens at 40. Dies at 70."],
  ["Gawz", "the pair", "wind", "Restless, clever and scheming, sweet-tongued, quick to grasp things; a merciless grudge-keeper who swears lightly and wants praise; hears much, says little; good at flattering and deceiving. Lecherous. Servants and relatives become enemies; recovers quickly when ill. Calamity threatens at 7, illness at 20 and 45. Dies at 80 of a stabbing pain."],
  ["Sertan", "the crab", "water", "Soft, reserved and perceptive; patient in great matters, angry in small; disloyal, untruthful, refuses requests; great grief and joy take turns; a fickle deceiver, fond of money; loves work; stubborn, lustful and malicious; made for poetry and the harp. Drinks heavily and is overcome by it. A child wastes the money, and a child dies. Poor after 60. Deadly war threatens. Dies at 69 or 70, spitting blood."],
  ["Asad", "the lion", "fire", "Pure in soul, simple of heart, cheerful, with great presence; greedy for money, quick to anger, soon over it; very envious and jealous, tells others’ faults, has many sins, is lecherous, likes to look spiritual and be praised. Imprisoned twice, but soon freed. Loses the partner, some of the children and, three times, the money. In danger at 10, 24, 30 and 40; dies suddenly at 79."],
  ["Sunbula", "the owl", "earth", "Deep in counsel and useful to others; a liar and a boaster; timid at first, bold with time; quick with an answer; fools people, a sly cheat; made for the city; trusts in God; laughs much. Lustful. Destroys their own luck. Calamity threatens at 27. Gravely ill at 37, to the point of death; with earnest prayer lives to 69."],
  ["Mizan", "the scales", "wind", "Quick-tempered and talkative, strong in faith, lives in sorrow; full of counsel, a guesser of hearts; hates relatives, loves strangers; a miser who gives nothing, sulky, unfair in judgement, belittles people. Secretly envious and a backbiter; a glutton at table. Imprisoned, the house seized and plundered; a great accident on a Friday. Wounded in war at 30. Dies at 65 or 70."],
  ["Aqrab", "the scorpion", "water", "Loves friend and enemy alike; gentle, generous and unthanked; touchy, cruel, lecherous, a liar and a schemer; prayers succeed; finishes what they begin; joy and grief, wealth and poverty take turns; suspicious and wary as a leopard. Takes a life with their own hand. Loses some of the children. A fall from horse, cliff or tree threatens. Grave illness threatens at 2, 35 and 40. Dies at 77, or with prayer at 85."],
  ["Qaws", "the archer", "fire", "Tells no one their joys or sorrows; devout, sincere, fond of solitude; boastful, full of faults and mistakes; slow to quarrel, but once roused defies even the Creator and never lets go. The partner dies or leaves. Falls from a dark beast and breaks bones. Lightning threatens, and calamity at 40. Dies at 88."],
  ["Jadi", "the kid", "earth", "Fearless, a raider, cruel and sulky; honours friends, loves play; quiet and solitary; straight, honest and impartial, a little stubborn; admired for handiwork; merciful and forgiving, yet very proud at heart. Lecherous and lustful until old age. Takes a life with their own hand over a woman. Meets exile. Fire touches them; flood and lightning threaten. Ill at 22; death threatens at 50. Dies at 70, or with prayer at 80."],
  ["Dalwi", "the water vessel", "wind", "Strong and forceful, fond of a fight, boastful; does not turn back; a hard worker; bleeds heavily from the nose; laughs much; walks with head bowed; angry over money; dislikes flattering. Lecherous, even with kin; swears falsely. Must take care at 15, 30 and 40; heart disease and cough threaten. Falls into poverty for a short time. Lives to 65, or with prayer to 75."],
  ["Hut", "the fish", "water", "Strict, quick-tempered and bold; generous, kind to the poor, devout, clever; malicious, jealous, scheming and envious, and hides it by flattery; nagging, lecherous beyond measure, even with kin, too proud, merciless, vengeful and cruel. Fever and dysentery threaten; does not die at home, but suddenly. Often robbed. Grave wounds threaten at 40. Dies at 88."],
];
// Awde Negest, the reckoning of the Moon for thirty nights: [the child born on it, the night itself]
const NIGHTS = [
  ["", "good for a journey, building a house or beginning a matter"],
  ["Clever, knowing and wise, an inquirer and a philosopher.", "one on which a dream comes true within seven days"],
  ["Prospers and brings praise.", "good for learning to paint and giving to the poor; what is lost is soon found"],
  ["", "bad, dangerous, a day of blood: be careful, stay awake and pray"],
  ["", "good for travel, trade, saving, founding a house, contracts and promises"],
  ["A destroyer of good name, a thief, a robber, a bandit and a plunderer.", "good for starting a child on letters; good conduct and prayer succeed"],
  ["", "good for trade and for making peace; the wrongdoer repents"],
  ["The one born on it dies; the life is short.", "good for sowing and planting"],
  ["A favourite of nobles and princes.", "one on which a creditor is patient"],
  ["Religious and of good conduct.", "a day of sorrow"],
  ["", "good for marrying off a child; servants betray their masters; what is lost is found"],
  ["The one born on it dies.", "one on which the sick and the newborn die, what is lost stays lost, whoever shaves their head meets trouble, and dreams are false"],
  ["", "one on which grain and water do not meet"],
  ["", "one of the unexpected; God hears the prayer of the simple; do not go out early, and take care on horse or wheels"],
  ["", "good for beginning something new, travel and laying foundations; prayer and alms succeed"],
  ["A witness to the faith, devout, a resolute apostle.", "one on which the sick die, whatever is planned is completed and the wronged are repaid"],
  ["Will be mute, or stammer.", "one on which buying and selling lose, and the runaway is caught"],
  ["", "good for sowing, planting, buying and selling; unexpected joy is found"],
  ["The one born on it dies.", "good for putting a child to school and teaching writing, bad for travel, which is dangerous"],
  ["Wise, a scholar and a philosopher.", "good for weddings, meeting people and contracts; the sick are healed"],
  ["Bold and firm-hearted, a strong and steady counsellor to palace and princes.", "good for religious work; the sick recover, and enemies are harmed"],
  ["Cruel, wicked, a plunderer, a schemer, a thief and a bandit, envious, a keeper of grudges.", "one of God’s kindness and mercy; buying, selling and receiving are blessed"],
  ["Bold, a hero, perceptive, of clean record; the life is short.", "one on which travel, buying, selling, giving and receiving are blessed"],
  ["", "good for travel, sowing and planting; trade and goods left in trust lose"],
  ["Tall and bulky, ugly, slow of tongue, in dirty trailing clothes; a fool outside, clever within; knowingly lets others win, and is a deceiver.", "bad for travel; good conduct, receiving guests, giving to the poor and making peace clear away sin"],
  ["", "one on which travel and whatever is begun or planned is completed"],
  ["", "one on which giving to the poor, visiting the sick and making peace count for more than sacrifice"],
  ["", "bad for going before a judge, who will wrong you; one who marries gains good property, and those who come to depend on them are blessed"],
  ["A counsellor and favourite of the king of kings.", "one on which buying, selling and building are completed"],
  ["", "one for care: do not travel; a dangerous day of tumult, terror and sudden accident; an unexpected person is raised to high rank"],
];
// night = day of the month + epact + the month’s correction, casting out thirties; the night belongs to the day that follows it
export const ethiopic = jdn => { const y = Math.floor((4 * (jdn - 1724221) + 1463) / 1461), n = jdn - (1724221 + 365 * (y - 1) + Math.floor(y / 4)); return { y, m: Math.floor(n / 30) + 1, d: n % 30 + 1 }; };
export const moonNight = ({ y, m, d }) => mod(d + mod(mod(y + 5499, 19) * 11, 30) + Math.min(6, Math.ceil(m / 2)) - 1, 30) + 1;

const ethiopian = {
  birth(m) {
    const c = ethiopic(m.jdn), n = moonNight(ethiopic(m.jdn + dusk(m))), [child, night] = NIGHTS[n - 1], k = c.m < 13 && KOKEB[mod(c.m - 7, 12)], out = [];
    if (k) out.push(['Star of the month', `${k[0]}, ${k[1]}, a star of ${k[2]}`, 'The star set over this month. A person’s own star is found from their name and their mother’s.'], [`People of ${k[0]}`, k[3]]);
    out.push(['Night of the Moon', `${ordinal(n)} of thirty`, `The night is ${night}.`]);
    if (child) out.push(['Child of that night', child]);
    return out;
  },
  between(natal, now) {
    const f = m => moonNight(ethiopic(m.jdn + dusk(m))), n = f(now);
    return [`By the reckoned Moon this is night ${n} of thirty${n === f(natal) ? ', the same as at birth' : ''}: ${NIGHTS[n - 1][1]}`];
  },
};

const safe = o => ({ birth: m => { try { return o.birth(m); } catch { return []; } }, between: (a, b) => { try { return o.between(a, b); } catch { return []; } } });
export const LORE = Object.fromEntries(Object.entries({ jyotish, burmese, thai, jewish, ethiopian }).map(([k, v]) => [k, safe(v)]));
