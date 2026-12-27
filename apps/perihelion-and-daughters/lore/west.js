// The western systems: Babylon, Egypt, the Hellenistic world, Persia and Lilly's London.
// Every text below condenses a source; the sources and rules are named beside each table.
import { mod, wrap, D, PLANETS, SIGNS, RULERS, equatorial, gmst, obliquity, fagan, lon, body, intlDate } from '../core.js';

// Babylon: birth omens of TCL 6, 14 (Uruk); favourable months and days of CCP 3.8.1.A; horoscope Text 10 in Rochberg.
// Each sign has twelve portions, and 2 1/2 days of the Sun make one portion.
// The first portion bears the name of the sign itself, the second that of the next sign.
// The Moon setting its face from the middle toward positive latitude means prosperity and greatness.
// Favourable days are good for carrying out any plan and for a person to achieve any goal.
const HEB = ['Nisan', 'Iyar', 'Sivan', 'Tamuz', 'Av', 'Elul', 'Tishri', 'Heshvan', 'Kislev', 'Tevet', 'Shevat', 'Adar'], BMONTH = ['Nisannu', 'Ayyaru', 'Simanu', 'Du’uzu', 'Abu', 'Elulu', 'Tashritu', 'Arahsamna', 'Kislimu', 'Tebetu', 'Shabatu', 'Addaru'];
const BSIGN = ['Hired Man', 'Stars', 'Great Twins', 'Crab', 'Lion', 'Furrow', 'Scales', 'Scorpion', 'Pabilsag', 'Goat-Fish', 'Great One', 'Tails'];
const RISE = { Moon: 'Bright, good, permanent and long-lasting.', Jupiter: 'Healthy and peaceful; will be wealthy and live long.', Venus: 'Restful and outstanding; prayers accepted wherever they go; long days.', Mercury: 'Valiant and pre-eminent, with great strength.', Mars: 'Ambiguous, and quickly becomes querulous.', Saturn: 'Dark, disturbed, sick and constrained.' };
const SET = { 'Jupiter Venus': 'This person will prosper, and will leave a marriage or make a new one.', 'Jupiter Mercury': 'This person will prosper; their heir will die.', 'Jupiter Saturn': 'This person will prosper; their adversary will die.', 'Jupiter Mars': 'This person will prosper and see the downfall of an adversary.', 'Venus Jupiter': 'In marriage, the partner will be the stronger.', 'Venus Mars': 'Will defeat an adversary.', 'Mars Jupiter': 'Will be defeated by the hands of an adversary.', 'Venus Saturn': 'The heir of this person will die.' };
const PART = { 0: 'Death of their family.', 1: 'Death in battle.', 2: 'Death in captivity.', 3: 'Death at sea, or a lengthening of days.', 4: 'Will live long and become rich, or defeat an adversary.', 5: 'Wealth, and grief.', 6: 'Good days; will die at 40 years.', 7: 'Death by grief, or death by their fate.', 8: 'Death at sea.', 9: 'Will become poor, or will fall ill with rapadu disease and die.', 10: 'At 40 years, dependents to raise; or death in water.', 11: 'Will die at 40 years, or long days.' };
const ECLIPSE = 'Dim, disturbed, not bright.';
const GOODMONTH = [1, 2, 4, 7, 10, 11], FAVDAYS = [[1, -4, -6, 8, 10, 11, 14, 16, -23], [2, 6, 8, 10, 12, 15, 16, 18, 20, 22, 24, 26, 28, 29, 30], [3, 5, 9, 11, 12, 13, 15, 16, 22, 24, 27, 30], [3, 7, 11, 13, 17, 19, 21, 22, 26, 27, 28, 29], [1, 2, -6, 10, 12, 15, 16], [1, 2, 3, 5, 7, 9, 11, 14, 15, 17, 19, 22, 27, 29], [1, 4, 6, 7, -8, 9, 11, -13, 14, 17, 19, 21, 22, 23, 26, 28, 29], [2, 6, 7, 9, 11, 13, 15, 17, 19, 20, 22, 24, 26, 28, 30], [1, 5, 9, 11, 13, 16, 18, 21, 23, 25, 29, 30], [7, -11, 13, 14, -17, 21, 22, 23, -24, 25, 26, -27, 28, 29], [1, 7, -10, 11, 14, 17, 19, 21, 22, 23, 25, 26, 28, -29], [1, 2, 4, 5, 6, 8, 9, 12, 13, 14, 15, 16, 20, 22, 24, 25, 27, 30]]; // a minus sign marks a half-favourable day
const MONTHWORK = { 'taking up an office': [0, 1, 2, 6, 10, 11], 'planting a grove': [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], 'cleaning your clothes': [0, 1, 2, 4, 6, 7, 10, 11], 'laying a hearth': [0, 1, 5, 6, 7, 10, 11], 'giving bread': [0, 1, 2, 6, 10, 11], 'renewing a garden': [0, 1, 2, 3, 5, 7, 8, 10, 11] };

// Egypt: the day calendar of Papyrus Sallier IV (Chabas), which breaks off in Pashons; rising decans from Hephaistio I.1.
// Do no work on the five days outside the year, and abstain from everything.
// Hephaistio describes those who have each decan rising.
const CIVIL = ['Thoth', 'Paophi', 'Hathyr', 'Choiak', 'Tybi', 'Mechir', 'Phamenoth', 'Pharmuthi', 'Pachons', 'Payni', 'Epiphi', 'Mesore'], BORN = ['Osiris', 'Horus the Elder', 'Set', 'Isis', 'Nephthys'], EPIT = 'Do no work on the five days outside the year, and abstain from everything.';
const SEE = 'Whatever you see on this day will be lucky.';
const DAYS = [
  { 19: 'A feast in heaven and on earth; the gods took a contented heart.', 20: 'Do no work. Kill no ox and receive no stranger.', 22: 'Call on the names of the gods and goddesses. Eat no fish and light no oil.', 23: 'Put no incense on the fire. Kill no cattle, goats or ducks, eat no goose, and do not listen to joyful songs. Whoever is born on this day does not live.', 24: 'Ra sails with the wind from his setting to his rising. Whoever is born on this day dies honoured by the people of Memphis. Make offerings in the name of Ptah.', 25: 'Do not leave your house in the evening. The companions of Set killed cattle of every kind on this day. Make offerings in the name of Osiris.', 26: 'Do nothing at all: on this day Horus fought Set. Make offerings in the names of Osiris and Thoth.', 27: 'A day of both Horus and Set. Make offerings in their names.', 28: SEE, 29: 'A day of burning fire. Carry no light in your hand and do not go out at night.', 30: 'House of Ra, house of Osiris, house of Horus.' },
  { 1: 'The great gods rejoice; the heart of Ra was satisfied on this day.', 3: SEE, 4: 'Do not leave your house on any side. Whoever is born on this day is killed by contagion that same day.', 5: 'Do not leave your house on any side. Whoever is born on this day dies making love.', 6: 'A feast of Ra in heaven. The gods are at peace and their households are happy. Whoever is born on this day dies of drunkenness.', 7: 'Do nothing at all; Ra is harmful on this day. Whoever is born on this day will die on the stone.', 8: SEE, 9: 'The gods give themselves to joy; the enemy of Ra has fallen. Whoever is born on this day will die of old age.', 12: 'The rebel against his lord began his march of destruction and followed Set. Whatever you do on this day, loss will come of it.', 13: 'Look at anything you like; it will be good. Do not eat the plant called kennousch.', 14: 'On this day Horus took the crown. Make the offering for the spirits of your ancestors.', 15: 'Do not leave your house in the evening. The serpent goes out then and evils follow it; whoever sees it loses an eye at once.', 16: 'A feast of Osiris at Abydos. Whatever you see on this day will be lucky.', 17: 'Your words are heard by the gods of your town.', 18: 'Do nothing at all on this day.', 22: 'Bathe in no water on this day. Whoever sails on the river will be torn to pieces by the tongue of the crocodile.', 23: 'Whoever is born on this day is killed by a crocodile.', 24: 'Do not go out in any wind at sunset.', 25: 'Do not go out on any side. Whoever meets the gods in the form of a bull on this day will die that day.', 26: 'Draw the plan of a house. Do not touch stone, and begin no work.', 27: 'Do not go out, and apply yourself to no work at sunset. Whoever is born on this day will die by a serpent.', 28: SEE, 29: 'Whoever is born on this day dies honoured by their fellow citizens.', 30: 'A feast of Nun; the gods of the earth are at peace. House of Ra, house of Osiris, house of Horus.' },
  { 1: 'A feast in heaven; Hathor is honoured by Ra.', 4: 'The earth trembles before Nun. Whoever sails on this day has ruin in their house.', 5: 'Light no fire in your house, and do not look toward the fire.', 6: 'The heart of the son of Isis is satisfied, and all the earth is in feast.', 7: SEE, 8: 'Do no work on this day with your head uncovered.', 9: 'Do not go out, and let no light fall on you at sunset.', 10: 'Great joy in heaven; the crew of the divine boat is at rest.', 11: SEE, 14: 'Do not go out on any side. Whoever is born on this day dies of wounds.', 16: 'Isis and Nephthys weep aloud for Osiris. Do not listen to joyful songs.', 19: 'Whirlwinds form in the sky. Do not sail on the river, and do not go out at all.', 20: 'Baris goes out in power. Whoever is born on this day will die of the yearly contagion.', 23: 'Nun goes out, and the river is not high. Whoever is born on this day will die on the river.', 24: 'Isis and Nephthys go out rejoicing, for they see Osiris in triumph.', 25: SEE, 27: 'Horus and Set make a truce; peace is given to the world.', 28: 'The gods are joyful, and Osiris is consoled.', 29: 'Horus receives the white crown and Set the red; the hearts of all the gods are calmed.', 30: SEE },
  { 2: 'Look at anything you like. All the gods and goddesses are in feast.', 3: 'Do nothing at all on this day, when the ears of Osiris were stopped. Whoever is born on this day will die of their ears.', 4: 'Offer incense at the door of the temple and sacred bread in your house.', 5: 'The father of the gods is in high feast.', 6: 'Do not go out while the boat of millions of years is being set in place.', 7: SEE, 8: SEE, 9: 'Thoth and the gods struck Set in his fortress, and there was furious slaughter.', 10: 'Whoever is born on this day dies with bread in hand and beer in the mouth.', 11: 'A feast of Osiris at Abydos.', 12: 'Do not go out on any side. Make offerings in your house.', 13: 'The white crown goes out in triumph. Make a feast in your house.', 14: 'The affairs of Neith are put in order. Quiet.', 15: 'Do not go out at night on any side.', 17: 'Do not go out for as long as this day lasts.', 19: 'Taste neither dates nor beer on this day.', 20: 'Do not go out on any side, and light no oil. The author of the massacre was found and put to death. Whoever is born on this day dies blind.', 21: 'The great gods come to give life to the august spirit.', 22: 'Do not leave your house for as long as this day lasts.', 23: 'Whatever you see on this day will be lucky. By night those who rise to heaven strike and infest; whoever looks at them goes blind at once.', 26: 'All the gods who follow Horus are in feast. There was weeping in the whole earth.', 27: 'Look at anything you like at sunrise. Do not go out at night.', 28: 'Eat no dish of fish.', 29: 'Eat nothing that lives in the water.', 30: 'Whatever you see on this day will be lucky. House of Ra, house of Osiris, house of Horus.' },
  { 1: 'To eat in the fields with fruit in both hands is very good.', 2: 'Make a feast in your house.', 4: 'Look at everything; it will be lucky. Whoever is born on this day will live long and die the oldest of all their house.', 5: 'A day of great fire: Sekhet was in her fury.', 6: SEE, 7: 'Whatever you see on this day will be lucky. Keep the flame in your house burning.', 8: 'Look at everything with your own eye; the gods answer.', 9: 'The gods are joyful. Set out the bread of offering.', 10: 'Do not burn the plant menh on this day, when fire broke out by itself.', 11: 'Go near no flame on this day. Whoever does is unwell for the rest of their life.', 12: 'Do not look at a rat, and do not go near one in your house.', 14: 'Isis and Nephthys weep for Osiris. Do not listen to joyful songs.', 15: SEE, 17: 'Bathe in no water on this day. The earth was in darkness, and many deadly germs get into clothing.', 18: 'A feast in Ru-Sat; the gods of Abydos go out.', 19: 'There are storms in the sky. The yearly contagion mixes with them and gets into clothing.', 20: 'Do nothing at all, and take care not to walk abroad at sunset. Those who came into the world were carried off as darkness fell.', 21: 'Make an offering to those who follow the gods.', 22: 'Whatever you see on this day will be lucky. Whoever is born on this day will die after a long life, in wealth.', 24: 'Eat no fruit on this day.', 26: 'Do not leave your house at sunset. There will be much to suffer.', 28: 'The earth is in feast. Make a day of feast in your house.', 29: 'The hearts of the gods are happy. Look at everything; it will be lucky.', 30: 'Do not turn your back on the fields. House of Ra, house of Osiris, house of Horus.' },
  { 1: 'The gods are in feast for the raising of the sky, and the whole world with them.', 2: 'On this day the gods took courage again. The world is in feast.', 3: 'Do not go out on any side. Set and his companions came to stop the voyage of Shu.', 4: 'Give your heart to the god of your town, make the offering to your ancestors, and take more care over your duties to them.', 5: SEE, 6: 'Do no work on this day.', 7: 'Make the offering for the dead in your house, and a feast for the gods; it will be well received.', 9: 'The gods are favourable in all things on this day.', 11: 'Sebak goes out. Whoever performs the rite sees his beauty at once.', 12: SEE, 13: 'Do not go out on any side. The Eye of Sekhet turned terrible on this day and infested the fields.', 14: 'Do not go out at sunrise. On this day Sebak was struck by Set at the prow of the great boat.', 15: 'The gods come out of heaven with the sign of life at nose and eyes, because of the infection of these days.', 18: 'The seven plagues of the fields go out.', 19: 'Do not think of setting out by boat.', 22: SEE, 23: SEE, 24: 'Do not sail down the river. Whoever goes near the river on this day does not live.', 25: SEE, 28: 'Osiris is triumphant and rejoices in his feast.', 29: 'Set prepares a furious, lasting and deadly combat. Look at nothing on this day at sunset.', 30: 'Speak to no one on this day in a loud voice. House of Ra, house of Osiris, house of Horus.' },
  { 1: SEE, 2: SEE, 3: SEE, 4: 'The voice of Tum in heaven and on earth announces great disasters.', 5: 'Neith goes out by night. Do not go out in the fourth or fifth hour of the night.', 6: 'Osiris rejoices; Anubis goes out and welcomes all people.', 7: 'Do not leave your house at sunset.', 8: 'Look at everything; it will be lucky. On this day the gods were given their freedom.', 10: 'There were very great fires on this day. Do not go astray in arguments.', 11: 'The dead take comfort in the underworld. The one called Khepu-Ami-To goes about spreading terror.', 12: SEE, 13: SEE, 14: 'Do not go out on any side.', 15: 'Do no work on this day.', 16: 'A day for following every secret way in the Treasury. Taste nothing.', 17: 'Do not go out at night.', 18: 'A feast of Nun. Make a feast in your house.', 19: 'Nun is born on the lucky winds. Do not leave your house on any side.', 20: 'Do not go out, and do not go near the light of the sun.', 21: SEE, 22: 'Give yourself no cause for remorse by speaking the name of the serpent.', 23: 'A feast of Horus. To perfume his emblems is very good.', 24: 'Do not go out on any side.', 25: 'Do no work on this day. It was a day of combat by Set.', 27: 'Do no work on this day.', 28: 'A feast of Osiris at Abydos. Stand before him.', 29: SEE, 30: 'House of Ra, house of Osiris, house of Horus.' },
  { 1: 'A great feast in heaven and on earth.', 3: 'Do nothing at all on this day.', 4: 'Look at everything; it will be lucky. All the gods are at peace.', 5: 'Look at everything and at every animal.', 6: SEE, 7: 'Apply yourself to burning incense and sweet perfume.', 8: 'The Eye of Horus is in its place, satisfied in all it asks.', 9: 'Do not go out of doors at night.', 10: 'Do not go out on any side.', 11: 'Do not watch the fields being tilled.', 12: 'Do not look at a ploughman anywhere, and do not argue in front of his neighbour.', 13: 'Do not go out on any side.', 14: 'Do not be proud on this day.', 15: 'A day of feast on the eastern horizon. Go before the servants of the gods in their temples.', 16: 'Khepra goes out to hear the words of the gods. All the earth is in feast.', 18: 'Bathe in no water on this day.', 19: 'The Eye of Ra keeps a feast on this day.', 20: 'Do no work on this day. The impious were driven back; whoever passes before them with a bull dies for ever.', 21: 'Do not go out on any side. Whoever is born on this day lives and dies the same day.', 22: 'A day when iniquity was struck down among the children of rebellion.', 23: 'A day to gather at Abydos and put offerings and incense on the fire for the gods.', 24: 'Do not speak the name of Set aloud. Whoever speaks it, except at night, has quarrels in the house for ever.', 25: 'Eat nothing that comes from the water.', 26: SEE, 27: 'Do not leave your house at sunset or at sunrise. A deadly form of Sekhet haunts those who do not keep to their homes.', 28: SEE, 29: 'The gods make their faces calm and adore Osiris.', 30: 'House of Ra, house of Osiris, house of Horus.' },
  { 1: 'A feast of Horus son of Isis and the gods who follow him.', 3: SEE, 4: 'Do not go out on any side.', 5: 'Whoever leaves the house on this day, infection invades them and they die.', 6: 'The gods come to Heliopolis in joy. Whatever you see on this day will be lucky.', 8: SEE, 9: SEE }
];
const DECAN = [
  'Marries badly in youth but well in later life, and comes to a fine end. The chest is thin and the shins lean.',
  'Raised in wealth, though with some hardship in youth; prudent and educated, and set over many. Large eyes, quick to anger, of even height.',
  'Loses the parents by death, and their goods come to nothing. Hardship and much time abroad; grieved over marriage, with dependents to raise only late in life. Fair, pale, and of a comely height.',
  'Cheerful, with many friends and a pleasant life, yet hard-working; great good fortune comes. The head, eyes and lips are large.',
  'Rich, fit for office, quick-witted and well married; thought worthy of trusts and deposits. A broad face and chest.',
  'Born of great parents, but is parted from them, manages their goods badly, goes abroad, meets shipwreck, is talked about shamefully, and falls from a place of honour; some die before their time. Handsome, of middle height, slender.',
  'Quick-witted and educated; fond of good cheer, amorous, unsettled in marriage, a hater of wickedness, vexed by small things. Studies the heavens. Tall, curly-haired.',
  'Raised in wealth; loses the parents by death and lessens their goods; unsettled in youth, then more brilliant than they were through own earnings; honoured in temples. Handsome in face.',
  'Hardship in youth; parted from the parents, and lessens their goods; lives mostly abroad, speaks bitterly over losses, and is blamed in love. Thin face, small eyes, boastful.',
  'Good, quiet, and believed in what they say; many cares and many friends; gains much by ingenuity and outdoes enemies. Is blamed in love, and buries a partner in youth. Tall, with fine curling hair.',
  'Raised in wealth; sees the deaths of brothers; a public figure, praised by crowds and trusted with laws; unsettled in marriage, grieved by children. Small and dark. Cheers people in word, not at all in deed.',
  'Prudent, raised humbly, fond of friends; loses the parents by death and lessens the inheritance; hardship in youth, blame in love, a soldier’s life and a wound from iron, but good at the last. Sleek and fair, with a big belly; pains in the inner parts.',
  'Escorted and listened to by crowds; sharp, and not one to be despised. Does good to those below them and shelters many, but is blamed over love. Tall, ruddy, large-eyed; pain in the foot.',
  'A ruler, kingly, with many under them; finds gold, and has an inspired judgement. Tall and broad-chested, tawny, pleasant in talk. Pain in the nerves, and a sudden death.',
  'Prudent, educated, with many friends; meets bodily harm, trials before kings and the plots of the powerful, outlasts them, and becomes master of property. Injured in the limbs. Red-faced.',
  'Good, fond of laughter, with many friends; lives in luxury and stays with no one partner; their own fortune looks after them. Often ill, but finds medical help. Bold in spirit, handsome, snub-nosed.',
  'Prudent, quick-witted, educated, sharp and gracious; earns their own and thinks little of inheritance. Good with letters, a good voice, a great name.',
  'Rich and educated, temperate, just and pious; minds their own business, gives freely and succeeds. Grieved through marriage and children. Never lacks bread, but lives a short time and dies by iron.',
  'Parted from the parents; losses and griefs; leaves home, lives among foreigners, and after many labours returns and does better, and sees those who depend on them prosper. A wound to the head, burns to hand and foot, and a fall from a height.',
  'Brilliant, rich, fit for office; travels in hope of royal gifts and honours, and finds a good partner. Dark in face, with thin hair.',
  'Hard but dignified, rich in spirit, with many friends; busy in public affairs and known in many places; unsettled in marriage; brings up an adopted child. Fair in face, with a blemish of the eyes and pain in the nerves.',
  'Quick-witted, educated and just; parted from the parents, meets losses, changes places, becomes master of property, and gives much away. A wound to the head. Lovely in stature, with large eyes and broad shoulders.',
  'Great, rich, educated, sweet in speech and temperate; gains much alone and is known to many. Takes up arts, music and wrestling. If Mars looks on, cuts, burns and spasms. Of middle height, handsome.',
  'Losses, uneven fortune, time abroad, illness of the body and a restless mind; meets the plots of enemies, unsettled in love. After youth gains much and rules places. Small, dark and greedy. Is plotted against, and dies by poison.',
  'Shortage and waste: like the archer, lets go and takes up, and meets jealousy. Sees the deaths of relatives; comes into danger and is saved by the gods. Feeds many out of goodness and lives near the great. Very handsome, with a long nose.',
  'Parted from the parents; hardship, poverty and time abroad, with a restless mind; loved by the partner, but undergoes cutting and loss of blood. Better off with age. Works in gold, silver or money. Pale, broad-browed.',
  'Of great parents; sharp, educated and public; near kings, and in charge of their orders. Tall, lovely in face, with the left eye clouded; bold in spirit.',
  'Prudent, deep, educated, good, outspoken, and masters enemies; endangered by their own people but saved, with many losses in youth, and unsettled in marriage. Tall and broad-chested.',
  'Loses the parents by death and lessens their goods; losses and time abroad; moves among great people, changeable, slandered over love affairs. Tall and handsome, but ill-natured, hot and wicked.',
  'Of great and noble parents and trusted with much; educated, sharp, with many friends, a hater of wickedness, licentious, easily changed, unsettled in marriage. Gains much. Pale. Lives only a short time.',
  'Great, rich, educated, with many friends; outspoken, a hater of wickedness and a just judge, to whom many run for justice. Sees the deaths of children.',
  'Bodily suffering, accusations, slander, danger to the head, loss of money, fires, shipwrecks and unsettled love in youth; later at rest, having gained much. Dark, and not very tall.',
  'Great, and a ruler whom all obey, if good stars look on and no bad one is present. Tawny, and not very tall.',
  'Great, with crowds under them; monotonous, but good to those below. Knows grief, and danger to the neck; after an uneven start has good times and is loved by the partner. Tall, handsome, broad-shouldered.',
  'Raised in wealth; parted from the parents, whose goods are lessened, but earns much alone. A merchant, humane, educated, learned in heavenly things; trusts and is trusted, is robbed by friends and plotted against by the partner, and has many enemies.',
  'Charming, with many friends and a love of luxury; harm to the body, and sees the deaths of family and of the partner. Lives by rivers and the sea, and wears down the parents’ goods. Eyes like a cat.'
];

// Hellenistic: Vettius Valens I.2 (signs), I.3 (terms), I.21 (pairs), IV.11 and 17–24 (years); Ptolemy III.18 (mind).
// Divide the year of life by 12 and count the remainder in signs from giver to receiver.
// If the count from the Sun, Moon or Ascendant ends in an empty sign, they hand over to its ruler.
// Mercury governs the rational part of the mind, the Moon the sensitive part.
// Dominion comes by triplicity, house, exaltation, terms, and phase or configuration.
const SIGN = [
  'Brilliant, distinguished, wealthy and just; authoritarian, hard on offenders, boastful, haughty, inflated, intimidating, restless and quick to change.',
  'Noble, energetic, hard-working and good at keeping things; fond of pleasure and music, and generous.',
  'Scholars, poets and lovers of music, and trusted with the affairs of others.',
  'Ambitious, popular, theatrical and cheerful, but easily downcast; unsteady of mind, says one thing and thinks another, and becomes a wanderer.',
  'Distinguished, noble, steady and just; independent, a hater of evil and flattery, a giver of help, puffed up with lofty thoughts.',
  'Noble, modest, religious and burdened with care; a trusted steward of others’ goods. Spends freely when young and does better later.',
  'Noble and just, but malicious and covetous of others’ goods; average in fortune, losing what they first had, with ups and downs.',
  'Tricky, base and incorrigible: a thief, burglar, traitor, perjurer and murderer, a destroyer of property and an accomplice in poisonings, who covets others’ property and hates their own family.',
  'Noble, just, great-hearted and generous; loves family and friends, loses much and gains it back, and acts mysteriously.',
  'Bad and warped, pretending goodness and sincerity; hard-working, careworn, sleepless, fond of jokes; a plotter of great deeds, prone to unfortunate mistakes, fickle, criminal, lying, shameful, always criticizing.',
  'Malicious, incorrigible, self-willed, deceitful, tricky, misanthropic, godless, envious and petty; hides everything, hates their own family, betrays reputations and the truth; now and then generous.',
  'Unsteady, unreliable, sexy, thievish and shameless, but popular; changes from bad fortune to good.'
];
const TERM = [ // [end degree, character]
  [[6, 'temperate, robust and beneficent'], [12, 'cheerful, clever, radiant and handsome'], [20, 'changeable, clever, idle and stormy'], [25, 'baneful, fiery, unsteady, rash and wicked'], [30, 'cold, malicious and injured']],
  [[8, 'downward-trending, with many dependents, and convicted'], [14, 'intelligent and sensible, but criminal and sinister, with few dependents; a fatal term'], [22, 'great-hearted, bold, lucky, magnanimous and modest'], [27, 'a vagabond, censorious, theatrical, gloomy and hard-working'], [30, 'tyrannical, fiery, harsh, murderous and destructive; a looter of temples and a well-known criminal; short-lived']],
  [[6, 'temperate, intelligent, versatile, skilled, active and poetic'], [12, 'competitive, temperate and beneficent'], [17, 'artistic, poetic, popular and cheerful; loves plays and wins contests'], [24, 'much burdened, without brothers and with few dependents; a wanderer with a good income, inquisitive, destructive and bloody'], [30, 'temperate, intellectual, of wide knowledge, an arranger of great matters']],
  [[7, 'uneven, contradictory in wishes, manic, poor, destructive and in the end base'], [13, 'censorious, changeable, skilled, popular and promiscuous'], [19, 'precise, a robber, a tax gatherer, a leader in public matters, rich'], [26, 'imperious, glorious, great-hearted, temperate and entirely noble'], [30, 'poor in property, and in the end quite needy']],
  [[6, 'experienced, commanding, active and eminent, with no mean traits'], [11, 'very temperate, yielding, talented and fond of luxury'], [18, 'experienced, fearful, narrow, naturally clever, religious, a searcher of secret lore'], [24, 'popular, scholarly, intelligent, a guide; fond of plays; long-lived'], [30, 'very base and monstrous, destructive, injured, torpid, censured and unlucky']],
  [[7, 'most intelligent, noble, an organizer of great affairs, but open to criticism and unlucky in love'], [17, 'censured, wronging their marriage and suffering for it; lucky in the theatre'], [21, 'proper, upright and trusted, reclusive but not ignorant'], [28, 'harsh, public, a demagogue, night prowler, counterfeiter and imposter; these degrees bring assault, chains, mutilation, tortures and imprisonment'], [30, 'monstrous, chilled, destructive, deluded and short-lived']],
  [[6, 'lofty and effective if born by day, disturbed if by night; destructive'], [11, 'businesslike, a maker and trader, just and intelligent'], [19, 'unlucky: a cheerless hoarder of wealth, sordid in living, blind to beauty, censorious'], [26, 'a lover of beauty and crafts, mild and slow, making progress without effort'], [30, 'a leader, spirited, steady, successful and great-hearted, but not lucky with brothers']],
  [[7, 'easily upset, unsteady, quick to anger, outspoken, arrogant and uneven in fortune'], [11, 'lucky in marriage, pious, loved by everyone, living graciously'], [19, 'competitive and prize-winning, bitter and contentious in words; plans mischief, above all against those who do evil'], [24, 'talented, lucky and beneficent, a lover of men and gods'], [30, 'very punishing, a poisoner, melancholic, a hater of relatives, with secret wounds; curses fate, is hated by gods and men, resists superiors and is despised by inferiors']],
  [[12, 'active, dabbling in every craft and skill, yet poor'], [17, 'temperate, prominent, pious, and honoured by crowds and rulers'], [21, 'verbal, subtle, active, philosophical and fond of learning'], [26, 'baneful, cold and harmful; base and completely unlucky'], [30, 'hot, rash, violent, shameless, destructive and restless in all things']],
  [[7, 'theatrical, lying, seducing, covetous and of no reputation; talented and wealthy, but not of high rank'], [14, 'passing through glory and infamy, wealth and poverty, generosity and public ridicule'], [22, 'profligate, lecherous, thoughtless, censured, downward-trending, not steady in marriage, and not dying well'], [26, 'severe, cheerless, bloody, destructive, pitiless and malicious; unlucky with children and brothers; slow to act, but tricky'], [30, 'lofty and dictatorial, destructive of their own relatives, wandering, solitary and quarrelsome to the end']],
  [[7, 'intelligent, learned in law and exact; miserly, imperious, petty and careworn; a lover of education'], [13, 'pious and loving, wealthy without effort, helped by sudden good fortune'], [20, 'lucky but petty, a misanthropic stay-at-home, careless of reputation and obscure'], [25, 'diseased, above all in the internal organs; wicked, intractable and incapable, yet ready for evil deeds; troubled by lawsuits'], [30, 'enfeebled in the internal organs, with dropsy and fits; poor and envious, with few brothers or dependents, and unlucky in their end']],
  [[12, 'cheery, luxurious and loving, with a friendly greeting, making progress without effort'], [16, 'literary, learned, and victorious over everyone in words'], [19, 'bountiful, charitable, pious and temperate, with many friends'], [28, 'active, a bold guide, successful in mystic lore; plunders, then gives back; not dying a natural death'], [30, 'enfeebled, subject to fits, and entirely unlucky']]
];
const MODE = ['eager for public and turbulent affairs and for distinction; ingenious, acute, inquisitive and inventive', 'just, uncompromising, constant, prudent and industrious, but mindful of injuries, contentious, seditious and avaricious', 'variable, unsteady, inclined to duplicity, amorous and wily; fond of music, careless, full of expedients and prone to regret']; // moving, fixed, double-bodied
const MIND = { // [well placed, badly placed]
  Saturn: ['strong and profound in opinion, austere, singular, laborious and hostile to crime, but imperious, avaricious, violent and envious', 'mean, timid, malignant, slanderous, solitary, complaining, shameless, treacherous to friends and family, unable to enjoy anything, careless of the body'],
  Jupiter: ['generous, gracious, joyous, courteous, just, compassionate and fond of learning', 'wasteful, bigoted, timid, arrogant, foolish, careless and indifferent, though with a likeness of better qualities'],
  Mars: ['noble, daring, acute, self-confident and able in government, but imperious, quick to anger, careless, obstinate, contemptuous and tyrannical', 'cruel, mischievous, bloodthirsty, extravagant, headlong, drunken, grasping, pitiless, restless, familiar with crime and hostile to family'],
  Venus: ['kind, witty, gay, jealous, fond of dancing and the arts, modest, affectionate, refined and easily reconciled', 'dull, amorous, timid, without discrimination, sordid, faulty, obscure and ignominious'],
  Mercury: ['prudent, clever, inventive, logical, studious of nature, good at argument and exact in conjecture', 'busy in everything, forgetful, frivolous, foolish, untruthful, careless, inconstant, insatiable, avaricious and unjust'],
  'Saturn Jupiter': ['respectful, well-meaning, ready to help, judicious, frugal, mild, patient and philosophical', 'outrageous, incapable of learning, superstitious, suspicious, friendless, cunning, faithless, foolishly wicked, hypocritical, idle, useless, morose, over-cautious and dull'],
  'Saturn Mars': ['reckless, boastful, pitiless, fierce, deceitful, vindictive, tyrannical, grasping and unjust; bold, inflexible, able in office and mostly successful', 'a plunderer, robber, adulterer, perjurer and assassin, without religion or common affection; mischievous, treacherous, bloodthirsty and thoroughly depraved'],
  'Saturn Venus': ['fond of governing, solitary, reserved, indifferent to beauty, envious, austere, unsociable and fanatical, but studious of wisdom, faithful in friendship and circumspect', 'licentious, obscene, careless, treacherous to women, quarrelsome, sordid, a hater of elegance, slanderous, drunken, superstitious, adulterous and impious, stopping at nothing'],
  'Saturn Mercury': ['inquisitive, talkative, studious of law and medicine, accurate, watchful and fond of work, but an imposter, improvident, cunning and petulant', 'frivolous, vindictive, alienated from family, joyless, treacherous, pitiless and thievish; a night-wanderer, sorcerer, forger and cheat, unsuccessful and quickly reduced to adversity'],
  'Jupiter Mars': ['rough, warlike, dictatorial, impetuous, daring, contentious, imperious and quick to anger; generous, ambitious, judicious and fortunate', 'mischievous, reckless, cruel, seditious, quarrelsome, slanderous, arrogant, grasping, faithless, unsteady and senseless; a prodigal and trifler'],
  'Jupiter Venus': ['joyous, sincere, compassionate, religious and discreet; loves elegance, the arts and music', 'luxurious, soft, lascivious, mean, slanderous, adulterous, dissolute, dull, wasteful and vain of dress, yet faithful, harmless, pleasant, cheerful and open-handed to misfortune'],
  'Jupiter Mercury': ['fit for much business, fond of learning and mathematics, poetic, acute, temperate and wise in counsel', 'frivolous, contemptible, credulous, senseless, fanatical, stupid, arrogant, vacillating, a pretender to wisdom; yet some are learned, with strong memories'],
  'Mars Venus': ['cheerful, friendly, playful and frank; loves songs, dancing and the arts; amorous and lustful, brave and discreet, but quick to anger, extravagant and jealous', 'overbearing, lascivious, sordid, adulterous, mischievous, a liar and cheat even of family; impetuous, treacherous, faithless, fickle, weak in mind, wasteful and shameless'],
  'Mars Mercury': ['skilful in command, active, inventive, eloquent and quick-witted, but obstinate, deceitful, inconstant, artful, hypocritical, treacherous and fond of strife', 'prodigal yet avaricious, cruel, bold, vacillating; a liar, thief, perjurer, imposter, robber, housebreaker, forger, sorcerer and assassin, familiar with crime'],
  'Venus Mercury': ['a lover of the arts, philosophical, poetic, polite, joyous, quick in learning, agreeable in speech and sincere', 'oppressive, evil-tongued, unsteady, malevolent, fraudulent, a liar, faithless, crafty, discourteous, a debaucher, dissolute and infamous, yet striving after everything']
};
const NODES = 'The Moon near her node makes it more acute, practical and active.', BENDS = 'The Moon at the limit of her latitude makes it more various and more versatile.';
const PAIR = {
  'Saturn Jupiter': 'Masters of land, guardians, and managers of others’ property.',
  'Saturn Mars': 'Reversals and ruin; family quarrels, hatred, treachery, plots and lawsuits. If better placed, distinguished and noble, but unsteady in happiness and prone to unexpected dangers.',
  'Saturn Mercury': 'Slandered, sued, in debt; yet never without resources: experienced, curious, a far-seeing scholar with much on the conscience.',
  'Saturn Venus': 'Helped by ties and marriage, but only for a time; then abuse, divorce, inconstancy, death, harm and lawsuits.',
  'Saturn Moon': 'Money, estates, gifts from the great and profits from the dead, but unsteady in possessions, with separations, hatred and grief in love. Bodily suffering, sudden fits, pains of the nerves, and the deaths of important people.',
  'Saturn Sun': 'Possessions and friendships given and taken away; secret enmities, plots and threats from the great; hated to the end, but self-controlled, and outlives most enemies.',
  'Jupiter Sun': 'Distinguished, vigorous, wealthy, honoured by the crowd and given to show; at times uncertain, met with hostility, a pretender to truth.',
  'Jupiter Moon': 'Trusted and thought worthy of gifts; helped by women and by the distinguished; finds treasures.',
  'Jupiter Mars': 'Glorious and showy, a friend of the great, but uncertain in livelihood and habits, tossing possessions away.',
  'Jupiter Venus': 'Rank, gifts and honours, with ups and downs in marriage and children.',
  'Jupiter Mercury': 'A manager in posts of trust, respected in education and easy to approach.',
  'Venus Sun': 'Successful in enterprises and good at bringing people together, but not without grief in marriage.',
  'Venus Moon': 'Good for rank and beginning business; unsteady in friendship and marriage, with rivalry, hostility, ill-treatment from relatives and friends, fleeting possessions and mental anguish.',
  'Venus Mars': 'Unsteady and weak of mind; rivalry and murder. Many friends, but shameless, fickle, malicious, a plotter of murder by poison, equally prone to sex with men or women, and slandered; a spendthrift, eager for many things. Wronged by women, and through them suffers crises, upsets and debts.',
  'Venus Mercury': 'Sociable, gracious and fond of pleasure; attentive to education and good sense; unsteady, and changeable in love.',
  'Mercury Sun': 'Adaptable, self-controlled, sensible, learned, with many friends; a braggart, noble in reversals but ineffective, with ups and downs.',
  'Mercury Moon': 'Resourceful, experienced and inquisitive, good in speech, but very changeable and not persevering; noble in adversity.',
  'Mercury Mars': 'Hostility, lawsuits, reversals, malice and betrayals. Some are athletic, commanding and inquisitive; they turn to forgery, theft and looting, and fall into debt and infamy. If afflicted, accusations, imprisonment and loss of goods.',
  'Sun Moon': 'Successful in business, with associations among the great; the good does not last.'
};
const YEAR = { // giver, receiver
  'Sun Saturn': 'a bad year of setbacks and hostility, disease and eye trouble, and the deaths of fathers', 'Sun Jupiter': 'a brilliant year of prosperity, gifts and great expectations, with dependents to raise', 'Sun Mars': 'success in business, but sickness, cuts and bleeding, many quarrels, and danger to the father', 'Sun Venus': 'a good, affectionate time of friendships, gifts and enjoyment',
  'Sun Mercury': 'a good and effective time for giving and receiving', 'Sun Moon': 'a vigorous and kindly time of gain and new ties', 'Sun Sun': 'brilliant prospects and help from superiors', 'Moon Moon': 'an unpleasant time of hostility, lawsuits, and ups and downs, with travel or a change of place',
  'Moon Sun': 'great expenses and vain hopes, or a purchase and advancement', 'Moon Saturn': 'a complicated, changing year, with bodily dangers and the sickness or death of the mother', 'Moon Jupiter': 'a productive time of alliances, friendships, hopes fulfilled and dependents to raise', 'Moon Mars': 'a hard year of dangers, illness, bleeding, falls, fire, imprisonment and the deaths of women',
  'Moon Venus': 'success, accomplishment and alliances, with some jealousy', 'Moon Mercury': 'an effective, successful time in public ties and with women', 'Asc Saturn': 'a very bad time of bodily dangers, falls, injuries, anxiety and ups and downs', 'Asc Mars': 'a very bad time of bodily dangers, falls, injuries, anxiety and ups and downs',
  'Asc Jupiter': 'a brilliant and profitable time, with help from the great', 'Asc Venus': 'a good, lovely time of company, buying and good cheer', 'Asc Sun': 'a successful year, well received by superiors', 'Asc Moon': 'a steady, effective time of new things and successful travel',
  'Asc Mercury': 'an effective, profitable and successful time', 'Saturn Saturn': 'trouble, unemployment, hostility, disgrace and insecure results', 'Saturn Sun': 'an uncertain year of lawsuits, returning disease, and danger to the father or his death', 'Saturn Moon': 'danger to the mother, separations, crime, weakness, fevers, dim sight and sudden diseases',
  'Saturn Mars': 'a terrible, dangerous year of illnesses, plots, disputes and deaths in the family', 'Saturn Jupiter': 'a fine, effective time of inheritance, help from older people and restoring old matters', 'Saturn Venus': 'separations, deaths of partners, inconstancy, plots, poisoning, weakness and chills', 'Saturn Mercury': 'disputes over money and old matters, debts, betrayals and deaths in the family',
  'Jupiter Jupiter': 'a good, effective time of gifts, trusts, help from friends and dependents to raise', 'Jupiter Sun': 'a brilliant time of popular success and advancement', 'Jupiter Saturn': 'expenses, distrust, deaths for some, changes of home, and success only after delay', 'Jupiter Mars': 'a harmful year of slanders, betrayals, dangerous diseases and deaths in the family',
  'Jupiter Venus': 'a profitable time of affection, gifts and love affairs', 'Jupiter Mercury': 'a profitable time for words, accounts and documents', 'Jupiter Moon': 'a successful time, full of accomplishment, with help from women and the great', 'Mars Mars': 'by day birth unpleasant, with abuse or imprisonment; by night birth helpful and successful',
  'Mars Sun': 'danger to the father, dangerous diseases, fires, falls, bleeding, envy and lost friends', 'Mars Moon': 'a hazardous time of lawsuits, weakness, bleeding, falls, fire, shipwreck and separations', 'Mars Saturn': 'a terrible year of lawsuits, bandit attacks, illness, sudden dangers and deaths in the family', 'Mars Jupiter': 'a fine year of success, good hopes and wishes fulfilled',
  'Mars Venus': 'quarrels with women and family, the death of the mother or of women, and brief friendships', 'Mars Mercury': 'a disturbed year of dangers, crime by magic, debts, and disputes over documents and money', 'Venus Venus': 'friendships, agreements, pleasures and profits', 'Venus Sun': 'a glorious time of ties, help and gifts',
  'Venus Moon': 'a profitable time, accompanied by envy and jealousy', 'Venus Saturn': 'an uncertain, damaging time of separations, gossip, weakness, plots, poison and fevers', 'Venus Jupiter': 'a good year, full of gain, friendships and graciousness, with dependents to raise', 'Venus Mars': 'an uncertain year of quarrels, bleeding, consumption, and the deaths of women or mothers',
  'Venus Mercury': 'an effective time for giving, receiving, trade and letters', 'Mercury Mercury': 'goals achieved, and profit from words or accounts', 'Mercury Sun': 'an effective time of requests granted, with delays, and good for letters', 'Mercury Moon': 'an effective year of profits, trusts and goals achieved',
  'Mercury Saturn': 'a dangerous year: ruined business, disease, poison, shipwreck, and deaths in the family', 'Mercury Jupiter': 'success in business and letters, but a bad name, scandal, anxieties and struggles over health', 'Mercury Mars': 'hostility, crime, forgery, debts, plunderings, betrayal, family upheavals and fear of ruin', 'Mercury Venus': 'a good, effective time for giving, buying, letters and new friendships'
};

// Persia: al-Biruni's Book of Instruction 360, 429, 430, 435; Picatrix I.4 for the mansions.
// The first mansion begins at the first minute of Aries, and each has 12 degrees 51 minutes 26 seconds.
// The tenth house governs professions, so its ruler names the work.
const BIRUNI = [
  'Laughing and talkative, kingly and haughty, fond of poetry, sharp-tongued, lustful and brave.',
  'Of good judgement, but negligent, a liar, a cheat, lustful and a fool.',
  'Generous, excelling in games, fond of philosophy and astronomy, violent.',
  'Lazy, silent, fickle and changeable.',
  'Kingly, formidable, sharp-tongued, hard-hearted, quarrelsome and knavish; many troubles, a sinner, forgetful, powerful and bold.',
  'Liberal, truthful, well-informed and pious; thoughtful yet lively and playful, fond of dance and music.',
  'Thoughtful, polite, generous, lazy and cowardly; a just judge, excited in speech, a musician and singer.',
  'Generous by nature, anxious, deceitful, bold, rough, morose and sharp-tongued; a slayer, a fool, lazy, pleased with themselves.',
  'Kingly, reticent, liberal, tricky and prejudiced; good at mathematics, thoughtful about the next world, fond of horses, particular about food, drink and clothes.',
  'Arrogant, false, quick to anger, impetuous, evil-thinking, anxious, quarrelsome and opinionated; fond of games and life, crafty, forgetful, bold.',
  'Well-disposed but bad-hearted; eager to gather riches and for magnificence, a lover of good food; inert, lazy, over-anxious about worldly affairs.',
  'Of good faith, middling in business, tricky and deceitful, liable to err, forgetful, foolish and bold.'
];
const TEMPER = { Saturn: 'fearful, suspicious, miserly, a malevolent plotter, sullen and proud; grave, trusty and truth-telling, but wrapped up in their own affairs; tricky, vehement and solitary; exile and poverty, failure in business, weeping and lamentation', Jupiter: 'patient, high-minded, just, learned and generous; cautious in friendship, egoistic, eager for education and wealth, laughing and eloquent, with levity and recklessness', Mars: 'confused and ignorant, rash, licentious, bold, quarrelsome, unsteady, untrustworthy, violent, shameless and a deceiver; quick to repent, cheerful, bright and friendly; lustful, a bad companion, spiteful and tricky; lawsuits and business going to ruin', Sun: 'intelligent and patient; eager for knowledge, power, wealth and victory; friendly, hot-tempered but quick to calm; imposes their will and is harsh with opponents', Venus: 'good-natured, sensual, friendly, generous, proud, joyful and patient, but lazy and a cheat; fond of jokes, dancing, wine, chess, perfume and fine clothes', Mercury: 'sharp, gentle, elegant, far-sighted and changeable; keeps secrets, longs for power and approval; eloquent, but frivolous, a busybody, slanderer, thief and liar, fearful of enemies, with prospects ruined by great anxiety and misfortunes', Moon: 'simple and adaptable, a king among kings and a servant among servants; talkative, forgetful, timid, tells secrets, not strong in intellect; cheerful, generous with food, over-anxious for health and comfort, lying and slanderous' };
const WORK = { Saturn: 'building, farming, sharing out land and water, fraud, dividing money and inheritances, grave-digging, and knowledge used for bad purposes', Jupiter: 'good government, religion, banking and the reading of dreams', Mars: 'law-making, arms, smithing, grooming, shepherding, butchery and surgery; brigandage, housebreaking and grave-robbing; prison, torture and execution', Sun: 'receiving, giving and selling gold brocades', Venus: 'works of beauty, commerce, pictures and colours, tailoring, perfume, singing and games', Mercury: 'trade, calculation, astrology, necromancy and fortune-telling, philosophy, poetry, eloquence and work of the hand', Moon: 'missions, agencies, accounts, medicine, measuring land and water, and selling food' };
const MANSION = ['begin a journey or take medicine', 'dig for water, look for hidden treasure, or plant wheat; also to ruin unfinished buildings and set people against each other', 'travel by sea, hunt, or work with fire', 'The book gives only works of ruin and discord: towns and buildings brought down, couples parted, springs destroyed.', 'learn an art or trade, travel, or improve a building; also to break a friendship', 'make friends, or hunt; also to ruin crops and spoil medicines', 'trade, travel, make friends, or go before the great', 'seek love and friendship, or travel overland; also to afflict captives', 'defend yourself; the rest is harm: ruined crops, unlucky journeys, and hatred between allies', 'seek love, help an ally, or finish a building; also to destroy enemies', 'trade, travel, strengthen a building, or free a captive; also to besiege towns', 'improve crops, or mend the good faith of allies and helpers; also to destroy riches and ships', 'trade, harvest, travel, or finish a building', 'seek love, heal the sick, sail, or make an ally; also to ruin harvests and those who travel by road', 'dig a well or look for buried treasure; also to block journeys, part couples and turn friends against each other', 'free a captive; also to ruin goods and harvests, block journeys and turn friends to hatred', 'make a lasting friendship, or strengthen a building', 'put up a strong building, or free a captive; also to part friends', 'travel overland, or increase the harvest; also to wreck ships, ruin the riches of allies and kill captives', 'tame animals, bring travellers home, or gather good people; also to ruin the riches of allies', 'strengthen a building, harvest, keep money, or travel; also to part couples', 'cure an illness, or make goodwill between allies; also to stir up discord', 'heal an illness, or join friends together; also to part couples', 'trade for profit, or make goodwill in marriage; also to ruin the money of allies', 'send a message, or secure a building; also to harm enemies and ruin harvests', 'bind people in love, protect travellers, or strengthen a building', 'trade for profit, unite allies, harvest, or heal; also to ruin riches and put sea travellers in peril', 'trade, harvest, travel overland, or make peace in marriage; also to besiege towns, lose treasures and harm those at sea'];

// Lilly: Christian Astrology, 1647. Book 1 for planets and signs; book 3 for temperament, manners, wit, transits and yearly houses.
// Heat and moisture are sanguine, cold and moisture phlegmatic, heat and dryness choleric, cold and dryness melancholic.
// A planet in the rising sign is the chief significator of manners.
// With none rising, take the planet joined to the Moon or Mercury.
// Then the ruler of the rising sign, if its dispositor beholds it; then a planet in exact aspect to the Moon or Mercury.
// Then the planet with most dignities in the places of Mercury and the Moon.
// Mercury takes the nature of the planet nearest in conjunction, or else of the one that rules its place.
// The planet with most essential and accidental dignities is Lord of the Geniture.
// Mars governs the watery triplicity by day and night.
// Each year of life moves the figure on by one whole sign.
// Temperament is weighed from the rising sign and its ruler, planets there or in exact aspect to it, the Moon and planets that behold her, the season, and the Lord of the Geniture.
// The Sun is hot and moist in spring, hot and dry in summer, cold and dry in autumn, cold and moist in winter.
// Dignities count by house, exaltation, triplicity, term and face, then by house of the figure, motion, and distance from the Sun.
// Terms are the ones Lilly gives from Ptolemy.
// Two planets are in aspect within half the orbs of both added together.
const EXALT = { Sun: 0, Moon: 1, Mercury: 5, Venus: 11, Mars: 9, Jupiter: 3, Saturn: 6 }, TRIPLE = [['Sun', 'Jupiter'], ['Venus', 'Moon'], ['Saturn', 'Mercury'], ['Mars', 'Mars']];
const PTERMS = 'Jupiter6 Venus14 Mercury21 Mars26 Saturn30|Venus8 Mercury15 Jupiter22 Saturn26 Mars30|Mercury7 Jupiter14 Venus21 Saturn25 Mars30|Mars6 Jupiter13 Mercury20 Venus27 Saturn30|Saturn6 Mercury13 Venus19 Jupiter25 Mars30|Mercury7 Venus13 Jupiter18 Saturn24 Mars30|Saturn6 Venus11 Jupiter19 Mercury24 Mars30|Mars6 Jupiter14 Venus21 Mercury27 Saturn30|Jupiter8 Venus14 Mercury20 Saturn25 Mars30|Venus6 Mercury12 Jupiter19 Mars25 Saturn30|Saturn6 Mercury12 Venus20 Jupiter25 Mars30|Venus8 Jupiter14 Mercury20 Mars26 Saturn30'.split('|').map(s => s.split(' ').map(x => [x.replace(/\d+/, ''), +x.match(/\d+/)[0]]));
const MEAN = { Sun: .98556, Moon: 13.1767, Mercury: .98556, Venus: .98556, Mars: .52417, Jupiter: .08306, Saturn: .03361 }, HALF = { Saturn: 4.5, Jupiter: 4.5, Mars: 3.5, Sun: 7.5, Venus: 3.5, Mercury: 3.5, Moon: 6 };
const QUALITY = { Saturn: ['CM', 'D'], Jupiter: ['HM', 'M'], Mars: ['HD', 'D'], Venus: ['HM', 'M'], Mercury: ['H', 'D'] }; // rising before the Sun, after it
const GOOD = { // [well, ill]
  Saturn: ['Profound in imagination, severe, reserved in words, spare in speaking and giving, patient in labour, grave in argument, anxious to get goods, austere in everything.', 'Envious, covetous, jealous, mistrustful, timorous and sordid; dissembling, sluggish, suspicious, stubborn, a close liar, malicious, murmuring, never contented, always repining.'],
  Jupiter: ['Magnanimous, faithful, bashful, aspiring in an honourable way; loves fair dealing, wants to help everyone, sweet and affable in talk.', 'Wastes the inheritance and lets everyone cozen them; hypocritical in religion, stiff in false opinions, ignorant, careless, no delight to friends, dull, stooping where there is no need.'],
  Mars: ['Invincible in courage, scorning that any should exceed them; subject to no reason, bold, confident, contentious, obeying nobody; tells large stories of their own acts, yet prudent in their own affairs.', 'A prattler without modesty or honesty, a lover of quarrels, murder and theft, a highway thief; wavering as the wind, a traitor, perjurer and cheat, obscene, rash, inhumane, unthankful, treacherous, furious and violent.'],
  Sun: ['Very faithful, keeping every promise, with an itch to rule wherever they come; prudent, stately, speaks deliberately, secret and trusty, affable, loves magnificence.', 'Arrogant and proud, disdaining everyone; poor in judgement, restless, troublesome, domineering, foolish, a spendthrift who hangs on others’ charity yet thinks all are bound to them.'],
  Venus: ['Quiet, not given to law or quarrels; pleasant, neat, loving mirth and music, drinks more than eats, prone to lust, often entangled in love, easy of belief, avoids labour, cheerful company.', 'Riotous and expensive, given to loose and lewd company, adulterous and incestuous, careless of reputation, of no faith and no credit; spends their means in taverns; lazy, careless of the things of this life and of religion.'],
  Mercury: ['A subtle and politic brain; an excellent disputant, sharp and witty, learning almost anything without a teacher, wanting to travel, never tired in fancy.', 'A troublesome wit, with tongue and pen against everyone; a great liar, boaster, prattler and tale-carrier, given to wicked arts, easy of belief, an ass, constant in nothing, cheating and thieving, claiming all knowledge with no true learning.'],
  Moon: ['Composed in manner, soft and tender; a lover of honest sciences and novelties, unsteadfast, prone to move house, living for the present, timorous, prodigal, easily frightened, loving peace.', 'A vagabond, idle, hating labour, a drunkard and a sot, without spirit or forecast, delighting to live beggarly and carelessly, content in no condition of life.']
};
const SHAPE = [
  'A dry body, lean but strong-boned, not very tall; long face, black eyebrows, long neck, thick shoulders, dusky colour.',
  'Short, full, strong and well set; broad forehead, great eyes, big face, strong shoulders, large mouth, thick lips, gross hands, black rugged hair.',
  'Upright, tall and straight; long arms, often with short hands and feet, dark hair, an active body, a piercing and wanton hazel eye.',
  'Low and small in stature, larger above than below; round face, sickly pale, sad brown hair, little eyes.',
  'A great round head, big staring eyes, a large full body above middle height, broad shoulders, narrow sides, curling dark flaxen hair, a fierce but ruddy look, valiant.',
  'Slender, of mean height, decently composed; ruddy brown, black hair, well-favoured but no beauty, a small shrill voice; witty, judicious, well spoken, somewhat unstable.',
  'Well framed, straight and tall, more slender than gross; round lovely face, in age pimples or a very high colour, long smooth yellowish hair.',
  'A corpulent, strong, able body, hairy, squat and somewhat bow-legged; broad or square face, muddy dusky colour, much dark curling hair, short neck.',
  'A well-favoured face, somewhat long but full and ruddy; light chestnut hair, a little above middle height, strong and able.',
  'A dry body, not tall; long, lean, slender face, thin beard, black hair, narrow chin, long small neck, narrow breast.',
  'A squat, thick, well-composed body, not tall; long face, ruddy or fair, sandy or flaxen hair, a very pure skin.',
  'Short in stature, ill composed and not very decent; a good large face, pale, a fleshy or swelling body, not very straight, the head a little bent.'
];
const HUMOUR = { Sanguine: 'Cheerful, liberal, faithful, affable, peacemaking, open-hearted, modest and religious.', Choleric: 'Full of anger, quarrelsome, revengeful, ambitious, imperious, rash and seditious, seeking needless trouble; often ingenious, and easily changing opinions.', Melancholic: 'Slow in resolving, fraudulent, close with counsels, prudent, severe, covetous, suspicious, fearful, sorrowful, froward, seldom forgetting injuries, loving no one’s esteem but their own.', Phlegmatic: 'Very cowardly, devoted at home, changeable, unable to keep secrets, dull, and a sluggard in any business.' };
const EVEN = 'Nearly evenly mixed, with no humour plainly in excess.';
const WITJ = { Saturn: 'more wary, and the mind more constant and persevering', Jupiter: 'more honest and learned, of upright judgement', Mars: 'more confident and presumptuous', Sun: 'ambitious, arrogant and proud', Venus: 'more eloquent and lovesome', Moon: 'more unstable' };
const WITA = { Saturn: 'heavy', Jupiter: 'more temperate', Mars: 'more rash', Sun: 'more genteel', Venus: 'more jesting', Moon: 'more shifting' };
const SWIFT = 'Mercury is swift: inconstant but quick of apprehension, often changing opinions, with good reasons for them.', BEAMS = 'Mercury is close to the Sun: the wit meddles with impertinent matters or mere niceties.', EAST = 'Mercury rises before the Sun: a more liberal nature.', WEST = 'Mercury sets after the Sun: a dissembler.', RETRO = 'Mercury is retrograde: a stuttering companion, a person of no conceptions.';
const HOUSEYEAR = ['cheerful, and good for providing clothes and food', 'good for buying and selling', 'good for journeys, and for time with family', 'good for building or repairing, but sorrowful and fearful, in danger from water; bad for long journeys', 'good for pleasure, agreements, letters, exact accounts and new clothes', 'fear of sickness and the hatred of many; bad for journeys, trade and bargains; beware of ill servants', 'froward and impatient, with many open enemies, lawsuits and quarrels, but good for marrying', 'body or goods subject to lies, slanders and treacheries, and sometimes death; bad for new contracts', 'good for long journeys, study and curiosity', 'ambitious, and good for working hard at your trade', 'cheerful, with new friends, and very prosperous if you use the time well', 'sickly, with the cause hard to find; ill neighbours, danger of prison or banishment; beware of horse races'];
const TRANSIT = { Jupiter: 'healthy, cheerful, very successful in your affairs and well disposed', Venus: 'healthy, cheerful, very successful in your affairs and well disposed', Mars: 'stirred to anger or passion for two or three days', Saturn: 'moved to gravity, soberness and melancholy' };
const LUCKY = 'A day reputed fortunate', UNLUCKY = 'A day said to be unsuccessful';

const P7 = PLANETS.slice(0, 7), FIVE = ['Saturn', 'Jupiter', 'Mars', 'Venus', 'Mercury'], CHALDEAN = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];
const sg = l => Math.floor(mod(l, 360) / 30), yearsOld = (n, t) => Math.floor((t.ut - n.ut) / 365.2425), inRange = m => m?.pos?.Moon && Number.isFinite(m.pos.Moon.lon) && m.y >= 1800 && m.y <= 2200;
const pair = (T, a, b) => T[`${a} ${b}`] ?? T[`${b} ${a}`], cap = s => s[0].toUpperCase() + s.slice(1), gap = (a, b) => Math.abs(wrap(a - b));
const size = l => l.flat().join('').length, fit = l => { for (let i = l.length; i-- && size(l) > 1050;) l[i].length = 2; while (size(l) > 1050) l.pop(); return l; }; // notes go first, then the last row
const guard = f => (...a) => { try { return a.every(inRange) ? f(...a) : []; } catch { return []; } };

// Babylon. The month and day come from the Jewish calendar, which still runs on the Babylonian months.
const babDate = (m, dusk) => { const c = intlDate('hebrew', { jdn: m.jdn + (dusk ? 1 : 0) }), k = HEB.indexOf(c.monthName.replace(/ I+$/, '')); return k < 0 ? null : { k, d: c.day }; };
const favour = c => { const l = FAVDAYS[c.k]; return l.includes(c.d) ? 1 : l.includes(-c.d) ? .5 : 0; };
function horizon(m) { // hours since each body last rose and last set
  const s = mod(gmst(m.ut) + m.place.lon, 360);
  return P7.slice(1).flatMap(p => {
    const q = equatorial(m.pos[p].lon, m.pos[p].lat, m.ut), c = -Math.tan(m.place.lat * D) * Math.tan(q.dec * D); if (!(Math.abs(c) < 1)) return [];
    const h = Math.acos(c) / D, a = s - q.ra; return [{ p, up: mod(a + h, 360) / 15, down: mod(a - h, 360) / 15 }];
  });
}

// Lilly. Houses are Regiomontanus; dignities follow his table, checked on his merchant's nativity.
function cusps(m) {
  const e = obliquity(m.ut) * D, r = (gmst(m.ut) + m.place.lon) * D, f = m.place.lat * D, c = k => { const h = k * 30 * D, a = r + h; return mod(Math.atan2(Math.sin(a), Math.cos(e) * Math.cos(a) - Math.sin(e) * Math.tan(f) * Math.sin(h)) / D, 360); };
  const t = [c(3), c(4), c(5), c(0) + 180, c(1) + 180, c(2) + 180].map(x => mod(x, 360)); return [...t, ...t.map(x => mod(x + 180, 360))];
}
const houseOf = (l, c) => { const i = c.findIndex((x, k) => mod(l - x, 360) < mod(c[(k + 1) % 12] - x, 360)); return i < 0 ? 0 : i; };
const speed = (m, p) => wrap(lon(p, m.ut + .5) - lon(p, m.ut - .5)), east = (m, p) => wrap(m.pos[p].lon - m.pos.Sun.lon) < 0, sunGap = (m, p) => gap(m.pos[p].lon, m.pos.Sun.lon);
export const strength = m => m.once('lillyStrength', () => {
  const c = cusps(m);
  return Object.fromEntries(P7.map(p => {
    const l = m.pos[p].lon, s = sg(l), d = l % 30, v = speed(m, p); let n = 0;
    if (RULERS[s] === p) n += 5; if (EXALT[p] === s) n += 4; if (TRIPLE[s % 4][m.day ? 0 : 1] === p) n += 3;
    if (PTERMS[s].find(t => d < t[1])[0] === p) n += 2; if (['Mars', 'Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter'][Math.floor(l / 10) % 7] === p) n += 1;
    if (!n) n = -5; if (RULERS[(s + 6) % 12] === p) n -= 5; if (EXALT[p] === (s + 6) % 12) n -= 4;
    n += [5, 3, 1, 4, 3, -4, 4, -4, 2, 5, 4, -5][houseOf(l, c)]; n += v > MEAN[p] ? 2 : -2;
    if (p === 'Moon') n += m.age < 180 ? 2 : -2; else if (p !== 'Sun') n += (v < 0 ? -5 : 4) + (east(m, p) === (p !== 'Venus' && p !== 'Mercury') ? 2 : -2);
    if (p !== 'Sun') { const g = sunGap(m, p); n += g < .284 ? 5 : g < 8.5 ? -5 : g < 17 ? -4 : 5; }
    for (const [q, w] of [['Jupiter', [5, 3, 0, 4, 0]], ['Venus', [5, 3, 0, 4, 0]], ['Saturn', [-5, 0, -3, 0, -4]], ['Mars', [-5, 0, -3, 0, -4]]]) if (q !== p) [0, 60, 90, 120, 180].forEach((a, i) => { if (Math.abs(gap(l, m.pos[q].lon) - a) < 1) n += w[i]; });
    return [p, n];
  }));
});
const geniture = m => { const s = strength(m); return P7.reduce((a, p) => s[p] > s[a] ? p : a); };
const near = (m, a, b, angles = [0, 60, 90, 120, 180]) => Math.min(...angles.map(x => Math.abs(gap(m.pos[a].lon, m.pos[b].lon) - x))), within = (a, b) => HALF[a] + HALF[b];
export function temper(m) { // testimonies of hot, moist, cold and dry
  const asc = m.ang.asc, a = sg(asc), ruler = RULERS[a], lead = geniture(m), n = { H: 0, C: 0, M: 0, D: 0 }, add = (q, k = 1) => { for (const x of q) n[x] += k; };
  const sign = l => ['HD', 'CD', 'HM', 'CM'][sg(l) % 4], season = ['HM', 'HD', 'CD', 'CM'][Math.floor(m.pos.Sun.lon / 90)];
  const own = p => p === 'Sun' ? season : p === 'Moon' ? ['HM', 'HD', 'CD', 'CM'][Math.floor(m.age / 90)] : QUALITY[p][east(m, p) ? 0 : 1], both = (p, k = 1) => { add(own(p), k); add(sign(m.pos[p].lon), k); };
  add(sign(asc)); both(ruler);
  for (const p of P7) if (p !== ruler) { const g = gap(m.pos[p].lon, asc), here = sg(m.pos[p].lon) === a; if (here || [0, 60, 90, 120, 180].some(x => Math.abs(g - x) < 1)) both(p, here && p === 'Moon' ? 2 : 1); }
  both('Moon'); for (const p of P7) if (p !== 'Moon' && near(m, p, 'Moon') < within(p, 'Moon')) add(own(p));
  add(season); both(lead, lead === ruler ? 3 : 1); return n;
}
export function manners(m) { // which planet signifies the manners, and by which of Lilly's rules
  const a = sg(m.ang.asc), s = strength(m), best = l => l.sort((x, y) => s[y] - s[x])[0], ruler = RULERS[a];
  const rising = P7.filter(p => sg(m.pos[p].lon) === a), planets = rising.filter(p => p !== 'Sun' && p !== 'Moon');
  let p = best(planets) ?? best(rising), why = 'in the rising sign';
  if (!p) p = best(P7.filter(q => q !== 'Moon' && q !== 'Mercury' && ['Moon', 'Mercury'].some(x => near(m, q, x, [0]) < within(q, x)))), why = 'joined to the Moon or Mercury';
  if (!p) { const d = RULERS[sg(m.pos[ruler].lon)]; if (d === ruler || near(m, d, ruler) < within(d, ruler)) p = ruler, why = 'ruler of the rising sign'; }
  if (!p) p = best(P7.filter(q => q !== 'Moon' && q !== 'Mercury' && ['Moon', 'Mercury'].some(x => near(m, q, x) < 1))), why = 'in exact aspect to the Moon or Mercury';
  if (!p) p = lordOf(m, P7)[0].p, why = 'strongest in the places of the Moon and Mercury';
  if (p === 'Mercury') { const j = P7.filter(q => q !== p && near(m, p, q, [0]) < within(p, q)).sort((x, y) => near(m, p, x, [0]) - near(m, p, y, [0]))[0], d = j ?? RULERS[sg(m.pos.Mercury.lon)]; if (d !== p) why = `${j ? 'joined to' : 'ruler of'} Mercury, which is ${why}`, p = d; }
  return { p, why, well: s[p] >= 0 };
}
function wit(m) {
  const others = P7.filter(p => p !== 'Mercury'), pick = a => others.map(p => ({ p, o: near(m, 'Mercury', p, a) })).filter(x => x.o < within(x.p, 'Mercury')).sort((x, y) => x.o - y.o)[0], j = pick([0]), k = !j && pick([60, 90, 120, 180]);
  const v = speed(m, 'Mercury'), more = v > 1.6 ? SWIFT : v < 0 ? RETRO : sunGap(m, 'Mercury') < 17 ? BEAMS : east(m, 'Mercury') ? EAST : WEST;
  return [j ? `Joined to ${j.p}: ${WITJ[j.p]}.` : k ? `In aspect to ${k.p}: ${WITA[k.p]}.` : '', more].filter(Boolean).join(' ');
}

// Ptolemy. The planets with most claims at the places of Mercury and the Moon rule the mind.
function lordOf(m, list, terms = PTERMS) {
  return list.map(p => {
    let n = 0; for (const x of ['Mercury', 'Moon']) {
      const l = m.pos[x].lon, s = sg(l); n += (RULERS[s] === p) + (EXALT[p] === s) + (TRIPLE[s % 4][m.day ? 0 : 1] === p) + (terms[s].find(t => l % 30 < t[1])[0] === p);
      if (p !== x && near(m, p, x) < 5) n += 1;
    } return { p, n };
  }).sort((a, b) => b.n - a.n);
}
function mind(m) {
  const r = lordOf(m, FIVE), [a, b] = r, two = b.n >= 2 && b.n >= a.n - 1, s = sg(m.pos[a.p].lon), d = m.pos[a.p].lon % 30;
  const own = RULERS[s] === a.p || EXALT[a.p] === s || TRIPLE[s % 4].includes(a.p) || PTERMS[s].find(t => d < t[1])[0] === a.p, h = m.timeKnown ? mod(s - sg(m.ang.asc), 12) : 0;
  const T = two ? pair(MIND, a.p, b.p) : MIND[a.p], q = Math.abs(m.pos.Moon.lat);
  return { who: two ? `${a.p} and ${b.p}` : a.p, two, text: T[own && ![2, 5, 8, 11].includes(h) ? 0 : 1], moon: q < .5 ? NODES : q > 4.8 ? BENDS : '' };
}
export function transmissions(natal, now) { // Valens IV.11: signs counted from giver to receiver
  const k = mod(yearsOld(natal, now), 12), at = { ...(natal.timeKnown ? { Asc: natal.ang.asc } : {}), ...Object.fromEntries(P7.map(p => [p, natal.pos[p].lon])) }, out = [];
  for (const a of ['Sun', 'Moon', 'Asc', 'Jupiter', 'Venus', 'Mercury', 'Saturn', 'Mars']) if (at[a] !== undefined) {
    const to = P7.filter(b => sg(at[b]) === (sg(at[a]) + k) % 12); for (const b of to) out.push([a, b, true]);
    if (!to.length && ['Sun', 'Moon', 'Asc'].includes(a)) out.push([a, RULERS[(sg(at[a]) + k) % 12], false]);
  } return out.sort((x, y) => y[2] - x[2]).filter(([a, b]) => YEAR[`${a} ${b}`]);
}
const egyptDay = m => { const k = mod(m.jdn - 1448638, 365), M = Math.floor(k / 30), d = k % 30 + 1; return k >= 360 ? { name: `birthday of ${BORN[k - 360]}`, text: EPIT } : { name: `${d} ${CIVIL[M]}`, text: DAYS[M]?.[d] }; };

export const LORE = {
babylon: {
  birth: guard(m => {
    const c = babDate(m, m.timeKnown && !m.day && m.hour > 12), f = c && favour(c), z = p => mod(m.pos[p].lon - fagan(m.ut), 360), part = p => { const l = z(p); return (sg(l) + Math.floor(l % 30 / 2.5)) % 12; }, out = [];
    if (m.timeKnown) { const h = horizon(m), r = h.reduce((a, b) => b.up < a.up ? b : a), t = SET[`${r.p} ${h.reduce((a, b) => b.down < a.down ? b : a).p}`];
      out.push(['Last to rise', `${r.p}: ${RISE[r.p]}`, 'A birth tablet from Uruk gives a saying for the planet that comes out as a child is born.']);
      const s = h.reduce((a, b) => b.down < a.down ? b : a).p; if (t) out.push(['Rising against setting', `${r.p} came out as ${s} set. ${t}`]); }
    for (const p of m.timeKnown ? ['Moon', 'Sun'] : ['Sun']) if (PART[part(p)]) out.push([`${p}’s portion`, `${BSIGN[part(p)]}: ${PART[part(p)]}`, 'Each sign was cut into twelve portions, named after the signs.']);
    const b = m.pos.Moon.lat; if (b > 0 && b < 2 && body('Moon', m.ut + .1).lat > b) out.push(['Moon’s path', 'Prosperity and greatness.', 'Said when the Moon climbs from the middle of its path toward the north.']);
    if (m.timeKnown && !m.day && Math.hypot(wrap(m.pos.Moon.lon - m.pos.Sun.lon - 180), b) < .95) out.push(['Eclipse of the Moon at birth', ECLIPSE, 'The tablet calls this an unreliable omen.']);
    if (c && GOODMONTH.includes(c.k)) out.push(['Month of birth', `${BMONTH[c.k]}, one of the six months favourable for a birth.`]);
    if (f) out.push(['Day of birth', `${c.d} ${BMONTH[c.k]}, ${f === 1 ? 'a favourable day' : 'a half-favourable day'} in the tablet’s list.`, 'Such days are good for a person to achieve any goal.']);
    return out;
  }),
  between: guard((natal, now) => {
    const c = babDate(now); if (!c) return []; const f = favour(c), w = Object.entries(MONTHWORK).filter(([, l]) => l.includes(c.k)).map(([t]) => t), i = mod(natal.jdn + now.jdn, w.length || 1), two = [...new Set([w[i], w[(i + 1) % w.length]])].filter(Boolean);
    return [`Today is ${c.d} ${BMONTH[c.k]}, ${f === 1 ? 'a favourable day for carrying out any plan' : f ? 'a half-favourable day' : 'not on the list of favourable days'}.${two.length ? ` The month is favourable for ${two.join(' and for ')}.` : ''}`];
  }) },
egypt: {
  birth: guard(m => {
    const d = egyptDay(m), out = []; if (m.timeKnown) out.push(['Person of the rising decan', DECAN[Math.floor(m.ang.asc / 10) % 36], 'From Hephaistio of Thebes, who describes the person born as each decan rises.']);
    if (d.text) out.push(['Calendar for the day of birth', `${cap(d.name)}: ${d.text}`, 'From the calendar of lucky and unlucky days in Papyrus Sallier IV.']); return out;
  }),
  between: guard((natal, now) => { const d = egyptDay(now); return d.text ? [`Today is ${d.name.startsWith('birth') ? 'the ' : ''}${d.name} in the old civil calendar. ${d.text}`] : []; }) },
hellenistic: {
  birth: guard(m => {
    const out = [], q = mind(m); if (m.timeKnown) { const a = sg(m.ang.asc), t = TERM[a].find(x => m.ang.asc % 30 < x[0]);
      out.push([`People born under ${SIGNS[a]}`, SIGN[a], 'Vettius Valens.']); if (t[1]) out.push(['Term of the rising degree', `${cap(t[1])}.`, 'Valens, on the sixty terms.']); }
    out.push(['Bent of the mind', `${cap(MODE[sg(m.pos.Mercury.lon) % 3])}.`, 'Ptolemy, by Mercury’s sign.'], [`Ruler${q.two ? 's' : ''} of the mind`, `${q.who}: ${q.text}.${q.moon ? ` ${q.moon}` : ''}`, 'Ptolemy, by claims on Mercury and the Moon.']);
    const j = P7.flatMap((a, i) => P7.slice(i + 1).map(b => [a, b])).filter(([a, b]) => sg(m.pos[a].lon) === sg(m.pos[b].lon) && pair(PAIR, a, b)).sort((x, y) => gap(m.pos[x[0]].lon, m.pos[x[1]].lon) - gap(m.pos[y[0]].lon, m.pos[y[1]].lon))[0];
    if (j) out.push([`${j[0]} and ${j[1]} together`, pair(PAIR, ...j), 'Valens, on planets in one sign.']); return fit(out);
  }),
  between: guard((natal, now) => {
    if (now.ut < natal.ut) return []; const t = transmissions(natal, now).slice(0, 2), n = x => x === 'Asc' ? 'the Ascendant' : x === 'Sun' || x === 'Moon' ? `the ${x}` : x;
    return t.map(([a, b]) => `This year ${n(a)} hands over to ${n(b)}: ${YEAR[`${a} ${b}`]}.`);
  }) },
persian: {
  birth: guard(m => {
    const out = [], a = m.timeKnown && sg(m.ang.asc), s = sg(m.pos.Moon.lon);
    if (m.timeKnown) { const r = RULERS[a], t = RULERS[sg(m.ang.mc)]; out.push([`Manners of ${SIGNS[a]}, the rising sign`, BIRUNI[a], 'From al-Biruni’s Book of Instruction, 1029.'], [`Nature of ${r}, its ruler`, `${cap(TEMPER[r])}.`], [`Work of ${t}, ruler of the Midheaven`, `${cap(WORK[t])}.`]); }
    if (!m.timeKnown || s !== a) out.push([`Manners of ${SIGNS[s]}, the Moon’s sign`, BIRUNI[s], ...(m.timeKnown ? [] : ['From al-Biruni’s Book of Instruction, 1029.'])]); return fit(out);
  }),
  between: guard((natal, now) => { const n = Math.floor(now.pos.Moon.lon / (360 / 28)), t = MANSION[n]; return [t.startsWith('The') ? `The Moon is in mansion ${n + 1}. ${t}` : `The Moon is in mansion ${n + 1}. The Picatrix chooses it to ${t}.`]; }) },
lilly: {
  birth: guard(m => {
    const w = wit(m), out = []; if (m.timeKnown) {
      const g = manners(m), n = temper(m), h = n.H - n.C, d = n.M - n.D, k = h > 0 ? d > 0 ? ['Sanguine'] : d < 0 ? ['Choleric'] : ['Sanguine', 'Choleric'] : h < 0 ? d > 0 ? ['Phlegmatic'] : d < 0 ? ['Melancholic'] : ['Phlegmatic', 'Melancholic'] : d > 0 ? ['Sanguine', 'Phlegmatic'] : ['Choleric', 'Melancholic'];
      out.push(['Temperament', Math.abs(h) > 1 || Math.abs(d) > 1 ? k.map(x => `${x}. ${HUMOUR[x]}`).join(' ') : EVEN, `Hot ${n.H}, cold ${n.C}, moist ${n.M}, dry ${n.D}.`], ['Manners', `${g.p}, ${g.well ? 'strong' : 'weak'}. ${GOOD[g.p][g.well ? 0 : 1]}`, `${g.p} is ${g.why}.`], [`Body, by ${SIGNS[sg(m.ang.asc)]} rising`, SHAPE[sg(m.ang.asc)]]); }
    if (w) out.push(['Wit', w, 'Lilly reads the understanding from Mercury.']); return fit(out);
  }),
  between: guard((natal, now) => {
    if (now.ut < natal.ut) return []; const out = [], L = (p, x, angles = [0]) => angles.some(a => Math.abs(gap(now.pos[p].lon, x) - a) < 1);
    const known = natal.timeKnown, { asc, mc } = natal.ang ?? {}, angles = known ? [asc, mc] : [], t = known && ['Jupiter', 'Venus', 'Mars', 'Saturn'].find(p => L(p, asc));
    const good = ['Jupiter', 'Venus', 'Sun'].find(p => [...angles, natal.pos[p].lon].some(x => L(p, x, [60, 120]))), bad = ['Saturn', 'Mars'].find(p => [...angles, ...['Jupiter', 'Venus', 'Sun', ...(known ? ['Moon'] : [])].map(q => natal.pos[q].lon)].some(x => L(p, x)));
    if (t) out.push(`${t} crosses your rising degree today: ${TRANSIT[t]}.`); else if (bad) out.push(`${UNLUCKY}: ${bad} crosses a chief place of the birth.`); else if (good) out.push(`${LUCKY}: ${good} favours a chief place of the birth.`);
    if (known) { const h = mod(yearsOld(natal, now), 12); out.push(`The Ascendant has moved on to house ${h + 1} this year: ${HOUSEYEAR[h]}.`);
    } return out;
  }) },
};
