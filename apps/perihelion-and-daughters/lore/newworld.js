// Maya, Aztec, modern Western, Hamburg, locational and Human Design lore. Texts condensed from the sources listed in each section.
import { Moment, mod, wrap, lon, equatorial, gmst, toJdn, SIGNS } from '../core.js';
import { CHANNELS, gate, humanDesign, maya, aspects } from '../traditions.js';
import { lineOffsets } from '../moments.js';

const signOf = l => Math.floor(mod(l, 360) / 30), cap = s => s[0].toUpperCase() + s.slice(1);
const lines = s => s.filter(Boolean), fit = (rows, max) => { let n = 0; return rows.filter(r => { const k = r.join('').length; return n + k <= max && (n += k); }); };
const surely = (m, f) => { if (m.timeKnown) return f(m); const [a, b] = [-.5, .5].map(h => f(new Moment(m.ut + h, m.place, true))), has = new Set(b.map(r => r.join('|'))); return a.filter(r => has.has(r.join('|'))); }; // hour unknown: only what holds all day
const safe = f => (...a) => { try { return f(...a) ?? []; } catch { return []; } };

// ---------- modern: Alan Leo (Sun with Moon), Llewellyn George (planets in signs, aspects, the Moon's monthly transits), Heindel (triplicities) ----------
const LEO = `Very active in thought, easily excited, too independent and rash; an intense desire to be at the head of all things. Overwork, worry and excitement bring diseases of the brain.
A very determined, strong character, blending the ideal and the practical; sensitive, but self-willed and dogmatic.
Mentally busy, clever with the hands and fond of variety; restless, changeable and not very reliable, saying more than is done. Over-activity brings nervous troubles.
Exceedingly sensitive and often anxious; ambitious and fond of fame, with a strong imagination and good memory. Health is often marred by worry.
Warm-hearted, affectionate and remarkably intuitive; the feelings feed the mind. Disappointment in love seriously impairs the health.
Practical, critical and exacting; logical, accurate in judgment and able in literary work.
Keenly sensitive and receptive; weighs by comparison and holds reflection and perception in balance.
Hard, dogmatic and jealous; easily excited, irritable, angry and revengeful, with revolutionary leanings. Not a good position for the health.
Quick, sympathetic and sincere; hasty in speech, restless, given to exaggeration and excess.
An intense love of fame; exacting, moody and inquisitive; can win popularity, but is apt to rule or domineer over others.
A student of human nature; original, at times eccentric, artistic and enterprising, with a clear, expressive mind.
Discontented, restless and often worried, yet generous, with a love of the hidden and profound. Much sorrow comes into the life.
A very strong personality: impulsive, headstrong, dogmatic and stubborn, persistent, and expecting a great deal from others.
Determined, self-controlled, fearless and affectionate; too reserved, often secretive, apt to be obstinate and self-centred.
Gemini’s restlessness steadied by Taurus: more initiative, but assertive, somewhat selfish and inclined to despondency. Liable to nervous disorders.
Sensitive, reserved and easily moved over home; thrifty, anxious about the future, and apt to go to extremes.
Emotional and given to exaggeration, extremes and over-indulgence; keen likes and dislikes, and easily tempted by speculation.
One of the best business types: persistent, precise and pronounced in judgment.
Biased, one-sided and stubborn, led by feeling to faulty decisions; jealous and vindictive, though affable in manner.
Intense, reserved and often secretive; vain, proud and jealous, which may cause a downfall; easily shaped by surroundings.
Goes to extremes; impulsive and hasty in speech, and unkind and argumentative when put out.
Cautious and very practical, with careful, well-laid plans; independent, determined and conventional.
Thorough, prudent and reserved; honest, sincere and industrious, but inclined to be eccentric and very self-centred.
Hospitable, kind, pliable and very receptive to the wants of others; easily affected, yet somewhat combative.
Intellectual, studious and ambitious; self-willed, changeable, too independent and somewhat lacking in sympathy. Danger of brain troubles.
Sensitive but firm; strong feelings and ambitions, with energy, perseverance and determination.
Wilful, active and restless, measuring all things by the intellect; independent and dexterous with the hands.
Thrifty at home, sensitive and anxious; restless, longing for sympathy, with artistic and imaginative gifts.
Too impulsive, with affections easily moved; imaginative, poetic and dramatic, with much love of display. Liable at times to hypochondria.
Studious, critical and analytical, with humanitarian views; mistrustful, inclined to melancholy and apt to be irritable. Worry can do the nervous system much harm.
Refined and sympathetic; intuitive, sharp in perception and far-seeing, with ability for writing.
Severely critical, combative and argumentative; proud, jealous and over-sensitive, pulling down without rebuilding.
Active, restless, excitable and enthusiastic, with exceptional force but little continuity; wastes mental energy.
Good for business: a quick mind steadied by patience, whose work succeeds by labour and perseverance.
Active in mind and body; a good reader of character who gets on well with strangers and succeeds by co-operation.
Restless, irritable, peevish and discontented, with a great desire for knowledge and a yearning for the unattainable.
Active and persistent; headstrong and liable to extremes, fond of fame and wishing to lead. Impulse brings many sorrows.
Sensitive, imaginative and easily affected by others, with some morbid tendencies; self-control must come before success.
Quick to learn, with a great love of knowledge; active in literary matters and travel, and helped by relatives.
Full of fancy and imagination; independent yet clinging to old customs, changeable, and liable to extremes and laziness.
Keen and sensitive, liable to extremes and restless in love; very affectionate, fond of romance and the drama.
Sensitive and passive, discriminating in feeling; liable to extremes and worry, above all over business.
Sensitive but balanced; idealistic about home life, able in writing, and fond of recognition before the public.
Hard, proud and sometimes selfish; vindictive and jealous where the feelings are touched, and fond of display.
Emotional and devotional; too active in speech, restless, and always yearning for the unattainable.
Practical and ambitious, with an aptitude for business and a wish to lead, but unable to express inner feelings. Many obstacles come into the life.
Tactful, careful and diplomatic; able in associations and public life, with some gift for painting. The eyesight may need protection.
Emotional and very receptive, full of fancy and liable to hysteria; eager for knowledge, with a sense of the public mind.
Idealistic, determined, dominant, industrious and combative; loves to lead, and leans to philosophy and religion.
Very determined, at times obstinate; strong business intuition and fortunate in finance. A strong constitution.
Active and determined, but in need of some restraint; inclined to music and drama, gifted in writing and poetry.
Keen, sensitive and too ardent; goes to extremes and clings to the one loved, which brings much sorrow in love.
Independent, proud and rather self-centred, apt to go to extremes, but very kind-hearted and generous; firm under difficulties.
Good business instincts and high ideals, but critical, restless and anxious; fit for responsible posts under others.
Intuitive, affectionate and compassionate; loves to classify and harmonise, and wishes to do some public good.
Fond of show; hard, at times proud and arrogant, hiding the inner nature; in danger of excess in love and sensation. A reckless life will injure or disease the heart.
Hopeful and joyful, with a great love of pleasure; restless and apt to go to extremes in religion and matters of the heart.
Ambitious, exact and fond of power; grasping, selfish and too practical outwardly, while the heart pulls the other way. The circulation is apt to suffer.
Goes out to many indiscriminately; quick to judge human nature, refined, determined and strong-willed.
Often discontented; dreamy and at times too passive, with leanings to poetry and inspired speech.
Keen-minded, witty, sharp and impulsive; leads in business, but lacks sympathy and turns selfish and sarcastic when thwarted.
Practical and very competent in business; reserved, secretive and over-cautious, with some poetic instinct.
Quick in speech and intellect; hospitable, but irresolution loses opportunities.
Over-sensitive and anxious; thrifty, persevering and industrious, tied to home and family; somewhat conservative or sectarian.
Affectionate and emotional, with little fixity: always anxious for fresh loves. The critical side is softened.
Discriminating, independent and far-seeing; devoted to home, but self-contained, self-centred and inclined to melancholy.
Independent in thought, with ability for writing, philosophy and science, and fine judgment.
Rather selfish and hard; keenly critical, unforgiving and easily jealous, careless of others’ feelings outside the family.
Philosophical and intuitive, wishing to teach; fond of power, impulsive and hasty in judgment, but successful with money.
The most practical of all: shrewd, calculating and independent, inclined to materialistic and selfish thought; gathers wealth.
Intuitive in practical ways; reserved, able in business with large concerns, and a good judge of human nature.
Restless, fond of change, dissatisfied and irritable; lacks self-reliance and may be superficial, but always hospitable. Not favourable for the health.
Reason and perception well blended; mentally refined and able, with an active manner and a quiet inner nature. Liable to some head troubles, and to an inharmonious marriage.
Persevering, enduring, patient and cautious, but easily swayed by surroundings; some inventive ability.
Refined, artistic and musical, with a great love of knowledge; some indecision and want of stability, and apt to go to extremes.
Sensitive and emotional, anxious about home affairs; changeable, but inclined to progress.
Poetic and musical, at times too idealistic, with a strong inclination to spiritual things and harmony.
Critical, but softened by comparison; refined and attractive, with intuition in business.
Affable, courteous and obliging, with humane views; but self-centred, reliant on others, and fails to accomplish its ideals.
Fond of approval, ambitious and aware of its own abilities; combative, though less courageous than it seems; industrious.
Over-active, excitable, reckless and careless; rapid in speech, with a gift for preaching and public speaking.
Too practical in mind, with some musical ability; good for popularity and public recognition.
Kind, gentle and humane; far-sighted, a judge of human nature, able to concentrate.
Restless but industrious, and inclined to dream; practical and physical work improves the nature.
Stubborn, dogmatic and self-assertive; very jealous and impulsive, extreme in anger, and apt to be tyrannical and too forceful.
Very firm and determined; fond of approval and display, successful in business, with an instinct for medicine.
Runs to extremes and is easily drawn into reckless habits; clever and shrewd, a good critic and reviewer. Not a good combination for the health.
Easily led by others into folly, and into mistakes through the feelings; the powers of attachment are very strong.
Proud, somewhat arrogant and fond of power; the passions are intense and acute, and drawn to unhealthy romance.
Very critical and proud, with literary ability; very sarcastic and bitter in speech. Good for a doctor or chemist.
Drawn to the hidden, romantic and wonderful, or in some cases gifted instead with business foresight.
Self-reliant, proud and very reserved; able to govern, but always apt to override and domineer. Inquisitive about secrets.
Combative and sarcastic, with explosive, indiscreet speech; impulsive and rash, and terrifying when angry.
Proud, self-indulgent and materialistic, but patient, persevering and enduring, with determined ambition.
Able in government work and large concerns; conservative and proud, fond of appearances, wealth and grandeur.
Very restless and anxious, inclined to mathematics; weak in morals, with a tendency to deception and duplicity.
Rushes out impulsively; exacting, discontented and excitable, with a great desire to excel; overrides restraint.
Sympathetic, stable and reliable in foresight, which is turned to practical ends; fortunate in worldly success.
Hasty in speech, over-excited and too active; loves education and travel, with many obstacles to overcome. A highly nervous condition may bring nervous disorders or consumption.
Sympathetic and impulsive, and so apt to make many mistakes; intuitive, with true dreams.
Proud, quick and alert, able to sense other minds; affections that go out to many and bring much confusion.
Discriminating, refined and fond of harmony; critical, but bright and clear in thought and speech.
Quick and accurate in perception, balanced and ambitious, with some refinement and artistic and musical ability.
Sarcastic, proud, hot-tempered and combative, but persevering, with plenty of energy and a desire for independence.
Too independent, reckless and rebellious; loves travel, science, philosophy and religion.
Industrious and practical, though changeable and often very sensual; musical, and influential in religious matters.
Quick intuition and ability to deal with crowds and public bodies; good for commercial life, liable to over-exertion.
Anxious, restless and charitable; short of initiative, and works best under the direction of others. Not a good combination for the health.
Very ambitious, wishing to be at the head of everything; determined, self-assertive and egotistical, with an intense love of music.
Persistent, firm and self-controlled; wishes to improve others, and able to gain wealth and do good with it.
Studious and steady, inclined to give expression to thought; good for ambassadors, scientific writers and speakers.
Thrifty, prudent and tenacious, somewhat selfish, with a love of change and travel.
Affection pulls against ambition; fond of display, with very high ideals about the surroundings.
A splendid judge and critic, meditative and discriminating, with ability for literary work.
Well balanced, thoughtful and far-seeing, with a love of popularity and desire for fame.
Secretive, tactful and diplomatic; selfish, hard and quick to anger, with materialistic and revolutionary leanings.
Practical steadiness checks impulse and improves the execution; good for explorers, with religious ambition.
Thoughtful but despondent, solitary and turned too much inward; acquisitive and somewhat self-centred, able in business.
A splendid organiser, successful in very large undertakings; intuitive, and reads character accurately.
Anxious, with a wish for economy; in some persevering and eager for knowledge, in others indolent, easy-going and careless.
Firm, quiet and not very expressive; persevering, a judge of character, but at times extreme in action.
An excellent reader of character; practical, faithful, sincere, firm, just and reliable.
Intellectual and studious, with power of speech; industrious, neat and perfect in details.
Economical and firm in domestic matters; sensitive and intuitive about those to whom it is attached.
A strong desire to be devoted to one person, and an inclination to worship those who are loved.
Neat, precise, careful and prudent; critical, with business ability and a love of science.
Splendid judgment, remarkable perception and foresight; intuitive and inwardly balanced.
Rather hard and revengeful, over-grasping, too self-reliant and selfish in worldly things.
Impulsive and rather abrupt in speech, but with more concentration than usual; religious leanings.
Shrewd, tactful and very ambitious; rises through favour and the help of friends, with solid thought and political ability.
Refined, discreet and discriminating, with a clear, bright intellect and careful thought.
Persevering, careful and studious.
Energetic, forceful and self-reliant, but wilful, and more easily led than driven.
Kind, quiet and pleasant; sensitive, with a great love of the occult and some love of money.
Wavering, worried and undecided; restless and fanciful, easily affected by the moods of others.
Imaginative, sensitive and receptive; the emotions are very keen, but not lacking in reflection.
Erratic and of varying moods; yearns for the unattainable and loves the romantic, weird and mysterious. Often placed in positions that cannot be kept.
Intuitive and critical, with much inspiration; steady and useful, and may do much in a quiet way.
Even-tempered; drawn to inspired and spiritual things, and able to weigh them up.
Rather hard, selfish and jealous, given to morbid moods and many indiscretions. It brings misfortunes, and in some charts treachery.
Excitable, irritable and very talkative, but sympathetic, with strong feelings of charity.
Practical rather than dreamy, and captive to material desires; best in an active life and in posts where it can lead.
Quiet, retiring and harmless; intuitive, with ability for business on a large scale.
Hospitable, but over-anxious and too restless; a very keen imagination and some tendency to melancholy.`.split('\n');
const GEO = `Quick, fiery and contentious in thought and speech; exaggerates unawares. Restless, lacking order, method and continuity.
Practical, determined and somewhat obstinate, with sound judgment; diplomatic, but fixed in opinion and eager for money.
Ingenious, clever and unprejudiced; well informed on the topics of the day, fond of novelty and travel.
Tactful and discreet, with a retentive mind; adapts easily, and is easily influenced by kindness.
Ambitious, confident and lofty in mind, quick-tempered but kind, inclined to self-indulgence; able to govern and organise. Danger from drugs that affect the heart.
Cautious, critical and sceptical; practical, and must understand a thing thoroughly before being convinced.
Refined, just and dispassionate; fond of comparison, and often musical.
Bold, reckless, sarcastic and obstinate, yet shrewd; critical, suspicious and mistrustful, careful of personal interests. Troublesome friends, relatives and neighbours.
Sincere, generous and very independent, but rash, changeable and often rebellious; free in thought and speech.
Penetrating and tactful, but suspicious, peevish, fickle and discontented; painstaking, always busy, moved only by kindness.
Original, observant and a keen judge of people; a great reader who seeks intellectual and older company.
Learns by intuition more than study; imaginative, with a strong memory, and rarely at a loss to explain.
Ardent, demonstrative and generous; fond of travel, theatre and admiration, with much inharmony in marriage.
Deep, lasting and faithful in feeling; careful of form and custom, and generous with money.
Humorous, friendly and sociable; fond of light mental pleasures, but inconstant and inclined to flirt.
Loves home and is strongly attached to the mother; kind, imaginative and quickly moved, with several or secret loves. Obstacles to marriage.
Sincere and ardent in affection; free, charitable, and fond of display, company and amusement.
Quiet, with a deep sympathy that is seldom expressed; delay and disappointment in love, and secret or double attachments.
Kind, refined and affectionate; loves the arts and cultured company, and is popular.
Free and lavish in spending; fond of sensation, luxury and pleasure; ardent, with trouble and jealousy in love. Attacks upon the honour; death of a partner.
Light-hearted, imaginative and loyal; fond of beauty, travel, animals and outdoor sport.
Ambitious, diplomatic and careful of honour in love; inclined to marry for position, with coldness or disappointment.
Makes friends easily, even with strangers; reserved in opinion, sincere, and faithful in affection.
Compassionate and quick to help the weak; loves poetry, music and comfort; changeable in affection, and at times indolent.
Enterprising, independent and self-interested; too frank, hasty, and hates all bonds. In danger from fire, operations, fevers, accidents, wounds and scalds.
Quietly ambitious and practical; a good manager, tactful and persistent. Powerful opponents, legal difficulties and loss of legacy.
Mentally combative, plain-spoken, nimble and inventive. Estrangement from brothers or sisters; pains in the lungs, and injuries to hands and arms.
Bold, original and industrious, but changeable and irritable; rebels against authority, bursts into temper and nurses an offence.
Candid, fearless and warm-hearted, able to rise to authority; hasty in love, and at times aggressive or defiant. Liable to fevers and accidents.
Drawn to bold and scientific enterprise; somewhat acquisitive; quietly follows their own will. Accidents, sickness from overwork, and the death of friends and helpers.
Perceptive, refined and idealistic; enterprising, but rash and impulsive in love and easily entangled. Deaths and losses in the family circle.
Works hard; firm and forceful, somewhat selfish, rash and revengeful, cold to others’ feelings. Severe illness, accidents and operations; liable to a sudden or violent end.
Frank, generous and daring; impulsive, fond of argument but good-humoured, and often at odds with accepted opinion. Likely to be indisposed early in life.
Brave, self-reliant, industrious, acquisitive and fond of risk. Accidents, above all to the legs; a parent may be parted from them or die early.
An original and convincing debater, at times rash, headstrong and abrupt. Thought to show the death of a friend, and early death of a parent or separation.
Generous with money yet anxious to gather it; at times gloomy, indolent and indecisive, easily influenced, but bold when roused.`.split('\n');
const ASPECT = Object.fromEntries(`Moon/Mercury+|Quick-witted, perceptive and ingenious, fluent in speech or writing.
Moon/Mercury-|Quick, sharp and sarcastic, but worried and indecisive; over-sensitive. Business losses, lawsuits, and upsets of the nerves, stomach or bowels.
Moon/Venus+|Good-natured, cheerful and affectionate; neat and tasteful in dress, pleasing in manner.
Moon/Venus-|Over-indulgent in pleasure and careless in habits and manners, with changeable affections. Losses of money, trouble in marriage, slander and scandal.
Moon/Sun+|Sincere, loyal and adaptable; rises quickly and is helped by influential people.
Moon/Sun-|Ambitious and venturesome, but irresolute, egotistical, sensitive and immoderate; money is hard to gather. A weak constitution, and loss by speculation.
Moon/Mars+|Ambitious, energetic, brave and resolute.
Moon/Mars-|Brave but headstrong, domineering, rash and quick-tempered. Sorrow through the mother; theft; danger from fevers, operations, accidents, fire and water.
Moon/Jupiter+|Generous, sociable, hopeful and popular, with sound judgment.
Moon/Jupiter-|Irresolute, of poor judgment, lacking candour and hiding motives; loses by risky ventures. Severe illness of the mother or parting from her; slander; stomach, liver and blood disorders.
Moon/Saturn+|Prudent, sober and thoughtful; attentive to business, self-reliant and a good organiser.
Moon/Saturn-|Earnest and hard-working, but poor, with plans that fail. Sorrow through the death of young people and of the mother; falls and accidents.
Moon/Uranus+|Active, firm and enterprising, with quick intuition and original lines of thought.
Moon/Uranus-|Restless, impulsive, sarcastic, abrupt and eccentric; troubled by unreliable friends. Danger on or near water; upsets of the stomach and the mind.
Moon/Neptune+|A strong, inspired imagination; success in things that please the public taste.
Moon/Neptune-|Impulse overrules reason and leads to indiscretion; eccentric, fond of luxury, and open to fraud and slander. Gratifying the tastes injures the health.
Mercury/Venus+|Cheerful, witty, hopeful and good-tempered; friendly, popular and fond of the arts.
Mercury/Mars+|Lively, witty, satirical and skilful; enthusiastic, with great mental energy.
Mercury/Mars-|Shrewd, but quick-tempered, sarcastic, resentful and impatient. Losses by theft and lawsuits; danger from travel, tools, operations and accidents.
Mercury/Jupiter+|A broad, philosophical mind that judges well by comparison and learning.
Mercury/Jupiter-|Poor judgment, unreliable ideas, wily thoughts, deceit and quarrels. Suffers from scandal and slander, legal troubles, and accidents in travel.
Mercury/Saturn+|Orderly, studious and practical, with good memory and reasoning.
Mercury/Saturn-|Great ambitions met by delay; sarcastic, bitter, impulsive and somewhat dissembling. Great sorrow through the death or illness of father or brothers.
Mercury/Uranus+|Inventive, original and eccentric; fond of old and curious things.
Mercury/Uranus-|Ingenious and critical, but restless, discontented, defiant, sceptical and sarcastic. Subject to accidents, especially in travel.
Mercury/Neptune+|A fertile imagination; resourceful, versatile and open to new ideas.
Mercury/Neptune-|Dreamy, absent-minded, irresolute and easily led. Trouble through slander, deception and fraud; danger from drugs and poisons.
Venus/Mars+|Ambitious, confident, affectionate and demonstrative; fond of pleasure and adventure.
Venus/Mars-|Impulsive, amorous and given to excess in pleasure; loses through extravagance and carelessness. Loss by fire; separation and enmity.
Venus/Jupiter+|Generous and popular, with high motives and a keen eye for beauty.
Venus/Jupiter-|Longs for luxury and spends for appearances; extravagant and careless. Loss through fraud, desertion, lawsuits and floods; blood or skin disorders.
Venus/Saturn+|Modest, prudent, frugal and sincere; faithful in love and friendship.
Venus/Saturn-|Disappointment and censure in love and partnership; deception, avarice, sensuality and jealousy. Loss through theft, drought, depressions or epidemics.
Venus/Uranus+|A magnetic personality with many friends; drawn to new and unusual art.
Venus/Uranus-|Unconventional and curious, hasty and easily led astray by unrestrained feelings. Broken promises, scandal, estrangement and sudden losses.
Venus/Neptune+|Fond of beauty in all forms; quickly answers kindness and sympathy.
Venus/Neptune-|Unstable in love and open to disappointment and deceit; the desires are strong. Danger from poisoned food, theft and loss.
Sun/Mars+|Frank, assertive, venturesome and generous, with the ability to command.
Sun/Mars-|Enterprising, but proud, overbearing, destructive, sensual and hot-tempered. Deaths, separations and lawsuits; danger from assaults, accidents, fire, fevers and operations.
Sun/Jupiter+|Honourable, kind and humane, with a broad outlook and sound judgment.
Sun/Jupiter-|Haughty, egotistical, irritable and mistrustful, fond of display; loses by extravagance and poor judgment. Weakened vitality in later life.
Sun/Saturn+|Sincere, methodical, responsible and discreet; rises by their own efforts.
Sun/Saturn-|Ambitions thwarted; may grow selfish, pessimistic and careless of others. Ill health, downfall and loss; the death of the father, or separation from him.
Sun/Uranus+|Independent, original and enterprising; success through invention or public employment. It preserves the health in old age and lengthens life.
Sun/Uranus-|Impulsive, rash and erratic; fond of risk. Broken ties, disasters and enmity; accidents from engines, vehicles, explosions, storms and electricity.
Sun/Neptune+|An inspired nature, drawn to philosophy, religion and psychic research.
Sun/Neptune-|Drawn to mysticism and romance, with lax morals and abnormal tastes; the victim of fraud and scandal, deserved or not. Illness that is hard to diagnose; enmity and conspiracy.
Mars/Jupiter+|Frank, generous and just; enters into things with vigour and stirs others to action.
Mars/Jupiter-|Impulsive, over-confident, extravagant and hasty in anger; hurt by others’ dishonesty. Fevers; loss by fire and accident; dangerous journeys.
Mars/Saturn+|Courageous, determined and self-reliant; somewhat overbearing and reckless of danger, but gets marked results. Prominence is usually attended by danger.
Mars/Saturn-|Selfish, quick-tempered, violent and deceptive; cruel, hard or revengeful when opposed. Fevers, wounds and falls; danger in riot or war; death of a parent or separation; imprisonment.
Mars/Uranus+|Alert, inventive, positive and resourceful; comes before the public through talent.
Mars/Uranus-|Restless, irritable, rebellious, sometimes violent. Danger of imprisonment, wounds, firearms, explosions, lightning, fire and wrecks.
Mars/Neptune+|Generous and enthusiastic, with a liking for mysticism, romance and adventure.
Mars/Neptune-|Vague, secretive, self-sufficient and self-indulgent. Danger by water, poisons, drugs, thieves and acts of Nature; fraud, false accusation and arrest.`.split('\n').map(l => l.split('|')));
const ELEMENT = ['Fire', 'Earth', 'Air', 'Water'], WORK = ["engineers, smiths, surgeons, soldiers and other work with metal, fire and hazard", "land, mines, building, food and clothing", "clerical, literary and artistic work, by brain or by travel", "work with fluids: sailors, fishermen, shipping and drink"], NATURE = ["Finds it very hard to keep cool in body or mind.", "Favours the gathering of material wealth.", "Literary and artistic inclinations.", "A listless, indifferent disposition, unless Scorpio is strong."];
const MOON_TODAY = {"sunG": "One of the best days of the month for business.", "sunB": "A poor day for new undertakings, or for asking favours of people in high position.", "jupG": "Good for general business and social life.", "jupB": "Inclines to misjudgment, excess and extravagance in business decisions.", "venG": "Happier, more hopeful and more sociable than usual; good for visits and entertainment.", "satB": "No new business should be begun today: it tends to bring delays, vexation and disappointment.", "merA": "More given to talking and reading than usual.", "mooA": "Inclined to change, with a desire to be on the move."};
const GEORGE = ['Moon', 'Mercury', 'Venus', 'Sun', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']; // his order of pairs
const pair = (a, b, deg) => ASPECT[[a, b].sort((x, y) => GEORGE.indexOf(x) - GEORGE.indexOf(y)).join('/') + ({ 60: '+', 120: '+', 90: '-', 180: '-' }[deg] ?? '?')];
const modern = {
  birth: m0 => surely(m0, m => {
    const s = p => signOf(m.pos[p].lon), count = [0, 0, 0, 0]; GEORGE.forEach(p => count[s(p) % 4]++);
    const e = count.findIndex(n => n >= 5), near = aspects(m.pos).map(x => [x, pair(x.a, x.b, x.deg)]).filter(x => x[1]).slice(0, 2);
    const rows = [['Sun and Moon together', `${SIGNS[s('Sun')]} with ${SIGNS[s('Moon')]}`, LEO[s('Sun') * 12 + s('Moon')]],
      ...['Mercury', 'Venus', 'Mars'].map((p, i) => [{ Mercury: 'Mind', Venus: 'Affections', Mars: 'Drive' }[p], `${p} in ${SIGNS[s(p)]}`, GEO[i * 12 + s(p)]]),
      ...near.map(([x, t]) => ['Closest aspects', `${x.a} ${x.word} ${x.b}`, t])];
    if (e < 0) return fit(rows, 1048);
    const most = t => fit([...rows, ['Majority of planets', `${ELEMENT[e]} signs`, t]], 1048), full = most(`${NATURE[e]} Suited to ${WORK[e]}.`);
    return full.length > rows.length ? full : most(NATURE[e]); // the line on work gives way first
  }),
  between(natal, now) {
    const l = now.pos.Moon.lon, hit = (p, ds) => ds.find(d => Math.abs(Math.abs(wrap(l - natal.pos[p].lon)) - d) < 6);
    const say = [['Sun', [60, 120], 'sunG'], ['Saturn', [90, 180], 'satB'], ['Sun', [90, 180], 'sunB'], ['Jupiter', [0, 60, 120], 'jupG'], ['Venus', [0, 60, 120], 'venG'], ['Jupiter', [90, 180], 'jupB'], ['Moon', [0, 60, 90, 120, 180], 'mooA'], ['Mercury', [0, 60, 90, 120, 180], 'merA']];
    return say.filter(x => natal.timeKnown || x[0] !== 'Moon').flatMap(([p, ds, k]) => { const d = hit(p, ds); return d === undefined ? [] : [`The Moon today is ${{ 0: 'with', 60: 'in sextile to', 90: 'square to', 120: 'in trine to', 180: 'opposite' }[d]} the birth ${p}. ${MOON_TODAY[k]}`]; }).slice(0, 1);
  },
};

// ---------- Hamburg School: a/b=c, c standing on the 90° dial at the midpoint of a and b; meanings after Witte and Lefeldt ----------
const PICTURE = Object.fromEntries(`SO/ME=JU|Good-natured, agile and serene, with a talent for speaking
SO/JU=ME|Thinks of success; a persevering speaker
ME/JU=SO|A happy mood in a lively, agile body
SO/ME=MA|Works fast and thinks fiercely; excitable
SO/ME=SA|Occupied with serious practical thinking; slow to become aware of things
ME/SA=SO|Never long in one place; given to roaming
SO/ME=UR|Thinks by leaps and bounds and talks fast; an inventor or technician
SO/UR=ME|Grasps things fast; spontaneous ideas and vivid thinking
ME/UR=SO|Agile and quick of hand
SO/ME=NE|Inspired, an author; but rambling, sluggish and impractical, or a swindler
SO/NE=ME|A day-dreamer with a receptive mind and a poor memory, not fully awake; mental defects
ME/NE=SO|Receptive to thoughts; an author
SO/ME=PL|A flexible mind, capable of development
SO/PL=ME|At its best in motion; exercise makes the body more agile
ME/VE=SO|A taste for sculpture and the plastic arts; some vanity
SO/VE=UR|Refined and very affectionate in feeling
VE/UR=SO|Delicate feeling, high-minded love and courtesy
SO/VE=NE|Over-sensitive in love, and cool in expressing it; unhappy love without prospects
SO/NE=VE|Shy
VE/NE=SO|Timid in love; a silent admirer, or indifferent
SO/VE=PL|Beauty and harmony in the developing body; a sense of taste
SO/JU=VE|Success with hobbies and favourite recreations
SO/MA=JU|The victorious one, happy in activity
SO/JU=MA|Happy in work, lucky in attack, with promising activities
MA/JU=SO|Happy and successful in work
SO/SA=MA|Solitary; the death of the father; overcomes personal hindrances by their own action
SO/UR=MA|Works in too much of a hurry; aggressive and abrupt; injury or accident to the body
MA/UR=SO|Sudden bodily action, energetic and fierce; sudden injury to the body
SO/NE=MA|Impotent or weak in action; open to venereal disease; harmed by their own actions or decisions
SO/MA=PL|Carries on several different projects at once
MA/PL=SO|Lives by a schedule; one who serves the civil administration
SO/PL=MA|Hardy, with strong powers of recovery
SO/UR=JU|Makes the advantageous decision
JU/UR=SO|Knows how to enjoy life
SO/JU=UR|Sudden luck and pleasant surprises while striving for success
SO/NE=JU|Income gained by light physical work
JU/NE=SO|Believes in their own luck and happiness; a speculator or spendthrift
SO/JU=PL|Good health increases; good fortune develops over a lifetime
SO/SA=JU|Fortunate through older people
SO/PL=SA|Lives sparingly and stingily
UR/NE=SO|Swings between tension and rest: works energetically or not at all
SO/PL=NE|Fastidious about food
MO/ME=MA|A sharp, clear intellect and memory; sudden decisions
MO/MA=ME|A very active mind, inclined to heated argument and to quarrels over work
MO/ME=SA|Learns slowly and remembers for a long time
MO/JU=ME|Thinks of happy times; cheerful conversation
ME/UR=MO|Practical and mathematical; joins theory and practice well
MO/ME=NE|Imaginative or untruthful; dreamy and lazy in youth
MO/NE=ME|Much fantasy and power of imagination
ME/NE=MO|Much imagination, and given to lying
MO/PL=ME|Quick and alert; gains knowledge easily
MO/ME=PL|Irresponsible and inconsistent, with changing ideas of how to live
MO/VE=MA|Active out of love for the subject
MO/JU=VE|Loves happy and cheerful hours
MO/NE=VE|Tactful, with a love kept secret
MO/VE=NE|Unselfish love, and dreaming
VE/UR=MO|Fastidious in love
MO/JU=MA|Serene and happy hours while working
MA/JU=MO|Content and satisfied with their activities
MO/UR=MA|Energetic and excited; a woman inclined to violence; injuries in a public uproar
MO/PL=MA|Makes quick plans on inspiration and carries them out at once
MA/PL=MO|Plans, budgets and organises, at home or for the public
MO/JU=UR|A cheerful mood, excited by lucky changes
MO/NE=JU|Sleeps well, with pleasant dreams
MO/UR=NE|Suggests and rejects many things; irritated for no reason
MO/NE=PL|A changeable, fearful and over-sensitive mind
ME/VE=MA|Fond of physical activity
ME/MA=VE|A pleasant voice; harmonious debates with good friends
VE/MA=ME|Erotic in thought; thinks and acts with devotion
ME/VE=JU|Good manners and a sense of humour; friendly, fond of ornaments
ME/JU=VE|Pleasant, teasing conversation
VE/JU=ME|Finds joy in confiding in friends
ME/VE=SA|Retiring and inclined to be surly; falls out with friends, and is drawn to older or more serious people
ME/VE=UR|Witty, original and quick at repartee, with a mathematical sense
ME/UR=VE|A sense for rhythm and plastic beauty; singing
VE/UR=ME|Artistic impulses; makes surprising and pleasant new connections
ME/VE=NE|Poetic, a storyteller; careless in behaviour, and unfaithful
VE/NE=ME|Full of enthusiasm, with much imagination in love
ME/PL=VE|Wishes for people who can be trusted and lived with in harmony
ME/MA=JU|Successful thinking and merry conversation; goes cheerfully to work
ME/JU=MA|Activity with merry chatter
MA/JU=ME|The will to create something; a successful orator
ME/MA=UR|Talks loudly and quickly; inclined to sudden anger and raving
ME/MA=NE|A strong imagination, but speaks badly; blunders, gets excited over nothing, and has a will to destroy
ME/NE=MA|Turns inventive ideas into real things
ME/MA=PL|Grasps and expresses thoughts well; acts on well-made plans
ME/PL=MA|Goes from thinking to action; plans a thing and carries it out
MA/PL=ME|Criticises, debates and objects to plans
ME/UR=JU|An orator, quick at repartee
JU/UR=ME|Cheerful; mockery and wit combined
ME/JU=UR|Quick at repartee; an agitator
ME/JU=NE|An imaginative, fluent speaker who allows no interruption
ME/NE=JU|A lucky imagination; builds castles in the air
JU/NE=ME|Talks much and coherently, with illusions
SA/UR=ME|Irritable in thought
ME/SA=NE|Melancholy and homesick; a hopeless journey, or one without return
ME/NE=SA|An abnormal turn of mind; a passion for collecting, and use of other people’s mental products
SA/PL=ME|Slow to grasp things and to adapt in thought and opinion
ME/UR=NE|Logical thinking about metaphysical things
ME/NE=UR|A highly gifted engineer
UR/NE=ME|Strays from facts; occupied with the hereafter and the dead
ME/UR=PL|Suddenly rearranges their own thoughts; quick at repartee
UR/PL=ME|Absorbs new things quickly; sudden changes of opinion
ME/NE=PL|Intuitive or a liar; sees their own error, and sees through false pretences
NE/PL=ME|Perceives by intuition, hides real thoughts and keeps secrets
VE/PL=MA|Creates harmony
VE/JU=MA|Joy through acting in common with friends
JU/NE=VE|Romantic; a lyric poet
VE/NE=JU|A happy enthusiasm in love; brief happiness in an unhappy affair
VE/SA=NE|Holds back affection; betrayed love; theft of clothing or jewellery
VE/NE=PL|Sweet, kind and friendly to the face, but insincere
VE/PL=NE|Hopes and wishes that never come true
MA/UR=JU|Succeeds through spontaneous decisions; fortunate in danger and in injury
JU/UR=MA|Promising deeds that bear fruit
MA/JU=UR|Exciting activities that succeed
MA/PL=JU|Plans carried through successfully
JU/PL=MA|Plans successfully and carries it out
MA/JU=NE|Promises dissolved; intentions that are not carried out
MA/SA=JU|Pleasant breaks from work; a quick death
MA/PL=SA|Plans for the distant future
SA/PL=MA|Carries out plans only after serious hindrances; adapts with difficulty to new work
SA/NE=MA|Plans that are not carried through; injuries that heal very slowly
MA/UR=NE|Energy spent in the wrong direction; injured by treachery; a fight or accident with death resulting
MA/UR=PL|Acts on plans in too great a hurry
MA/PL=UR|Improvises
UR/PL=MA|Changes activity suddenly; acts on quickly made plans
MA/NE=PL|Secret plans, and work never finished; destruction before the end
NE/PL=MA|Works without planning or forethought
JU/NE=UR|Feels suddenly free and easy; sudden collapse or bankruptcy; money easily earned
JU/NE=SA|Worries about money; separation through sickness; losses by speculation
JU/SA=NE|Puts off decisions; loss of money through fraud; destruction of buildings
SO/MA=UR|Violent; threatens or beats others, and becomes suddenly aggressive
SO/MA=ME|A commander, quick to anger and inclined to assault
SA/NE=ME|Treacherous thoughts; illness of the mind
SO/JU=NE|A successful swindler; happiness that passes, loss of money, growing poverty
SO/JU=SA|Lost position, mischance, hindered success and lost happiness
JU/NE=MA|Fair outside but foul inside; activities that end in losses
JU/NE=MO|Serene, careless and extravagant; pretends to be happy and fortunate
MO/JU=NE|Wasteful; happiness lessened through falsehood or error
MA/SA=VE|Insensible, and ungrateful for kindness; the death of a woman, a mother or close kin
MA/PL=NE|Secret plans that are not carried out, or that aim at destruction
ME/UR=MA|Incites others to violence; acts suddenly
VE/NE=SA|Indifferent; the affections cool off
MO/SA=ME|Serious and pessimistic in thought; depression
SO/MO=SA|Serious and difficult times; obstacles and sorrow in marriage; separation
SO/MO=UR|Trying days; sudden events, hostility or separation in partnership
SO/MO=NE|Uncertain days; friendship or marriage cools through misunderstanding or lies
SO/NE=MO|Dependent on mood; a weak husband, divorce, or the husband’s death
SO/SA=MO|Without a mate; separation from a woman
MO/SA=SO|Hours spent alone; moody or depressed; a widow
SO/SA=ME|Partings, and a mind occupied with restraints
SO/VE=SA|Separation in love; disharmony
SO/SA=VE|Scruples, restraints and difficulties in love
VE/SA=SO|United or separated only for a time; a widower
SO/MA=SA|The beginning of an illness; work interrupted
MA/SA=SO|Death, sickness and personal difficulties
SO/MA=NE|Fatigue; active in fraud; a husband impotent, deceived or lost; loss of employment
MA/NE=SO|Infection or damage to the body or the eyes; susceptible to disease
JU/SA=SO|A betrothal or marriage dissolved
SO/SA=UR|Trouble or losses through older people; sudden separations
SO/UR=SA|Sudden partings; painful and grievous surprises; an attack of fever
SA/UR=SO|Days of excitement, separation, obstacles and overstrain
SO/SA=NE|A body weakened by long illness; obstacles through falseness and misunderstanding
SO/NE=SA|Lingering maladies and poor health; losses through deceit or weakness
SA/NE=SO|Days that drag under unfortunate conditions; long illness of the body
SA/PL=SO|Days without progress; a slow separation
SO/SA=PL|Abstinence; slowed development
SO/UR=NE|Tension from uncertainty and deceit; accidents by air, gas or water; burials
SO/NE=UR|A nervous body; suddenly struck with illness; checkmated; burials
SO/UR=PL|Acquired nervousness and neuralgia
ME/MA=MO|Irritated and angry; quarrels
MO/VE=SA|A woman forsaken or widowed; a sick mother, or separation from her
MO/MA=SA|Disturbed work that brings anger; a home broken up; the sickness or death of a wife
MO/SA=MA|A sickly woman; the death of a wife; violence that brings sadness
MA/SA=MO|Disappointing changes at work; sickness or death of women; the hour of death
MO/MA=UR|Wilful and hot-tempered; sudden interference in work
MA/UR=MO|Excitement; an accident to a woman, or an operation
MO/JU=SA|Happy moments saddened; separation from the mother
MO/SA=UR|Nervous illness; sudden separation or widowhood
MO/UR=SA|Tense hours through sudden separation; losses in a public uproar
SA/UR=MO|Sudden separation; retires from public life
MO/SA=NE|Melancholy; the lasting illness of a woman; long separation
MO/NE=SA|Sickly nerves and lost sleep; damage through secrets; a fall from the air
SA/NE=MO|A treacherous woman; weak and sickly persons; sickness among the people
UR/NE=MO|Does not exactly know what they are doing; people misled; the dead among the people
MO/PL=NE|Doings behind one’s back; unreliable conditions
ME/SA=VE|New friends from whom one parts; becomes unfaithful, or proposes divorce
VE/SA=ME|Thinks of hindrances and parting in love
ME/MA=SA|Depressed, serious talk; a quarrel that ends in separation; murder contemplated, or death by assassination
ME/SA=MA|Separation through quarrel or dissension
MA/SA=ME|Thoughts or news of sickness, separation and death; violent words bring sorrow
MA/UR=ME|Sudden alarming news; violent debates
MA/NE=ME|Overstrained thinking, on the boundary between genius and madness
ME/SA=UR|Sudden departure; differences begin
ME/UR=SA|Sudden unpleasant news; a sudden warning to get out of danger
ME/SA=PL|Uncertain about the near future; the sorrow of parting
ME/PL=NE|Uncertain about the near future; sneaky conditions
VE/SA=MA|A love affair dissolved
VE/NE=MA|Disharmony with close friends or relatives
MA/NE=VE|Love denied; disease of the kidneys; venereal plague
VE/JU=SA|Happiness in love that ripens slowly and is doubtful
JU/SA=VE|An engagement broken off; harmony that passes
VE/JU=NE|Love and affection with obstacles
VE/SA=UR|A short, harmonious union, then separation; revels in illicit love
VE/UR=SA|A love union suddenly interrupted
SA/UR=VE|A sudden rupture in love
SA/NE=VE|Diabetes; venereal disease
VE/PL=SA|A fortunate development interrupted; hopes that do not come through
VE/UR=NE|Unhappy love, borne with resignation
VE/NE=UR|Homesickness and longing; sudden misfortune in love; the death of a loved one
MA/NE=JU|Happiness mixed with great disappointments; weak lungs; loss of property
JU/SA=MA|Happy activity of short duration
MA/SA=UR|Violent separation; sudden death
MA/UR=SA|Work suddenly stopped; violent separation; amputation
SA/UR=MA|Sudden separation; a sudden end through injury
MA/SA=NE|Death by poison, gas, plague or treachery
MA/NE=SA|Lasting destruction; rheumatism of the joints; slow death by pestilence
MA/SA=PL|A development interrupted; the cause of a later sickness
MA/NE=UR|Sudden destruction; accidents; attempted assassination
UR/NE=MA|Sudden destruction; revolution and rebellion
JU/SA=UR|Sudden material loss or damaged buildings; a matter develops quickly
JU/UR=SA|A sudden lucky decision; sudden losses
SA/UR=JU|Sudden separation from happiness; sudden losses of money or property
SA/NE=JU|Disease of the lungs
JU/UR=NE|Good fortune through a death; an inheritance
SA/UR=NE|Sudden separation because of falsehood
SA/NE=UR|Pestilence that appears suddenly
UR/NE=SA|Debt or losses through the deaths of others
SA/UR=PL|Changed circumstances in a quarrel or lawsuit
UR/PL=SA|A development abruptly disrupted
SA/NE=PL|A disappointment; a slow, unnoticed chronic sickness
NE/PL=SA|A development that slowly leads to destruction
SO/MA=VE|Erotic and sexually active
VE/UR=MA|Passionate sensuality, though refined; sudden new intimacies
VE/MA=SA|Venereal disease; separation from older relatives or close friends
VE/MA=NE|The end of an intimate relation; infection through intercourse`.split('\n').map(l => l.split('|')));
const CODE = { SO: 'Sun', MO: 'Moon', ME: 'Mercury', VE: 'Venus', MA: 'Mars', JU: 'Jupiter', SA: 'Saturn', UR: 'Uranus', NE: 'Neptune', PL: 'Pluto' };
const dial = (x, y, z) => Math.abs(mod(z - x - wrap(y - x) / 2 + 22.5, 45) - 22.5);
const pictures = (natal, third, orb) => Object.entries(PICTURE).flatMap(([k, t]) => { const [a, b, c] = k.split(/[/=]/).map(x => CODE[x]); if (!natal[a] || !natal[b] || !third[c]) return []; const o = dial(natal[a].lon, natal[b].lon, third[c].lon); return o < orb ? [{ a, b, c, o, t }] : []; }).sort((x, y) => x.o - y.o);
const uranian = {
  birth: m0 => fit(surely(m0, m => pictures(m.pos, m.pos, 1).map(x => ['Planetary picture', `${x.c} at ${x.a}/${x.b}`, `${x.t}.`])).slice(0, 7), 1048),
  between: (natal, now) => fit(pictures(natal.pos, now.pos, .5).filter(x => x.c !== 'Moon' && (natal.timeKnown || x.a !== 'Moon' && x.b !== 'Moon')).slice(0, 2).map(x => [`${x.c} stands today at the birth midpoint of ${x.a} and ${x.b}: ${x.t[0].toLowerCase() + x.t.slice(1)}.`]), 285).flat(),
};

// ---------- Maya: Tedlock's Momostenango daykeepers, the Book of Chilam Balam day prognostics, the year bearers ----------
const KICHE = `Imox|Weak, inefficient and easily disoriented, and may even go mad; a strong interest in sorcery.
Iq’|Fierce, strong, wild, even violent; much feared and even hated, yet often holding high military or civil office through personal force.
Aq’ab’al|Wealthy and skilled with words, but possibly a liar, a cheat or a complainer. May become a priest of the lineage or a marriage spokesman.
K’at|A fornicator or a debtor, or both, and judged unsuited to civil, military or religious office.
Kan|Strong, powerful and bad; the higher the day’s number, the more extreme. This power must be tamed and directed.
Kame|Wealthy and talkative; may become a priest of the lineage or a marriage spokesman.
Kej|Strong in body, mind and speech, and dominant: a leader in religious and worldly affairs, or perhaps a wicked sorcerer who rides over others and brings them trouble and grief, until the trouble is sent back and that person weakens and dies.
Q’anil|Ought to become a daykeeper, one who feeds the World and the dead.
Toj|Chronically ill and in debt for much of life; the daykeepers can help such a person to live normally in spite of it.
Tz’i’|Confused, weak and unlucky, always looking for someone to sleep with, and easily a fornicator.
B’atz’|Lucky in business, marriage and life: easily winds up money, animals and harvests like thread. Rich and respected without being initiated.
E|A good, healthy and long life. A boy may become a priest of the lineage and a girl a midwife, above all if the year is also E.
Aj|Lucky in love, in business and in family life; careful and responsible in the duties of house and shrine.
I’x|Close to the World, and so wealthy, since all gold, silver and precious stones belong to it. But the World sends many sudden bodily ailments for small causes, and such a person must become a daykeeper or die.
Tz’ikin|Weeps and longs for all that a good life needs, material and spiritual. As a daykeeper, an elegant maker of prayers, much sought after.
Ajmaq|Lucky in business but irresponsible as a spouse or parent; adultery and other sins against the family are forgiven, so that the family may prosper.
No’j|A creative and original thinker who solves problems: an excellent daykeeper, or a religious or civil leader.
Tijax|Goes through life as both victim and promoter of lies, slander and quarrels, left weakened by the disputes.
Kawuq|A restless, harassed life, full of punishments from the ancestors; without the strength to help others.
Junajpu|Close to the dead, perhaps unhealthily so; may even speak for them as a medium.`.split('\n').map(l => l.split('|'));
const CHILAM = {"3": "Rich. A master of all arts. Wise.", "4": "A spirit of fire. An ill fate. A murderer.", "5": "Its omen is the owl that foretells ill. A murderer. A very bad fate.", "6": "Bloody claws. Bad.", "1": "The winds and a comet’s air are its omens. Dishonest, a great rogue, very lustful. An ill fate.", "7": "A drunkard, a meddler and a talker, dishonest in speech; lives amid mutual hatred and sows discord.", "8": "Shark and jaguar are its omens, devourers of children and wives: dying children, dying wives. Rich.", "9": "Lives in luxury. An adulterer. Faint; without judgement or understanding, and a sower of discord.", "10": "A worker in wood and weaving, master of all arts. Very rich, and all that they make is very good. Judicious.", "11": "Rich with the wealth of the community. Generous, a good person, never stingy.", "12": "Poor and wretched.", "13": "A fierce jaguar, with bloody mouth and bloody claws; a butcher, an eater of flesh, a murderer.", "14": "Cheerful and merry. Master of all arts. Very good. Will speak soon, and with holy words.", "15": "A thief. A hunter’s temperament. Brave. A murderer. An ill fate.", "16": "A wise and prudent merchant; a bloodletter and healer. Good. Judicious.", "17": "Healthy. A bloodletter and healer. Brave.", "18": "Very imaginative. Noble. As year bearer it foretells sickness and misery.", "19": "Its omen is a rapacious eagle: the devouring and death of children. Rich. Judicious. Brave. Good.", "0": "A lustful sinner, dishonest, the greatest of rogues. Undecided, doubtful.", "2": "Wretched, poor and without prospects. A hunter."};
const BEARER = {"6": "a fierce bearer, who likes to throw off the load and to trample the people under it: a year of many business losses and much illness", "11": "calm, composed and lasting, a good year for business and health", "16": "one with a good head and many thoughts, a creative year for good and for ill", "1": "a very fierce bearer, who brings violent downpours or no rain at all, and deaths by lightning, drowning and hunger"};
const YEAR0 = toJdn(1977, 3, 2), yearBearer = jdn => maya(YEAR0 + 365 * Math.floor((jdn - YEAR0) / 365)); // 2 March 1977 opened the year 4 Iq’
const mayan = {
  birth(m) {
    const d = maya(m.jdn), y = yearBearer(m.jdn), k = KICHE[d.name];
    return lines([['Face of the day', k[0], k[1]], CHILAM[d.name] && ['Chilam Balam', 'The day’s forecast', CHILAM[d.name]], ['Year bearer', `${y.num} ${KICHE[y.name][0]}`, `${cap(BEARER[y.name])}.`]]);
  },
  between(natal, now) {
    const y = yearBearer(now.jdn), b = yearBearer(natal.jdn), d = maya(now.jdn), n = KICHE[y.name][0];
    return [`The year now running is carried by ${y.num} ${n}, ${BEARER[y.name]}${y.name === b.name ? '; the same bearer carried the birth year' : ''}.${d.name === y.name ? ' Today is one of the bearer’s own days.' : ''}`];
  },
};

// ---------- Aztec: Durán's twenty signs, Sahagún's Book IV, Seler's nine lords ----------
const TONALLI = 'Cipactli Ehecatl Calli Cuetzpalin Coatl Miquiztli Mazatl Tochtli Atl Itzcuintli Ozomatli Malinalli Acatl Ocelotl Cuauhtli Cozcacuauhtli Ollin Tecpatl Quiahuitl Xochitl'.split(' ');
const DURAN = `A person of great spirit and strength: a great worker, farmer, warrior and merchant, who guards and increases an estate, hates idleness and is no spendthrift.
Changeable, lazy and an enemy of work; fond of weddings and of eating at others’ cost. A wanderer with little rest.
Likes to stay in and live retired; quiet, very obliging and loved by the family. Dislikes travel and long roads, and will die well and at home.
Will prevail over the whole family line, with very happy fortunes: wealth and food without much work.
Poor and without a house of their own; lives on loans and in the service of others.
Melancholy, cowardly and faint-hearted, easily startled, forgetful, slack and sick at heart.
A person of the woods, given to hunting and walking; an enemy of home, who loves strange lands, cares little for father and mother and easily leaves them.
Shares the fortune of the deer: a person of the woods and of hunting, a walker who loves strange lands.
A short life and always ill: long diseases that are never cured, and few reach old age. Phlegmatic and surly, hard to please, always vexed.
Brave and generous; rises to high dignities, with a large household and plenty of everything. Loves to be asked for favours and to grant them, and hates the miserly.
Cheerful, witty and a performer who lives by it; has many friends and is welcome among kings and lords. A woman is a singer, merry and witty.
Every year one grave illness, to the very edge of death, and then recovery, as the wild grass dries up each year and grows green again. Such a person does not die of it.
Hollow like the reed: spiritless, unskilled and of little judgement; a glutton fond of idleness, lying all day in the sun.
Daring, proud, presumptuous and vain; wants offices and gets them by tyranny, force and gifts. Generous, sows with their own hand, shirks no work.
Like the jaguar, daring, proud and hungry for office; also inclined to steal, covetous of others’ goods and miserly, hiding what it has.
A long life, tall, strong and free of illness. A person of good counsel and authority: wise, grave, calm, prudent and eloquent; loves to teach, to correct what is wrong and to gather pupils.
A man will shine like the sun, blessed, fortunate and given high rank; a woman rich, prosperous and powerful.
Hard as flint, and the most ill-omened sign of all; fortunate in everything except in having dependents to raise.
A very ill fate: blindness, lameness, loss of a hand, sores, leprosy, the itch, madness, and every illness that goes with them.
Inclined to painting, silverwork, weaving, carving and every craft that imitates nature. Clean, careful, fond of fine dress, and earns a living by hand.`.split('\n');
const SAHAGUN = `All its thirteen days are fortunate: brave, honoured, prosperous by work and good at trade. Pride, disobedience and neglect of penance lose the gift and leave them poor, friendless and hated by all.
An unlucky sign, ruled by Quetzalcoatl, god of the winds: a sorcerer, deceiver and worker of harm. People of that trade were always sad and poor.
A bad death is expected: in war or as a captive, burned alive, or killed in the water, the bath or for adultery. Those who escape are sad, thieves, robbers and cheating gamblers who lose all. A woman is sold in the end and killed before the idols.
Strong and sinewy, unhurt by falls; great workers who gather riches easily.
Lucky in wealth and distinguished in war. Neglect of penance and good advice loses the luck and leaves a lazy sleeper, useless, poor and ill-fated.
Fortunate and honoured if devoted to their sign and penitent; if not, the luck is lost. Whoever wishes them dead dies instead.
Timid and faint-hearted, terrified of thunder. Some are killed by lightning even under a clear sky, or drown while bathing.
Great workers and farmers who use their time well and look to what lies ahead; careful of honour and property.
Most are unlucky and die a bad death; what goods they have, they enjoy only for a short time.
Fortunate and rich, and givers of feasts.
Good-natured, cheerful and everyone’s friend; a singer, dancer or painter, or master of some good craft.
Ill-fated: prosperous for a time, and quick to fall from it. Many children, who soon die one after another.
Unlucky: the wind carries off everything they have. Great gossips, slanderers and false witnesses.
To be taken captive in war, unlucky in everything, vicious and lustful, and to sell themselves as a slave, unless mended by diligence: sleeping little, doing penance, and bearing insults without revenge. A woman lives in extreme poverty.
A man is brave and daring, but shameless, presumptuous and proud, insulting in speech, boastful and flattering, and dies in war at last.
A long and fortunate life, though many born under it die soon.
Fortunate if penitent and brought up well; badly brought up, unlucky, poor and good for little.
A man is brave, honoured and rich; a woman very able, well spoken and discreet.
An ill-fated sign: the goddesses called Cihuateteo come down and bring sickness on boys and girls. A sorcerer, hired to harm other people’s enemies; never content, ill dressed, without friends and liked by nobody.
A jester and ready talker, happy in it if devoted to the sign; if not, proud, scornful and ill-natured, despised by all, then sick with grief, lonely, and poor to the death.`.split('\n');
const HOUSE = {"4.16": "Uncertain luck, good or bad; a man will be brave, and take enemies captive or die in war.", "7.19": "Skilled in every handicraft, if diligent and well brought up; if not, unlucky and dishonoured.", "9.1": "Unlucky: wants to be something and is always less; tries an office and never succeeds in it, and even a brave soldier is forgotten and despised by all.", "3.8": "Gains wealth by work and soon loses it; it runs away like water, and there is no rest or content.", "4.9": "Lucky with dogs: every puppy they choose to raise will multiply.", "5.10": "Loves pleasure and jokes; says witty and graceful things without thinking.", "7.12": "Rich; whatever they undertake will prosper.", "9.0": "Ill-natured and rebellious; fond of quarrels, a liar and sower of discord who keeps no secret; poor and unlucky.", "10.1": "Honoured, rich and revered by all.", "2.6": "No good luck at all; timid and cowardly, taking fright at anything.", "3.7": "Rich without much work, as the rabbit finds its food at hand.", "4.8": "Always in poverty, affliction and sadness, never content; whatever is gained slips through the hands.", "10.14": "Lucky in war, daring and spirited.", "4.1": "Prosperous, fortunate and spirited.", "5.2": "Unlucky and ill-natured, rebellious, quarrelsome and a stirrer of trouble.", "10.7": "Prosperous, honoured by all, rich and generous; brave, able and wise, and powerful to persuade and to move to tears; a long life if named on the last day of the thirteen.", "10.0": "Prosperous, and lives cheerfully in this world.", "5.8": "Ill-natured, but good and prosperous if brought up with care.", "6.9": "Ill-natured; a gossip, slanderer and false witness, wary and two-faced. Sickly, and soon to die; or, if they live, with one illness after another.", "7.10": "Pleasant, a talker and joker; everyone’s friend, who gets on with all.", "2.7": "A drunkard who thinks of nothing but wine; fated to drown in some stream or lake, fall down a ravine, or be robbed of everything.", "2.11": "Many children, who all die before their time.", "11.15": "Fortunate: a long life, and death in old age.", "13.18": "Rich and well supplied; a long life that reaches old age.", "6.11": "Always in poverty and toil, and all their children die; sinks so low as to be sold as a slave.", "4.14": "Unlucky, ill-natured, rebellious and disliked.", "8.5": "Unlucky, ill regarded and hated by all, with every bad inclination and vice.", "8.18": "An unhappy day: thieves, highway robbers and adulterers.", "8.12": "Unlucky, though much penance may mend it.", "8.13": "No good luck at all.", "9.12": "Always unlucky, and of bad life.", "4.7": "Ill-natured.", "11.2": "Honoured, rich and revered by all.", "12.3": "Honoured, rich and revered by all.", "13.4": "Honoured, rich and revered by all.", "6.3": "Unlucky and ill-natured, rebellious, quarrelsome and a stirrer of trouble.", "11.8": "Prosperous, honoured by all, rich and generous; brave, able and wise, and powerful to persuade and to move to tears; a long life if named on the last day of the thirteen.", "12.9": "Prosperous, honoured by all, rich and generous; brave, able and wise, and powerful to persuade and to move to tears; a long life if named on the last day of the thirteen.", "13.10": "Prosperous, honoured by all, rich and generous; brave, able and wise, and powerful to persuade and to move to tears; a long life if named on the last day of the thirteen.", "11.1": "Prosperous, and lives cheerfully in this world.", "12.2": "Prosperous, and lives cheerfully in this world.", "13.3": "Prosperous, and lives cheerfully in this world.", "5.15": "Unlucky, ill-natured, rebellious and disliked.", "6.16": "Unlucky, ill-natured, rebellious and disliked.", "9.6": "Unlucky, ill regarded and hated by all, with every bad inclination and vice.", "9.19": "An unhappy day: thieves, highway robbers and adulterers.", "9.13": "Unlucky, though much penance may mend it.", "12.17": "No good luck at all."};
const NIGHT = ["Xiuhtecuhtli, the fire god", "Itztli, the stone knife god", "Piltzintecuhtli, god of princes and of the sun", "Centeotl, the maize god", "Mictlantecuhtli, lord of the dead", "Chalchiuhtlicue, the water goddess", "Tlazolteotl, the earth goddess", "Tepeyollotl, heart of the mountains", "Tlaloc, the rain god"];
const numberLuck = n => [3, 7, 10, 11, 13].includes(n) ? 'A good number in every sign.' : [4, 5, 6, 9].includes(n) ? 'An unlucky number in every sign.' : [2, 8].includes(n) ? 'An indifferent number, neither good nor bad.' : '';
const aztec = {
  birth(m) {
    const d = maya(m.jdn), start = mod(d.name - d.num + 1, 20), i = mod(40 * (d.num - 1) - 39 * d.name, 260), own = HOUSE[`${d.num}.${d.name}`] ?? numberLuck(d.num);
    return lines([DURAN[d.name] && ['Born under', TONALLI[d.name], DURAN[d.name]], ['Ruling thirteen days', `1 ${TONALLI[start]}`, SAHAGUN[start]], own && ['The day itself', `${d.num} ${TONALLI[d.name]}`, own], ['Lord of the night', NIGHT[i % 9]]]);
  },
  between(natal, now) {
    const b = maya(natal.jdn), d = maya(now.jdn), start = x => mod(x.name - x.num + 1, 20), n = mod(40 * 0 - 39 * b.name - (40 * (d.num - 1) - 39 * d.name), 260);
    return [`${n ? `In ${n} day${n > 1 ? 's' : ''} comes` : 'Today is'} 1 ${TONALLI[b.name]}, the feast of all who were born under it.${start(b) === start(d) ? ` The birth’s own thirteen days, 1 ${TONALLI[start(b)]}, are running now.` : ''}`];
  },
};

// ---------- locational: Jim Lewis on the Sun lines, a modern summary for the other planets ----------
const LINE = {"Sun": ["Rises socially through career, by social climbing and ostentation; good for promotion, and fame may come here", "Shows pride, vanity, dignity, leadership and courage, with some arrogance", "A place to retire or found a family; becomes a good host who runs the household well", "Relationships dominate; generous to partners, but chooses those that flatter their vanity"], "Moon": ["Drawn to work that cares for people and answers public needs", "Comes across as approachable, intuitive and responsive to mood", "Deeply homelike; rest comes more easily", "Relationships built on nurture and mutual care"], "Mercury": ["Working life turns on writing, teaching or information", "More talkative, curious and quick to engage", "A lively home of books and talk, or frequent moves", "Draws talkative people; partnerships need a meeting of minds"], "Venus": ["Work in art, design, diplomacy or hospitality", "Seems more graceful and approachable, with social charm", "A beautiful, harmonious and comfortable home", "Favours partnership and social harmony"], "Mars": ["More ambitious, competitive and driven to visible results", "Feels stronger, more direct and readier to lead", "Energy or friction in the household", "Attracts assertive people; partnerships stimulate and challenge"], "Jupiter": ["Favours advancement and public recognition", "More confident, generous, adventurous and willing to take risks", "A sense of space and abundance at home", "Relationships that broaden the outlook"], "Saturn": ["Hard work with slow but durable recognition", "More reserved, focused and aware of duty", "A structured, restrained home life; themes of family duty", "Committed, mature and lasting partnerships"], "Uranus": ["Sudden turns in career, or unconventional work", "More individual and experimental, less willing to conform", "An unsettled or unconventional home life", "Attracts unusual people and unconventional relationships"], "Neptune": ["Suits artistic, spiritual or service work, but the direction is hard to define", "Open, sensitive and changeable as a chameleon", "A dreamlike home; practical matters need extra care", "Idealistic relationships with unclear boundaries"], "Pluto": ["Power and influence in public life; the career may be rebuilt", "Deep self-knowledge, with defences tested", "Family patterns and the sense of home are transformed", "Intense partnerships that change both people"]}, ANGLE = ['overhead', 'rising', 'underfoot', 'setting'], MILES = 69;
const lineText = x => LINE[x.planet][ANGLE.indexOf(x.angle)];
const longitude = l => `${Math.round(Math.abs(l))}° ${l < 0 ? 'west' : 'east'}`;
const locational = {
  birth(m) {
    if (!m.timeKnown) return [];
    const home = lineOffsets(m, m.place.lat, m.place.lon).filter(x => x.off * MILES < 300).slice(0, 3), g = gmst(m.ut);
    const far = [['Sun', 0], ['Moon', 2], ['Venus', 3], ['Jupiter', 0], ['Saturn', 0]].filter(([p, a]) => a !== 3 && !home.some(h => h.planet === p && h.angle === ANGLE[a])).map(([p, a]) => { const q = equatorial(m.pos[p].lon, m.pos[p].lat, m.ut); return [`${p} ${ANGLE[a]} line`, `Along ${longitude(wrap(q.ra - g + (a === 2 ? 180 : 0)))}`, `${LINE[p][a]}.`]; });
    return fit([...home.map(x => ['At the birthplace', `${x.planet} ${x.angle}`, `${lineText(x)}.`]), ...far], 1048);
  },
  between(natal, now) {
    if (!natal.timeKnown || !now.place) return [];
    const x = lineOffsets(natal, now.place.lat, now.place.lon)[0]; if (!x || x.off * MILES >= 300) return [];
    return [`${now.place.name} lies within 300 miles of the birth line of ${x.planet} ${x.angle}: ${lineText(x)[0].toLowerCase() + lineText(x).slice(1)}.`];
  },
};

// ---------- Human Design ----------
const GATE = `Self-Expression|a drive to make what only this person can make
Direction|a feel for the right direction, waiting for the road
Innovation|brings order out of what is new and chaotic
Answers|answers doubt with a formula, even before proof
Rhythm|a fixed rhythm, and patience for the right moment
Friction|friction that decides who may come close
Leadership|a guide who points toward the future
Contribution|stands behind what truly matters
Focus|concentrates on detail
Behavior|self-love, and staying true to one’s nature
Ideas|full of ideas to share, not always to act on
Caution|speaks by mood, and movingly when the feeling is right
the Listener|the listener who gathers other people’s stories
Power Skills|turns skill and resources to work of real value
Extremes|love of humanity; a rhythm that swings between extremes
Skills|masters a skill by enthusiasm and repetition
Opinions|forms opinions and looks for the logical pattern
Correction|an instinct to correct what does not work
Wanting|sensitive to need, wishing to be close
the Now|fully present in the now
Control|wants control of their own domain
Openness|emotional openness and grace, when the mood allows
Assimilation|puts a private insight into shared words
Rationalization|returns to a question again and again
Innocence|innocence, and a love that is universal
the Trickster|the persuader, who can stretch a truth
Caring|nourishes and protects others
the Game Player|looks for a purpose worth the risk
Perseverance|says yes and stays to the end
Desire|desire that feeds dreams and longing
Leading|leads by the voice, once chosen
Continuity|an instinct for what is worth keeping
Privacy|withdraws to digest experience; private
Power|pure power for work that calls to it
Change|hungry for progress and new experience
Crisis|plunges into untried feeling, and its crises
Friendship|warmth, family and the bargains that hold a group
the Fighter|fights for what has meaning
Provocation|provokes others to find their spirit
Aloneness|will to work, with a need to be alone
Contraction|the pressure of fantasy, wishing for a new experience
Growth|sees a cycle through to its end
Insight|sudden insight that is hard to explain
Alertness|an instinct for patterns and others’ talents
the Gatherer|gathers people and goods, and speaks for the whole
Determination|love of the body; in the right place at the right time
Realization|strains to make sense of confusion until it clicks
Depth|depth, and a fear of inadequacy that drives it
Principles|principles that decide who belongs
Values|keeper of values and responsibility
Shock|shocks people awake; wants to be first
Stillness|stillness to see the whole before a step
Beginnings|the pressure to begin new cycles
Ambition|ambition to rise, in matter and in spirit
Spirit|moods of spirit and abundance
Stimulation|a storyteller who stimulates others
Intuition|clear, quiet intuition in the moment
Vitality|joy in being alive, and in making things better
Sexuality|breaks through defences to bond and create
Acceptance|accepts limitation, from which change grows
Mystery|the pressure to know the unknowable
Detail|organises detail and fact into usable words
Doubt|doubts every pattern in the search for logic
Confusion|a rush of unsorted images seeking resolution`.split('\n').map(l => l.split('|'));
const CHANNEL = Object.fromEntries(`1-8|Inspiration|a creative role model
2-14|The Beat|direction joined to the power to pursue it
3-60|Mutation|energy that starts things and comes and goes
4-63|Logic|a mind looping between question and answer
5-15|Rhythm|a natural flow at one’s own tempo
6-59|Mating|made for intimacy
7-31|The Alpha|leadership, for good or bad
9-52|Concentration|determination, able to sit still
10-20|Awakening|committed to higher principles
10-34|Exploration|follows their own convictions
10-57|Perfected Form|made for survival
11-56|Curiosity|a perpetual searcher and storyteller
12-22|Openness|a social being
13-33|The Prodigal|a witness who retreats, then tells the lesson
16-48|The Wavelength|a talent
17-62|Acceptance|an organiser who turns opinion into clear speech
18-58|Judgement|never satisfied, always improving
19-49|Synthesis|sensitive in relationship
20-34|Charisma|thoughts must become deeds
20-57|The Brainwave|penetrating awareness
21-45|The Money Line|a materialist
23-43|Structuring|an individual mind that finds words for its insights
24-61|Awareness|a thinker
25-51|Initiation|needs to be first
26-44|Surrender|a transmitter who senses the message needed
27-50|Preservation|a natural custodian who cares for others
28-38|Struggle|stubborn, seeking something worth fighting for
29-46|Discovery|succeeds where others fail
30-41|Recognition|focused energy and longing
32-54|Transformation|driven to rise
34-57|Power|a primal, intuitive strength
35-36|Transitoriness|a jack of all trades, eager to taste everything
37-40|Community|a part seeking a whole
39-55|Emoting|moody
42-53|Maturation|balanced development, from beginning to end
47-64|Abstraction|a busy mind mixed with clarity`.split('\n').map(l => l.split('|')).map(([k, ...v]) => [k, v]));
const PROFILE = {"1/3": ["Investigator and Martyr", "builds a foundation, then tests it in real life"], "1/4": ["Investigator and Opportunist", "deep knowledge shared through close relationships"], "2/4": ["Hermit and Opportunist", "natural gifts that friends draw out of solitude"], "2/5": ["Hermit and Heretic", "a talent called out by others, who expect much of it"], "3/5": ["Martyr and Heretic", "wisdom from trial and error, trusted to give solutions"], "3/6": ["Martyr and Role Model", "experiments hard early, then settles into an example"], "4/6": ["Opportunist and Role Model", "relationships, and a long climb to being a trusted model"], "4/1": ["Opportunist and Investigator", "a fixed path lived through a network of friends"], "5/1": ["Heretic and Investigator", "a practical problem-solver with research behind it"], "5/2": ["Heretic and Hermit", "seen by others as a saviour; needs to retreat"], "6/2": ["Role Model and Hermit", "a natural example who matures in phases and needs solitude"], "6/3": ["Role Model and Martyr", "learns the hard way, then leads by example"]};
const AUTHORITY = {"E": ["Emotional", "no truth in the moment; sleep on decisions until the feeling is calm and settled"], "S": ["Sacral", "trust the gut’s immediate yes or no"], "P": ["Splenic", "trust the first quiet instinct; it speaks once and does not repeat itself"], "W": ["Ego", "ask what is truly wanted, and whether the will is there; promises hold only then"], "G": ["Self-projected", "talk it out to a neutral listener and hear the truth in one’s own voice"], "M": ["Mental", "talk with trusted people over time, and mind the surroundings"]};
const DEFINITION = [["None", "shaped by surroundings and company"], ["Single", "self-contained and consistent, works things out alone"], ["Split", "two separate halves that seek a bridge in other people"], ["Triple split", "needs variety, different people and unhurried timing"], ["Quadruple split", "values consistency, routine and patience"]];
const CROSS = `Juxtaposition|Self-Expression|1.4
Right angle|the Sphinx|13.1 2.13 7.2 1.7
Right angle|Explanation|49.43 23.49 4.23 43.4
Right angle|Contagion|30.14 8.30 29.8 14.29
Right angle|the Sleeping Phoenix|55.34 20.55 59.20 34.59
Right angle|Planning|37.9 16.37 40.16 9.40
Right angle|Consciousness|63.5 35.63 64.35 5.64
Right angle|Rulership|22.26 45.22 47.45 26.47
Right angle|Eden|36.11 12.36 6.12 11.6
Right angle|Vessel of Love|25.10 15.25 46.15 10.46
Right angle|Service|17.58 52.17 18.52 58.18
Right angle|Tension|21.38 39.21 48.39 38.48
Right angle|Penetration|51.54 53.51 57.53 54.57
Right angle|Maya|42.61 62.42 32.62 61.32
Right angle|Laws|3.60 56.3 50.56 60.50
Right angle|the Unexpected|27.41 31.27 28.31 41.28
Right angle|the Four Ways|24.19 33.24 44.33 19.44
Left angle|Masks|13.43 7.23
Left angle|Revolution|49.14 4.8
Left angle|Industry|30.34 29.20
Left angle|Spirit|55.9 59.16
Left angle|Migration|37.5 40.35
Left angle|Dominion|63.26 64.45
Left angle|Informing|22.11 47.12
Left angle|the Plane|36.10 6.15
Left angle|Healing|25.58 46.52
Left angle|Upheaval|17.38 18.39
Left angle|Endeavour|21.54 48.53
Left angle|the Clarion|51.61 57.62
Left angle|Limitation|42.60 32.56
Left angle|Wishes|3.41 50.31
Left angle|Alignment|27.19 28.33
Left angle|Incarnation|24.13 44.7
Left angle|Defiance|2.49 1.4
Left angle|Dedication|23.30 43.29
Left angle|Uncertainty|8.55 14.59
Left angle|Duality|20.37 34.40
Left angle|Identification|16.63 9.64
Left angle|Separation|35.22 5.47
Left angle|Confrontation|45.36 26.6
Left angle|Education|12.25 11.46
Left angle|Prevention|15.17 10.18
Left angle|Demands|52.21 58.48
Left angle|Individualism|39.51 38.57
Left angle|Cycles|53.42 54.32
Left angle|Obscuration|62.3 61.50
Left angle|Distraction|56.27 60.28
Left angle|the Alpha|31.24 41.44
Left angle|Refinement|33.2 19.1
Juxtaposition|Listening|13.43
Juxtaposition|Principles|49.14
Juxtaposition|Fates|30.34
Juxtaposition|Moods|55.9
Juxtaposition|Bargains|37.5
Juxtaposition|Doubts|63.26
Juxtaposition|Grace|22.11
Juxtaposition|Crisis|36.10
Juxtaposition|Innocence|25.58
Juxtaposition|Opinions|17.38
Juxtaposition|Control|21.54
Juxtaposition|Shock|51.61
Juxtaposition|Completion|42.60
Juxtaposition|Mutation|3.41
Juxtaposition|Caring|27.19
Juxtaposition|Rationalization|24.13
Juxtaposition|the Driver|2.49
Juxtaposition|Assimilation|23.30
Juxtaposition|Contribution|8.55
Juxtaposition|the Now|20.37
Juxtaposition|Experimentation|16.63
Juxtaposition|Experience|35.22
Juxtaposition|Possession|45.36
Juxtaposition|Articulation|12.25
Juxtaposition|Extremes|15.17
Juxtaposition|Stillness|52.21
Juxtaposition|Provocation|39.51
Juxtaposition|Beginnings|53.42
Juxtaposition|Detail|62.3
Juxtaposition|Stimulation|56.27
Juxtaposition|Influence|31.24
Juxtaposition|Retreat|33.2
Juxtaposition|Interaction|7.23
Juxtaposition|Formulization|4.8
Juxtaposition|Commitment|29.20
Juxtaposition|Strategy|59.16
Juxtaposition|Denial|40.35
Juxtaposition|Confusion|64.45
Juxtaposition|Oppression|47.12
Juxtaposition|Conflict|6.15
Juxtaposition|Serendipity|46.52
Juxtaposition|Correction|18.39
Juxtaposition|Depth|48.53
Juxtaposition|Intuition|57.62
Juxtaposition|Conservation|32.56
Juxtaposition|Values|50.31
Juxtaposition|Risks|28.33
Juxtaposition|Alertness|44.7
Juxtaposition|Insight|43.29
Juxtaposition|Empowering|14.59
Juxtaposition|Power|34.40
Juxtaposition|Focus|9.64
Juxtaposition|Habits|5.47
Juxtaposition|the Trickster|26.6
Juxtaposition|Ideas|11.46
Juxtaposition|Behavior|10.18
Juxtaposition|Vitality|58.48
Juxtaposition|Opposition|38.57
Juxtaposition|Ambition|54.32
Juxtaposition|Thinking|61.50
Juxtaposition|Limitation|60.28
Juxtaposition|Fantasy|41.44
Juxtaposition|Need|19.1`.split('\n');
const crossOf = (() => { const t = {}; CROSS.forEach(l => { const [angle, name, keys] = l.split('|'); keys.split(' ').forEach(k => t[`${angle}.${k}`] = `${angle === 'Juxtaposition' ? angle : angle.replace('a', 'A')} Cross of ${name}`); }); return t; })();
export function bodygraph(m) { // authority, definition and cross from the same gates as humanDesign()
  const h = humanDesign(m), on = new Set(h.on), ch = CHANNELS.filter(([a, b]) => on.has(a) && on.has(b)), sun = lon('Sun', h.designUt), group = {};
  ch.forEach(([, , [a, b]]) => { const x = group[a] ?? a, y = group[b] ?? b; group[a] = group[b] = x; Object.keys(group).forEach(k => { if (group[k] === y) group[k] = x; }); });
  const has = c => c in group, authority = 'ESPWG'.split('').find(has) ?? (ch.length ? 'M' : ''), ps = h.sun.g, ds = gate(sun).g;
  const angle = h.profile === '4/1' ? 'Juxtaposition' : +h.profile[0] > 4 ? 'Left angle' : 'Right angle';
  return { ch, on, authority, islands: new Set(Object.values(group)).size, profile: h.profile, ps, ds, cross: crossOf[`${angle}.${ps}.${ds}`] };
}
const gateRow = (label, g) => [label, `Gate ${g}, ${GATE[g - 1][0]}`, `${cap(GATE[g - 1][1])}.`];
const humandesign = {
  birth: m0 => surely(m0, m => {
    const b = bodygraph(m), a = AUTHORITY[b.authority], d = DEFINITION[b.islands], p = PROFILE[b.profile];
    return fit(lines([a && ['Authority', a[0], `${cap(a[1])}.`], d && ['Definition', d[0], `${cap(d[1])}.`], p && ['Profile', p[0], `${cap(p[1])}.`], b.cross && ['Incarnation cross', b.cross], gateRow('Conscious Sun', b.ps), gateRow('Unconscious Sun', b.ds),
      ...b.ch.map(([x, y]) => ['Channel', `${x}–${y}, ${CHANNEL[`${x}-${y}`][0]}`, `${cap(CHANNEL[`${x}-${y}`][1])}.`])]), 1048);
  }),
  between(natal, now) {
    if (!natal.timeKnown) return [];
    const { on } = bodygraph(natal), sky = new Set(Object.values(now.pos).map(p => gate(p.lon).g));
    const made = CHANNELS.filter(([a, b]) => on.has(a) !== on.has(b) && sky.has(on.has(a) ? b : a)).slice(0, 2);
    return made.map(([a, b]) => { const c = CHANNEL[`${a}-${b}`]; return `Channel ${a}–${b}, ${c[0]}, is completed for today only: ${c[1]}.`; });
  },
};

const RAW = { modern, uranian, maya: mayan, aztec, locational, humandesign };
export const LORE = Object.fromEntries(Object.entries(RAW).map(([id, x]) => [id, { birth: safe(x.birth), between: safe(x.between) }]));
