// What the traditions of the lodges, the nine stars, Tibet, the tree calendar and the Dreamspell say of a birth. Sources: see the quotes file kept with the research.
import { mod, toJdn, lunar } from '../core.js';
import { pillars, nineYear, sexagenary, tibetanYear } from '../traditions.js';

const inRange = m => m.greg.y >= 1900 && m.greg.y <= 2100, WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const guard = o => ({ birth: m => inRange(m) ? o.birth(m) : [], between: (a, b) => inRange(a) && inRange(b) ? o.between(a, b) : [] });

// Lodges: the Xiuyao jing of 764
const LO = '角亢氐房心尾箕斗女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫', START = '室奎胃畢參鬼張角氐心斗虛';
const lodge = m => { const c = lunar(m); return mod(LO.indexOf(START[c.month - 1]) + c.day - 1, 27); };
const LODGE = [
  "Good at business, with much livestock; most of what they do comes off, and the work of their skilful hands pleases people.",
  "A leader, eloquent and able in business, with ample property; clean in dress, fond of eating and spending; does works of merit, and is strong in mind.",
  "Good-looking; worships the buddhas and gods; understanding and good-natured; favoured by the ruler, wealthy and clever.",
  "Has dignity and authority, many who depend on them and plenty of money; lives happily, carries on the clan and brings honour to the family.",
  "Loved and respected in the clan; serves the ruler and is treated with courtesy; checks the bad and rewards the good.",
  "Has enough food and clothing and full storehouses; tight-fisted, contrary and quarrelsome; gains wealth from outside; loves flowers and herbs.",
  "Travels rivers and mountains on business; endures hardship; given to lust with women; often ill; fond of wine.",
  "Loves horses and roams hills and woods; fond of prayer and offerings; befriends good people; has many skills and enough money.",
  "Strong in mind and seldom ill; fond of giving; keeps the law, is diligent in the way, and honours the ancestors.",
  "Has grain and savings, long life and the ruler’s favour; fond of praying at shrines; happy all their life and not made for toil.",
  "Fond of drink and given to lust; bears hardship, and is bold; friendships do not last; able to manage affairs; understands medicines; often angry.",
  "Decisive and fierce; quick to anger and loves robbery; walks at night without fear; rash, venomous and without pity.",
  "Favoured by the ruler; careful, close and tight-fisted, yet makes offerings and likes to give; not much given to studying texts.",
  "Has inherited property and earned money, spends it all and then gets it again; matters lack beginning and end; likes giving, likes to roam, and admires good people.",
  "Has many skills, is seldom ill and understands medicine; likes harmony and giving; has fields and followers; serves the ruler, diligent in public duty and careful.",
  "Bold, hard and ill-natured; fond of wine and meat; drives others, robs and takes by force; rash; has many who depend on them, many enemies and many followers.",
  "Keeps good in mind; has many who depend on them; diligent in study, with fine deportment; tight-fisted; ready with words.",
  "Has much property and many who depend on them; clever and fond of giving; sparing of idle talk; the mind does not waver; walks like a bull-king, with dignity.",
  "Has a name and good conduct; handsome, careful and clean; likes taking medicines, and they work; close-mouthed and never rash in movement; likes rules and ceremony.",
  "Fierce, contrary and quick to anger; sharp-tongued and hard-hearted; does not flinch when a matter comes.",
  "Money comes and goes; cares for affection and reputation; if caught in official trouble, gets free of it; often ill; has many who depend on them; meets sudden danger; in conduct fairly plain and straight.",
  "Well-proportioned and upright, not crooked; strong in mind, widely learned and rich; able to look into things and settle them.",
  "Soft-eyed and sleepy; contrary, quick to anger, and will not be bullied; fond of giving; given to love affairs; finds confidants hard to get.",
  "Loves to dispute and cannot hold down anger; does not support their parents in life, but honours them with offerings after death; has bondservants, animals, property and a name; prays at shrines all their life.",
  "Has many who depend on them; speech pleases people, and they are much loved; little property or cunning, and few occupations; gets other people’s wealth.",
  "Loves riding and driving; gives, eats and spends, and wanders everywhere; steady in speech; loves music.",
  "Has treasures and property; travels through the provinces; jealous by nature, and seldom ill; able to do works of merit; loves carriages.",
];
const KIND = [
  ["Steady", "steady, dignified and upright, with much good fortune and a great name"],
  ["Kindly", "soft, gentle, mild and clever, and fond of the teachings"],
  ["Harsh", "venomous, hard, fierce and ill-natured"],
  ["Swift", "hard, forceful and quick, with strong sinews"],
  ["Fierce", "harmful, fierce and murderous; does well to leave home and become a monk"],
  ["Light and moving", "shallow, or if not that, plain, straight and steady"],
  ["Hard and soft", "gentle yet fierce, one of the noble sort"],
], KINDS = ['畢翼斗壁', '觜角房奎', '參柳心尾', '鬼軫胃婁', '星張箕室', '井亢女虛危', '昴氐'];
const LUM = [
  ["Sun", "wise, upright in bearing, handsome and tall; loves works of merit and honours father and mother; often ill and short-lived"],
  ["Moon", "full of wisdom and good-looking; delights in merit, likes giving, and is dutiful to parents"],
  ["Mars", "ugly and ill-natured, and brings harm to their family; good with horse and bow, able in speech, brave and decisive, hard to bring up"],
  ["Mercury", "often ill, undutiful, and a drain on property when young; has wealth enough once grown; wise and long-lived, well-spoken and ready in argument, and held in awe"],
  ["Jupiter", "long-lived, and best given to others to raise; grows up wise and good-hearted, is valued by great people, and gathers wealth"],
  ["Venus", "short-lived; loves what is good, is dutiful to parents, and is admired by everyone"],
  ["Saturn", "seldom ill; has a good name, delights in good and is dutiful, and keeps faith with friends"],
];
const PAL = [
  ["星張", "Lion", "full of spirit, rich, honoured and dutiful; fit for command"],
  ["軫", "Maiden", "finds confidants hard to get; has many who depend on them, money and a high post"],
  ["亢", "Scales", "straight in heart, fair and trusting, with much wealth; fit to keep a treasury"],
  ["房心", "Scorpion", "often ill, ill-favoured, evil at heart and jealous; fit to have charge of the sick"],
  ["尾箕", "Bow", "full of plans and designs; fit to be a general or minister"],
  ["女", "Sea-beast", "rough of heart, guilty of the five gravest sins, and does not respect wife and children; fit for the office of punishments and executions"],
  ["危", "Pitcher", "loves to act with loyalty and good faith; learned and well-off; fit to run an academy"],
  ["壁奎", "Fishes", "makes a minister without failing; learned, rich, honoured, loyal and straight"],
  ["婁胃", "Ram", "has much good fortune and long life, and can bear insults"],
  ["畢", "Bull", "has good fortune, many friends and kin and a long life, and is honoured and respected"],
  ["參", "Couple", "is loved and respected"],
  ["鬼柳", "Crab", "clever, but ill-natured, deceitful and short-lived; fit for lawsuits and prisons"],
]; // only lodges whose four quarters all lie in one palace
const WHEEL = [
  ["life", "a day on which nothing should be started"],
  ["flourishing", "a day to take office, meet great people, send petitions, trade, bathe and put on new clothes"],
  ["decline", "a day only for clearing away evils and treating illness"],
  ["peace", "a day to move house, set up rooms and arrange beds"],
  ["danger", "a day for friendships, betrothals and feasts, but travel, moving and trade bring misfortune"],
  ["success", "a day to study and practise the way"],
  ["ruin", "a day to hold down enemies and stop wicked schemes, and for nothing else"],
  ["friend", "a day for friendships, betrothals and feasts"],
  ["kin", "a day for friendships, betrothals and feasts"],
  ["deed", "a day when what is done, good or bad, does not come to completion, and things greatly decline"],
  ["womb", "a day on which nothing should be started"],
];
const SPECIAL = [
  ["軫畢尾柳鬼房星", "Weekday and lodge also make a sweet-dew day, greatly lucky."],
  ["尾心壁昴井張亢", "Weekday and lodge also make a diamond-peak day, for subduing evils."],
  ["胃鬼翼參氐奎柳", "Weekday and lodge also make a rakshasa day: undertake nothing, or calamity is certain."],
]; // lodge for each weekday from Sunday
const wheel = d => WHEEL[d === 9 ? 9 : d === 18 ? 10 : d % 9];

// Nine stars: a set of nine handbooks of 1909, one for each star
const TEMP = [
  "Mild outside but strong-willed, with great endurance. Notices the smallest things, bargains well, is set once decided, and keeps things to themselves. Thrifty, good at handicrafts, and always busy with other people’s affairs. Unless wilfulness and insincerity are mended, unexpected disaster is certain; middle age is the hardest, later years are easier. The dishonest among them love gambling, behave badly, care nothing for other people’s troubles, and end in ruin.",
  "Compliant inside and out, so the mind is slow to settle and weak in decision. Ready-witted and honest, but doubting and envious, and tells what is in the belly. Gentle conduct brings the support of superiors. Easily deceived; may run through the inherited estate by middle age. The crooked among them plot in secret, deceive people with a soft voice, and meet sudden disaster.",
  "Looks vigorous and is clean at heart. Once set on something goes at it like splitting bamboo; noisy, hasty, shouts over small things. Tries this and that and tires of it. Anger comes fast and melts fast; hates to lose. Those who rise suddenly in middle age fall very low later; otherwise fortune grows with age. Talks big but is base at heart; flatters those above, slights those below, envious and spiteful. The dishonest curse and quarrel.",
  "Mild to look at, inventive and handy, and very skilled in company. Quick to begin and as quick to tire. Seldom settled at home, wants to try everything, doubts much, and misses the moment by weighing it. Does well by following others. Trouble comes through love. Later years are not very fortunate, though never the worst poverty. Always strongly lustful. The dishonest know no shame and think only of their own gain; they are hated and meet disaster.",
  "Broad-minded, with strong luck and good helpers. Decides firmly but moves slowly, and is not ruffled by trifles. Stubborn at heart and unwilling to be under anyone. Handy, compassionate, and slow to ask for a loan back. Good luck first and bad after: many lose the inherited estate by middle age, or fall ill then. Blow upon blow brings real hardship. Often fails through love affairs.",
  "Plain and blunt, and seldom goes along with others. Active and cheerful outside, timid within. Honest but eccentric; hates being under others or losing; looks ahead and not behind. Always brooding on something. Unexpected disaster, illness or love trouble may come; many decline in old age. Swaggers, and is hated for it. Those who deceive and plot cannot hold a place in society and end in hardship.",
  "Mild, eloquent and lively, with a gift for pleasing people. Impatient, bold at first and then bored halfway. Reads faces and mediates well. Likes odd things and large scale, and is loose with accounts. Proud and doubting underneath. Straying in love brings sudden disaster; too much talk does them harm. Kind in word but cold at heart; flatters, hides a violent streak, and may lie. The dishonest live by their tongue, delude people with lies and bring others down.",
  "Mild to look at, plain, honest and full of pity, but very firm underneath and proud as a mountain. May change course midway. Money comes yet cash does not stay; it keeps better as house, land and goods. Patient, thrifty, builds large from small. May bring down the inherited estate, then restores it alone. Reaching too wide brings disaster that ruins house and person. The dishonest chase small gains, rush ahead and lose their home.",
  "Showy, and fond of splendour. Hasty, clever and quick-eyed, with some learning; moves from one liking to the next. Starts with great force and fades. So clear-sighted that people keep back; does best joined with good friends. Parted from parents, brothers, sisters or friends; staying in the family house brings illness or other disaster, so living apart is lucky. The dishonest put on a fine face and harm people, until society has no place for them.",
];
const YEARS = {
  1901: "Seldom settled, and slow to take other people’s advice; quick to flare up, and hated for it, so company is thin. Does well by avoiding quarrels and following others.",
  1902: "Brave, humane and wise; fears no one’s authority and naturally stands above others. Small greeds are the weakness, and fortune rises and falls: advance by degrees.",
  1903: "Neither too lively nor too slow; able, deep in planning and decisive, seldom fails, and can invent new things in the arts; but love brings grief and calamity.",
  1905: "Loves what is noble and thinks deeply, but can be idle and fixed on one thing. Rises through the help of others.",
  1906: "Sunny and ardent; knows how to go forward but not back. Loves show and scatters money, but bears no malice and cannot keep things in. The wife or husband is short-lived.",
  1908: "Good by nature but conceited, and inclined to look down on others; has chivalry, yet a light side. Skilled in many ways.",
  1909: "Lacks vigour; changes mind midway, so large undertakings are hard to finish.",
  1910: "Rough and hasty, but will wear themselves out for a duty and for other people’s affairs.",
  1911: "Intense, and pushes too far; blunt and high-handed, so company is thin and people hate them. Fixes on a thing, and may excel in an art.",
  1912: "Good-natured, with fortune of their own, but the full cup spills: keep it carefully and be active, or failure runs on into hardship without end.",
  1913: "Intense and self-willed; fails by going too far either way, or by measuring others by themselves. Grow a calm that is not moved.",
  1914: "Full of power to advance and grow, but overshoots: mind when to go forward and when to stop.",
  1915: "Ardent, and goes ahead without looking round; at other times extremely slow.",
  1916: "Lively, with an independent spirit.",
  1917: "Quiet and deep-thinking, with skill in the arts; nature is changeable, and steadying it would lead far.",
  1918: "Very fortunate if pride is restrained and money well kept.",
  1919: "Deep-thinking and able, but may act lightly; fails by over-planning for want of self-trust; takes trouble for others. Gains may be lost in a moment.",
  1920: "The mind does not stay fixed, and fortune moves with it: settle the mind and luck lasts.",
  1921: "Calm, wise and ingenious, with an art to master; plans too much, acts too little, and may drift into idleness.",
  1922: "Has a violent courage and is quick to anger; later falls into putting things off. Calm courage brings out the virtue in it.",
  1923: "Intense, and pushes too far; upright but unworldly, and inclined to be high-handed. Holds fast to a thing, so is sure to master one art.",
  1924: "What has been achieved may break again through neglect: guard against that fault.",
  1925: "Steady, honest, quiet and sparing of words; develops well. Do not show off your talent, or others will envy it.",
  1926: "Very strong power to push forward; rides its own momentum too far. Keep measure in going on and drawing back.",
  1927: "Pushes forward under constraint; going too far brings defeat, thinking deeply reaches the goal. Popularity once won may be lost, and fortune fails in later life, so work hard while young.",
  1928: "Independent and brave, but may break off midway; calm like an elder, yet loses the chance for want of decision, and suffers loss.",
  1930: "Unsettled and full of stray thoughts; dislikes close detail and acts lightly. Correct this and all goes well.",
  1931: "Thoughtful but easily moved; when feeling presses, shelters others without thinking and suffers for their affairs. Has an evil streak that must be driven out.",
  1935: "Loves honesty and hates crookedness; so spotless that affection runs thin. Quick to decide, but high-handed, and will not hear advice.",
  1936: "Sometimes blazes, sometimes sinks. Grudges small things and spends on large ones. Keep the mind calm when acting.",
  1938: "Brave and headlong, with a habit of crossing others; a calmer spirit widens company and wins affection.",
  1940: "Proud and rough; plans great things, but endless quarrels stop them. Train a steady courage.",
  1941: "Deep in thought and well-spoken, clever in company; carries large things through and has many arts. Avoid boasting of knowledge.",
  1942: "A mind made for knowledge, skilled in the arts by practice; doubts little and decides fast, but can be idle.",
  1943: "Has a little courage; not suited to great undertakings except by gradual steps. Restrain haste.",
  1944: "High-minded but restless and without firmness; shifts from one thing to the next; often slow of speech.",
  1945: "Bent and not stretched, so late in everything; plans deeply, but idleness breeds doubt. Drive the idleness out.",
  1946: "Honest and steadfast; rises by others’ support. Little small talk, and jealousy that makes people hate them. Independent, and good in the arts; seldom fails, though love may bring calamity.",
  1947: "The mind does not stay fixed, yet there is both courage and calm in it. Beware of pushing too far.",
  1949: "Upbringing decides: raised meanly becomes mean, raised nobly becomes noble and firm. Has the manner of an elder.",
  1950: "Things do not go as wished; too much daring fails, and the mind stirs yet slackens. Able to rise if this is corrected.",
  1953: "Good memory and little jealousy, but gloomy and seldom cheerful; may be stirred up by others and fail for it.",
  1954: "Bold, yet short-tempered enough to spoil things. High-minded. Must watch money to keep good fortune.",
  1955: "Modest in everything and not lively; at a loss when things happen; a little idle. Show some courage.",
  1956: "Restless in heart, gloomy and irritable; hasty in many things, so must take care.",
  1957: "Deep in wicked cunning and full of doubt; loves what is noble; fails by over-planning. Honest dealing puts it right.",
  1958: "Proud, with anger held in, and uneven in word and deed. Works well with others’ help, and has an elder’s capacity for work.",
  1960: "Always full of some great project, and changes suddenly; can also do very close, fine work. Mend the one fault and luck follows.",
  1961: "Without the courage to restrain their nature, money is lost, and in the end comes the great calamity of ruin: take good care to correct it.",
  1962: "Greatly brave, humane and wise; does not fear power or bend to strength. Loves the many and tends to stand above them. A slight evil streak makes fortune rise and fall.",
  1963: "Lively without haste, deeply wise, able to invent; strong in decision, so fortune holds. Reckless schemes turn it to calamity.",
  1964: "Proud, but with an elder’s manner and courage, so seldom fails; quick to anger and to look down on others. Cultivate fairness.",
  1965: "High-minded, loves what is noble; deep-thinking and fixed on things, so not quick. Helped up by those above.",
  1966: "Fine outside and fond of show; goes forward and never back. No malice at all, but dislikes saving: build small into large.",
  1967: "Calm, deep in human feeling and thoughtful; independent in spirit, and holds fast to things.",
  1968: "Good by nature, but idle and apt to look down on others; chivalrous, with a light side.",
  1969: "Able; what they plan they carry through. Deep in feeling and easily moved, so upbringing shapes them for good or ill.",
  1970: "Great ambitions, rough and hasty deeds; loves honour and will take any trouble for others. Curb acting on your own authority.",
  1971: "Full of talent and gifted in the arts; brave and decisive, but fails by over-planning and may be high-handed.",
  1972: "Has natural good fortune, but full things spill over: those who understand money do well; begun rashly, failure runs on into total defeat.",
  1973: "Strongly self-willed, missing the mean in going on and drawing back; mend this and gain follows.",
  1974: "Works well, but looks asleep and lacks force; high in spirit, with an ill-natured streak to correct.",
  1975: "Ardent, and holds gains, but goes on without looking round and misses the moment. Balance fast and slow.",
  1976: "Lively, strong in honour and self-will; decides bravely and acts cleanly, but too much zeal makes enemies.",
  1977: "Deep-thinking, grave and good at everything; but the heart shifts, and a little recklessness brings failure.",
  1978: "Bold to face, but empty within if no money is kept: restrain self-will and guard your means.",
  1980: "Now shade, now light, never fixed, so fortune changes much; effort can carry them as far as anyone.",
  1981: "Calm and deeply wise, but works weakly; schemes too much, and is sometimes idle. Wise or foolish by their own choice.",
  1982: "Reckless when angry, and regrets it afterwards; if the better side is trained, grows steady and mature with age.",
  1983: "Intense, and goes too far; unworldly, with little company and a high hand. Cultivate the spirit.",
  1984: "Thinks most deeply; careful in going on and drawing back; courtesy and study bring a great name.",
  1985: "Hesitant and not yet unfolded, so made good or bad by upbringing. Quiet and honest; many reach mastery in an art.",
  1986: "Very strong and quick to develop, but nothing is kept in hand; rides momentum too far.",
  1987: "Pushes forward, weak at holding back, so may fail by haste; what they think out deeply they always achieve.",
  1988: "Full of the wish to be independent; may have an elder’s calm, or be slack when action is needed.",
  1990: "Unsettled and full of doubts, dislikes fine detail, and scatters money. Bears hardship and works honestly to succeed.",
  1991: "Deep in thought and feeling; when sympathy presses, forgets the end of the matter and toils for others. Good in the arts. Others strip away their gains, but they never sink into ruin.",
  1994: "Seems brave but avoids danger; restless at heart. Soft in speech but hides malice; seems to keep faith, and does not. Frivolity brings calamity and thin company, unless corrected.",
  1995: "Honest, without a bend in them, clean and firm; brave in decision, but high-handed, which costs popularity.",
  1996: "Gains may be thin, but the spirit repays being nourished every day.",
  1997: "Honest and holds firm, so is helped up by others. Clumsy in company and slow of speech; independent, skilled in arts, seldom fails.",
  1998: "Very brave and unable to hold back; crosses other people. Correct it yourself, or great regret follows.",
  1999: "Always anxious as if things were at risk, though little is lost. Suited to public office. Often ill, so gains are hard to keep. An elder’s manner, and deeper feeling than most.",
  2000: "Always planning something great, but rough and changeable, and proud; begun things come to nothing unless this is mended.",
  2002: "Unfixed in word and deed, full of stray thoughts, saves small and scatters large; yet deep-thinking and able.",
  2003: "Modest and thoughtful, but fears risk and lacks push. Succeeds step by step rather than by great schemes.",
  2004: "High-minded, but restless, unguarded and shifting. Act calmly.",
  2005: "Deep in planning and able, but lets idleness slip in, misses the time, and is late in things.",
  2006: "Lively, seldom fails; strong in honour and chivalry, and will ruin themselves for others.",
  2007: "Goes ahead with what they think and would rather die than retreat; fixes on things. Temper the rush and be sincere.",
  2008: "Fortune is low: often meets calamity, with danger from blades, so take care every day. The heart is very base, and people hate them; put base feelings away and meet people with affection.",
  2009: "Firm, and keeps to things, so seldom fails; an elder’s manner, talkative, very stubborn and independent.",
  2010: "Things do not go as wished; low in spirits, with a mind that moves easily; a little idle, but skilled in the arts.",
  2012: "Seldom settled, slow to accept advice, and reckless in anger; this needs correcting.",
  2013: "Perceptive and able; often low in spirits, for the heart loves quiet. Once roused, shows great courage.",
  2014: "Blazing force, but short-tempered; seems brave, though the nerve is thin. Guards money well or loses it; careless, meets calamity from an unexpected side.",
  2015: "Withdrawn and not lively; quick in feeling and full of cares. Carefulness is luck; encourage yourself to go forward.",
  2016: "Low in spirits, restless and irritable; cannot keep things in, and is hasty. Correct this and all goes well.",
  2017: "Suspicious and deep; thinks so much ahead that things break. Spiteful, and hated for it. Upright conduct turns this to great good.",
  2018: "Full of independence, but the heart is not fixed: now proud and angry, now steady and mature. Listen to good advice.",
  2019: "Rushes on without looking round; has many doubts, and is seldom at ease. Dispel the gloom.",
  2020: "Changes heart quickly, and wishes to begin great things at once; only steady this and there is much luck.",
  2021: "Suspicious and sparing of words, but thoughtful; stubborn at heart and wishes to be independent. Always masters one art.",
  2022: "Very brave, humane and wise; fears no one’s authority and naturally stands above others. Ardour makes fortune rise and fall, and love may bring calamity.",
  2023: "Lively without haste, able and deep in planning, decisive to the right degree; seldom fails, and is ingenious at inventing; but love may ruin them.",
  2024: "Proud and strong, with an elder’s manner; hesitant in things, and seldom fails, but a failure brings great loss.",
  2025: "Loves what is noble, thinks deeply and holds to things, but is slow; helped up by those above.",
};
const ILL = {
  1901: "Piles and rheumatism",
  1902: "Stomach trouble and rheumatism",
  1905: "Stomach trouble, beriberi and heart trouble",
  1906: "Throat trouble and ringing ears",
  1908: "Eye trouble and piles",
  1909: "Stomach trouble and rheumatism",
  1910: "Pain in the bones",
  1911: "Stomach trouble",
  1913: "Stomach trouble and rheumatism",
  1914: "Stomach trouble and rheumatism",
  1916: "Rheumatism",
  1919: "Consumption of the lungs",
  1924: "Eye and brain trouble",
  1925: "Rheumatism",
  1934: "Eye trouble and pains in the body",
  1938: "Lung trouble",
  1942: "Beriberi",
  1945: "Stomach trouble and beriberi",
  1949: "Piles",
  1951: "Stomach trouble",
  1952: "Rheumatism",
  1953: "Heart trouble",
  1956: "Eye and stomach trouble",
  1961: "Stomach trouble and piles",
  1965: "Beriberi",
  1966: "Ringing ears",
  1968: "Piles",
  1972: "Palsy",
  1974: "Rheumatism",
  1975: "Beriberi and stomach trouble",
  1977: "Stomach, heart and brain trouble",
  1985: "Rheumatism",
  1990: "Beriberi",
  1991: "Pleurisy",
  1994: "Pains in the body and a weak stomach",
  1997: "Beriberi",
  1998: "Heart trouble",
  2002: "Beriberi",
  2006: "Eye trouble and gout",
  2007: "Brain, stomach and heart trouble",
  2008: "Dropsy",
  2015: "Consumption of the lungs",
  2020: "Little illness",
  2022: "Nose and stomach trouble",
  2025: "Heart trouble and beriberi",
}; // illnesses the same readings name
const YL = ["owwww-r-w", "w--wwrwwr", "-worwwwww", "r--owwwwr", "w---orwwr", "-rwwrow-w", "wrwwrworw", "wwwwwr-or", "wwrrw-wwo"], LUCK = {"r": "a rising year: good for starting a business, building and marrying.", "w": "a waning year: much will not go as wished, so hold back and keep steadily to your work. Illness, theft, fraud and lawsuits may come.", "o": "their own star’s year, called “blocked on eight sides”, when rise and decline part: work steadily and rush nothing. Illness, theft, fraud and disputes may come."}; // birth star, then centre star of the year; a dash where the scan could not be read

// Tibet: natal elements, weekdays, animal and mewa
const EL = ['Wood', 'Fire', 'Earth', 'Iron', 'Water'], LIFE = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4], KEY = [0, 4, 3, 0, 4, 3], BODY = [3, 4, 1, 2, 0]; // body, by steps from key element to year element
const SCORE = ['the same as', 'the child of', 'the friend of', 'the enemy of', 'the mother of'];
const ANI = [
  "Gathers wealth and enjoys success; adaptable, charismatic and sociable. Generous, but can cling to luxury and turn selfish. Betrayed, may turn to aggression and revenge.",
  "",
  "Courageous, independent, artistic and passionate; makes their own path. A determined leader, quick-tempered, who will not be told what to do.",
  "Kind and polite; loves elegance and comfort and avoids conflict, so may seem aloof. Shows anger by subtlety and cleverness.",
  "Flamboyant and impulsive, with endless drive; always wants more, and is convinced of its own superiority. Charismatic and witty, but wounds others deeply in anger. Forgives easily and cannot hide a feeling.",
  "Sees into the depth of things and into other people’s motives. Charming and graceful, fond of luxury, impatient of hardship, and vengeful when angered.",
  "Energetic, charming and always on the move; may not stay to finish. Likes to talk and finds secrets hard to keep. Leans on the approval of friends and family.",
  "Friendly, gentle and fair-minded, and quick to forgive; ferocious when protecting. Thinks independently but works best in a team. Creative, to practical ends.",
  "Friendly, playful and inventive; hates to be trapped and usually lands on their feet. May raise themselves by lowering others. Bored once a thing is mastered.",
  "Has a zest for life and little patience with convention. A perfectionist and master organiser, ambitious and freely generous; confidence may turn to conceit and self-centredness.",
  "Loyal, straightforward and honest; careful, methodical and responsible. Dislikes being rushed, and may analyse until it turns to gloom.",
  "Honest and uncomplicated, generous and jovial, with many friends. Finds it hard to say no, can be naive, and enjoys comfort and leisure.",
];
const DAYS = [[3, 2, 6, "north"], [6, -1, 4, ""], [4, 6, 5, "east"], [4, 6, 5, "east"], [0, 3, 4, "southeast"], [2, 5, 3, "south"], [2, 5, 3, "south"], [5, 1, 4, "southwest"], [5, 4, 2, "west"], [5, 4, 2, "west"], [1, 3, 4, "northwest"], [3, 2, 6, "north"]];
const MEWA = [
  "Said to have been a king and then born in heaven. Likes to travel; nervous and short-tempered but good of heart; fond of milk foods. May be orphaned, or lose parents on a journey; eyes, ears or nose may fail. Those they raise come mostly from outside the house. An unsettled early life, a happy later one. Lifespan 71, with four obstacles.",
  "Said to have come from hell, then a demon’s child, then a cannibal. Nervous and aggressive by nature; likely to perjure themselves to father and uncle. Gentle in speech but strong within; says little, and to the point. Careful with work in the morning and careless by evening. Kindness is poorly repaid. Parted early from parents and later from a partner, or finds it hard to raise those who depend on them. Seldom ill, but illness can endanger life.",
  "Said to have been a cannibal, then an elephant. Greedy and tricky. Loves sleep; has a big, brave heart. Changes their mind, does as they want, is hard to influence yet easy to deceive. Self-made; wealth fades like vapour. Good health, but death comes by long illness or accident: a fall from a mountain, a sword or suffocation. Lifespan about 50, with three obstacles.",
  "Said to have been a water spirit and then a white deer. Loves travel, mental work and cleanliness; speaks clearly, easily made nervous. Does good work that others claim. A spirit of the land sends gout, rheumatism, skin disease or depression. Lifespan about 65, with four obstacles.",
  "Said to have been a monk, then a prince. A fast, sharp mind, or one that wanders; ambitious and hard to satisfy. Helps orphans, and puts off duties. Those they helped may turn enemy. Danger from knives, robbery and contagious fever. Lifespan about 50, with two obstacles; longer with much religious practice.",
  "Said to have been a god, a deer and a cuckoo. Clever, with an unsettled mind; loves travel and sleep. Speech and face are not beautiful, but the mind is; undoes good by the mouth. Warned against sexual misconduct. Friendships pass like apricot flower; single in the end. The house may be taken from them. Seldom ill, but illness endangers life. Lifespan 70, with five obstacles.",
  "Said to have been a mountain spirit, a wrathful butcher holding a sword. Does not avoid sinful deeds; aggressive. Strong ego, brave heart, skilful and forgetful; slips away from work but is there where there is food. Undoes quickly what was slowly built. In danger from knives; blood or stomach disorders and lasting wounds; many descendants die by metal or while travelling. Lifespan 80, with four obstacles.",
  "Said to have come from heaven. Slow, deep and quiet, strict inside; sharp-minded, good at handicrafts, respected, but easily perjures themselves. Wealthier later in life, and easily cured when ill. Blessed in those they raise. Warned above all never to bear a grudge, which can destroy them. Lifespan 50, with three obstacles.",
  "Said to be the child of the gods’ physician. Open-minded but jealous, with a strong wish for property; emotional, and spends much. Enemies arise where never expected, and relatives may become enemies. The first part of life is hard, the latter happy. Lifespan 70, with five obstacles.",
];
const tib = m => { const y = tibetanYear(m).y, s = sexagenary(y - 4), p = Math.floor(s.stem / 2), k = KEY[Math.floor(s.branch / 2)]; return { y, b: s.branch, life: LIFE[s.branch], body: BODY[mod(p - k, 5)], power: p }; };

// Trees: modern characters, Graves's months, and the medieval letter lists
const TREE = [
  ["Birch", "Driven, and able to inspire and lift others; calm and tolerant; takes the lead when something must be begun; eager to learn; adapts to any challenge.", "Vine and Willow", "faded trunk and fair hair", "white", "inception", "I am a stag of seven times"],
  ["Rowan", "A clear-sighted thinker with high standards; composed outside, strongly driven inside. Original enough to unsettle some; patient and kind to those who know them.", "Ivy and Hawthorn", "delight of eye", "grey", "quickening", "I am a wide flood on a plain"],
  ["Ash", "Appealing but reserved, and comfortable alone; draws on nature and imagination; always renewing themselves; rarely swayed by other people’s opinions.", "Willow and Reed", "checking of peace", "clear", "urging", "I am a wind on the deep waters"],
  ["Alder", "A born leader, outgoing and self-assured, at ease with all kinds of people; always on the move; values their time and dislikes the shallow.", "Oak and Birch", "shield of warrior-bands", "red", "resurrection", "I am a shining tear of the sun"],
  ["Willow", "Honest, generous and peaceable; realistic, with sharp insight into people; courteous and careful not to offend, with a mischievous wit.", "Birch and Ivy", "hue of the lifeless", "fine-coloured", "enchantment", "I am a hawk on a cliff"],
  ["Hawthorn", "Conventional outside, passionate and creative within; mature and adaptable; a good listener whom people confide in; sees the irony of things.", "Ash and Rowan", "pack of wolves", "terrible", "purification", "I am fair among flowers"],
  ["Oak", "Champions the underdog; quietly confident, generous and helpful; respects history and likes to teach; thrives in large gatherings of family and friends.", "Ash and Reed", "highest of bushes", "black", "endurance, triumph and royalty", "I am a God who sets the head afire with smoke"],
  ["Holly", "Noble in bearing and confident; steps easily into leadership; setbacks only renew the effort; generous and warm once known.", "Ash and Elder", "", "dark grey", "increase", "I am a battle-waging spear"],
  ["Hazel", "Reserved and well-informed, clever without arrogance; generous and fiercely loyal to friends; likes to stay active and to improve.", "Hawthorn and Rowan", "fairest of trees", "brown", "concentrated wisdom", "I am a salmon in the pool"],
  ["Vine", "Seeks beauty inside and out; loves fine things and works hard for them; sees every side, so may seem undecided; avoids conflict; slow to heal when hurt.", "Willow and Hazel", "strongest of effort", "variegated", "joy and exhilaration", "I am a hill of poetry"],
  ["Ivy", "Witty and imaginative, more dreamer than realist; always ready to help; soft-spoken; endures hard times with quiet strength and faith.", "Oak and Ash", "sweeter than grasses", "blue", "wildness and ecstasy", "I am a ruthless boar"],
  ["Reed", "Digs for hidden truth; honourable, so people trust them with secrets, yet drawn to stories, gossip and scandal; compassionate and loyal.", "Oak and Ash", "a physician’s strength", "green", "established power", "I am a threatening reed noise of the sea"],
  ["Elder", "Loves freedom, movement and new experience; lively enough to be thought shallow, but thoughtful and questioning underneath; ready to lend a hand.", "Alder and Holly", "intensest of blushes", "red", "death", "I am a wave of the sea"],
];
const tree = m => { const g = m.greg, late = g.m === 12 && g.d >= 24, n = m.jdn - toJdn(late ? g.y : g.y - 1, 12, 24), leap = toJdn(g.y, 3, 1) - toJdn(g.y, 2, 28) === 2 && g.m > 2 && !late ? 1 : 0; return TREE[Math.floor((n - leap) / 28)]; };

// Dreamspell
const SEAL = [
  ["Red Dragon", "Nurturer", "Supportive, and embraces new beginnings", "takes care of others but not of itself"],
  ["White Wind", "Communicator", "Honest, and speaks as itself", "finds it hard to speak its truth"],
  ["Blue Night", "Dreamer", "Brings things about by intuition and imagination", "finds it hard to draw an abundant life"],
  ["Yellow Seed", "Gardener", "Grows to its greatest potential with intention", "feels vulnerable, without patience or trust"],
  ["Red Serpent", "Instinctive", "Sheds the old to live with passion and vitality", "gets analytical and over-energetic"],
  ["White World Bridger", "Bridge", "Joins worlds by surrendering to its true path", "finds it hard to let go, forgive and close cycles"],
  ["Blue Hand", "Healer", "Takes a whole view of health and wellbeing", "feels off balance and cannot get things done"],
  ["Yellow Star", "Artist", "Uses creativity to share beauty and guide others", "idealistic and perfectionist"],
  ["Red Moon", "Sensitive", "Seeks wellbeing and lets itself simply be", "becomes moody and numbs its feelings"],
  ["White Dog", "Loving", "Lives from the heart, with compassion", "lacks self-love and healthy relationships"],
  ["Blue Monkey", "Playful", "Loves fun and is easy-going", "worries often and takes things too seriously"],
  ["Yellow Human", "Architect", "Uses free will to make wise, conscious choices", "feels a victim, or forgets to consider others"],
  ["Red Skywalker", "Adventurer", "Explores new places and enjoys adventure", "cannot explore within, and carries a heavy pack"],
  ["White Wizard", "Magician", "Confident that it can create anything it wants", "insecure, with low self-esteem"],
  ["Blue Eagle", "Visionary", "Widens its vision and sees the big picture", "gets overwhelmed and caught in details"],
  ["Yellow Warrior", "Planner", "Sets clear goals and pursues them without fear", "trapped in self-doubt, and inflexible"],
  ["Red Earth", "Grounded", "Feels one with nature and has strong roots", "finds it hard to be present and connected"],
  ["White Mirror", "Reflector", "Uses discernment to keep what it wants", "lives in denial, with a distorted view"],
  ["Blue Storm", "Transformer", "Sees transitions as chances to grow", "fears change and blocks it"],
  ["Yellow Sun", "Enlightened", "Clear about its path, and shines brightly", "gives its power away and feels disempowered"],
];
const TONE = [
  ["Attracts and unifies; sets the purpose.", "sets the purpose"],
  ["Sees the two poles and steadies them; presents the challenge.", "presents the challenge"],
  ["Sets things in motion; bonds, and serves.", "bonds and activates service"],
  ["Outlines and defines; gives form and structure.", "gives form and structure"],
  ["Gathers power and radiates it.", "gathers resources"],
  ["Keeps balance and puts things in order.", "restores balance and organises"],
  ["Answers to the inner voice, and inspires.", "inspires and creates resonance"],
  ["Becomes a model and shows harmony.", "helps things integrate"],
  ["Carries intention through to achievement.", "helps things move forward"],
  ["Completes, and brings into form.", "makes things manifest"],
  ["Dissolves and releases.", "releases blockages"],
  ["Shares, and creates with others.", "shares with and learns from others"],
  ["Endures and transcends.", "transcends and closes the wavespell"],
], TONES = ['Magnetic', 'Lunar', 'Electric', 'Self-Existing', 'Overtone', 'Rhythmic', 'Resonant', 'Galactic', 'Solar', 'Planetary', 'Spectral', 'Crystal', 'Cosmic'];
const CASTLE = [["Red", "initiation"], ["White", "organisation"], ["Blue", "transformation"], ["Yellow", "giving"], ["Green", "transcending"]], REL = [["guide", "the one that shows your way"], ["analog", "the ally that supports you"], ["antipode", "the challenger that tempers you"], ["occult", "the one that holds hidden power"]];
const kin = m => { const g = m.greg, leaps = y => Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400); if (g.m === 2 && g.d === 29) return 0; const f = (y, a, jdn) => jdn - leaps(a > 2 ? y : y - 1); return mod(f(g.y, g.m, m.jdn) - f(1987, 7, toJdn(1987, 7, 26)) + 33, 260) + 1; };
const oracle = k => { const s = (k - 1) % 20, t = (k - 1) % 13, at = x => { for (let i = t; ; i += 13) if (i % 20 === x) return i + 1; }; return [at((s + [0, 12, 4, 16, 8][t % 5]) % 20), at(mod(17 - s, 20)), at((s + 10) % 20), 261 - k]; };
const seal = k => SEAL[(k - 1) % 20], cap = s => s[0].toUpperCase() + s.slice(1);

export const LORE = {
  sukuyo: guard({
    birth(m) {
      const i = lodge(m), c = LO[i], k = KIND[KINDS.findIndex(x => x.includes(c))], p = PAL.find(x => x[0].includes(c)), l = LUM[m.dow];
      return [['Born under this lodge', LODGE[i]], ['Class of lodge', `${k[0]}: ${k[1]}.`], [`Born on the day of ${/Sun|Moon/.test(l[0]) ? 'the ' : ''}${l[0]}`, `${cap(l[1])}.`], ...p ? [['Palace', `The ${p[1]}: ${p[2]}.`]] : []];
    },
    between(a, b) {
      const t = lodge(b), w = wheel(mod(t - lodge(a), 27)), s = SPECIAL.find(x => x[0][b.dow] === LO[t]);
      return [`Counted from the birth lodge, today’s lodge ${LO[t]} holds the place of ${w[0]}: ${w[1]}.`, ...s ? [s[1]] : []];
    } }),
  ninestar: guard({
    birth(m) { const y = pillars(m).solarYear; return [['Temperament of the year star', TEMP[nineYear(y) - 1]], ...YEARS[y] ? [['Those born in this very year', YEARS[y]]] : [], ...ILL[y] ? [['Illness named for that year', `${ILL[y]}.`]] : []]; },
    between(a, b) { const s = nineYear(pillars(a).solarYear), c = nineYear(pillars(b).solarYear), l = LUCK[YL[s - 1][c - 1]]; return l ? [`For those born under star ${s}, a year with star ${c} at the centre is ${l}`] : []; } }),
  tibetan: guard({
    birth(m) {
      const t = tib(m), [s, l, o, d] = DAYS[t.b];
      return [...ANI[t.b] ? [['Character of the year animal', ANI[t.b]]] : [], ['Mewa character', MEWA[nineYear(t.y) - 1]], ['Natal elements', `Life ${EL[t.life]}, body ${EL[t.body]}, power ${EL[t.power]}`],
        ['Weekdays', `${l < 0 ? `${WEEK[s]} is favourable` : `Soul day ${WEEK[s]}, life-force day ${WEEK[l]}`}; ${l < 0 ? `${WEEK[o]} is not` : `obstacle day ${WEEK[o]}`}.${d ? ` The good direction is ${d}.` : ''}`]];
    },
    between(a, b) {
      const t = tib(a), n = tib(b), k = mod(n.power - t.power, 5), [s, l, o] = DAYS[t.b];
      const v = k === 4 ? 'the best degree' : k === 2 ? 'a good degree' : k === 3 ? 'a bad degree' : k === 1 ? 'a neutral degree' : t.power === 2 || t.power === 4 ? 'a harmless degree' : 'a poor degree';
      const bad = [['life', 'tells of possible danger to life'], ['body', 'tells of illness and physical harm']].filter(([x]) => mod(n[x] - t[x], 5) === 3), own = t.b === n.b && t.y !== n.y;
      return [...own ? ['A year of their own animal: great risk of obstacles, illness, money trouble, accidents or scandal.'] : [],
        ...bad.length ? [`The year’s ${bad.map(x => x[0]).join(' and ')} element${bad[1] ? 's are enemies' : ' is the enemy'} of the natal, which ${bad.length > 1 ? 'tells of danger to life, illness and harm' : bad[0][1]}.`] : [],
        ...own && bad.length ? [] : [`${bad.length ? 'Its' : 'This year’s'} power element, ${EL[n.power]}, is ${SCORE[k]} the natal ${EL[t.power]}: ${v} for success, as in business.`],
        ...b.dow === s || b.dow === l ? [`Today is their ${b.dow === s ? l < 0 ? 'favourable day' : 'soul day' : 'life-force day'}, good for beginning things meant to grow.`] : b.dow === o ? [l < 0 ? 'Today is their unfavourable day, not one for beginning anything important.' : 'Today is their obstacle day, for cleansing and letting go, not beginning.'] : []];
    } }),
  celtic: guard({
    birth(m) {
      const t = tree(m); if (!t) return [];
      return [['Character, by modern tree astrology', t[1]], ['Goes well with', t[2]], ['Graves’s tree month', `${t[5] ? `${cap(t[5])}. ` : ''}Its line of verse: “${t[6]}.”`],
        ['The tree’s letter in medieval ogham', `${t[3] ? `Called “${t[3]}”. ` : ''}Its colour is ${t[4]}.`, 'From the Book of Ballymote. These lists describe letters, not people.']];
    },
    between(a, b) {
      const t = tree(a), n = tree(b); if (!t || !n) return [];
      return [t === n ? `Today falls in their own tree month, ${n[0]}.` : t[2].includes(n[0]) ? `Today falls in the month of ${n[0]}, a tree that goes well with ${t[0]}.` : `Today falls in the month of ${n[0]}${n[5] ? `, which stands for ${n[5]}` : ''}.`];
    } }),
  dreamspell: guard({
    birth(m) {
      const k = kin(m); if (!k) return [];
      const s = seal(k), o = oracle(k), w = k - (k - 1) % 13, c = CASTLE[Math.floor((k - 1) / 52)];
      return [['Seal', `The ${s[1]}. ${s[2]}. In shadow, ${s[3]}.`], [`Tone ${(k - 1) % 13 + 1}, ${TONES[(k - 1) % 13]}`, TONE[(k - 1) % 13][0]],
        ...REL.map(([r, x], i) => [cap(r), `${seal(o[i])[0]}, kin ${o[i]}`, o[i] === k ? 'This kin is its own guide.' : `${cap(x)}. ${seal(o[i])[2]}.`]),
        ['Wavespell', `${seal(w)[0]}, day ${k - w + 1} of 13`, `In the ${c[0]} castle, of ${c[1]}.`]];
    },
    between(a, b) {
      const k = kin(a), n = kin(b); if (!n) return ['29 February has no kin in this count.']; if (!k) return [];
      const i = oracle(k).findIndex(x => (x - 1) % 20 === (n - 1) % 20), t = (n - 1) % 13;
      return [`Today is kin ${n}, ${seal(n)[0]}, on a tone that ${TONE[t][1]}.`, ...n === k ? ['It is their own birth kin come round again.'] : (n - 1) % 20 === (k - 1) % 20 ? ['It carries their own seal.'] : i >= 0 ? [`Its seal is their ${REL[i][0]}, ${REL[i][1]}.`] : []];
    } }),
};
