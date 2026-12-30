// What everything is: plugs, files, marks on files, parts. Only names, looks and basic numbers; the rules live in engine.js and m/.
// Plug shapes: o speed · s file · t money and other things you collect · v variables, neurons, experience · p hits · d materials
const C = { down: '#34d399', up: '#38bdf8', clock: '#fb923c', gpu: '#fb7185', code: '#818cf8', hack: '#a3e635', watt: '#facc15', file: '#2dd4bf', money: '#86efac', know: '#7dd3fc', spark: '#fcd34d', fame: '#f0abfc', mind: '#c084fc', part: '#e0b088', fluid: '#67e8f9', far: '#f472b6', plain: '#dbe5dd' };
export const COLOR = C;
export const T = {};                                                  // every kind of thing that can go through a cable
const add = (s, c, list) => { for (const [id, n, i, u] of list) T[id] = { id, n, i, s, c: C[c] || c, u: u || '' }; };
add('o', 'down', [['down', 'Download speed', 'download', 'B/s']]);
add('o', 'up', [['up', 'Upload speed', 'upload', 'B/s']]);
add('o', 'clock', [['clock', 'Clock speed', 'chip', 'Hz']]);
add('o', 'gpu', [['gpu', 'GPU speed', 'expansionCardVariant', 'Hz']]);
add('o', 'code', [['code', 'Coding speed', 'codeTags', 'op/s']]);
add('o', 'hack', [['hack', 'Range power', 'sword', 'p']]);
add('o', 'watt', [['watt', 'Power', 'lightningBolt', 'W']]);
add('o', 'know', [['labx', 'Lab boost', 'speedometer', '×']]);
add('o', 'fluid', [['cool', 'Cooling', 'snowflake', 'cool'], ['water', 'Water', 'water', 'L/s'], ['steam', 'Steam', 'kettleSteam', 'L/s'], ['heavy', 'Heavy water', 'waterPlus', 'L/s'], ['deut', 'Deuterium', 'alphaDCircleOutline', 'g/s'], ['trit', 'Tritium', 'alphaTCircleOutline', 'g/s'], ['lith', 'Lithium', 'batteryHigh', 'g/s'], ['uran', 'Uranium', 'radioactive', 'g/s'], ['bor', 'Boron', 'alphaBCircleOutline', 'g/s'], ['coal', 'Coal', 'fire', 'g/s'], ['spin', 'Spin', 'rotateRight', 'rpm']]);
add('o', 'mind', [['read', 'Reading', 'bookOpenVariant', ''], ['see', 'Seeing', 'eye', ''], ['hear', 'Hearing', 'earHearing', ''], ['think', 'Thinking', 'headLightbulb', ''], ['feel', 'Noticing', 'handBackRight', ''], ['will', 'Own will', 'headCog', ''], ['mind', 'Mind power', 'brain', '']]);
add('p', 'hack', [['hit', 'Strike', 'swordCross'], ['rot', 'Foothold', 'anchor']]);
add('p', 'mind', [['weak', 'Weak spot', 'targetVariant']]);
add('t', 'money', [['money', 'Money', 'cashMultiple']]);
add('t', 'know', [['research', 'Research', 'atom'], ['xeno', 'Visitor research', 'starFourPoints'], ['techp', 'Tech insight', 'lightbulbOn'], ['hacki', 'Range insight', 'shieldStar'], ['codei', 'Code insight', 'codeTagsCheck']]);
add('t', 'spark', [['spark', 'Sparks', 'creation']]);
add('t', 'fame', [['rep', 'Reputation', 'heart'], ['firm', 'Client reports', 'domain'], ['state', 'State briefings', 'bank'], ['helper', 'Helper computers', 'laptop']]);
add('t', 'spark', [['pebble', 'Pebble', 'circleSmall'], ['cobble', 'Cobble', 'hexagonOutline'], ['boulder', 'Boulder', 'octagon']]);
add('t', 'file', [['credit', 'Sharing credit', 'handHeart', 'B']]);
add('v', 'hack', [['hxp', 'Range experience', 'school']]);
add('v', 'code', [['contrib', 'Contribution', 'sourceCommit'], ['bool', 'Yes/no', 'toggleSwitch'], ['int', 'Number', 'numeric'], ['float', 'Decimal', 'decimal'], ['char', 'Letter', 'alphabetical'],
  ['flags', 'Flags', 'flagVariant'], ['big', 'Big number', 'counter'], ['dec', 'Exact decimal', 'decimalIncrease'], ['str', 'Sentence', 'formatQuoteClose'], ['vec', 'Direction', 'vectorLine']]);
add('v', 'code', [['optp', 'Speed-up point', 'speedometer'], ['appp', 'App point', 'applicationBrackets'], ['drvp', 'Driver', 'usbPort'], ['hp', 'Range point', 'star']]);
add('v', 'mind', [['intel', 'Intelligence', 'headSnowflake']]);
add('d', '#a3e635', [['virus', 'Virus', 'virus']]);
add('d', 'part', [['copper', 'Copper ore', 'gold'], ['plate', 'Copper plate', 'cardOutline'], ['wire', 'Copper wire', 'currentAc'], ['crude', 'Crude oil', 'oil'], ['oil', 'Refined oil', 'barrel'], ['plastic', 'Plastic', 'cubeOutline'], ['pcb', 'Circuit board', 'developerBoard'],
  ['quartz', 'Quartz', 'diamondStone'], ['sili', 'Pure silicon', 'square'], ['sand', 'Sand', 'grain'], ['wafer', 'Wafer', 'circleSlice8'], ['trans', 'Transistor', 'resistorNodes'], ['router', 'Router', 'routerNetwork'], ['core', 'Processor core', 'cpu64Bit'], ['gchip', 'Graphics chip', 'memory'],
  ['niob', 'Niobium', 'magnet'], ['gold', 'Gold', 'gold'], ['swafer', 'Superconductor', 'circleDouble'], ['qubit', 'Qubit array', 'atomVariant']]);
add('s', 'far', [['msg', 'Message', 'messageTextOutline'], ['answer', 'Answer', 'messageStarOutline']]);
add('t', 'far', [['patch', 'Patch', 'bandage']]);

// ---- files ----
export const TYPES = ['text', 'image', 'sound', 'video', 'program', 'game'];
//                       bytes       £ each        research, for every bit of lab time. lab: how long a lab studies one, so a big file teaches it that much more. reputation. Credit is the size
export const FT = {
  text:    { n: 'Text',    i: 'fileDocument', size: 1e1,  value: 1,      res: 1, lab: 1,   rep: 1, ai: 1000 },
  image:   { n: 'Image',   i: 'image',        size: 1e3,  value: 600,    res: 3, lab: 4,   rep: 6, ai: 500 },
  sound:   { n: 'Sound',   i: 'waveform',     size: 1e5,  value: 6e5,    res: 9, lab: 25,   rep: 36, ai: 300 },
  video:   { n: 'Video',   i: 'filmstrip',    size: 1e7,  value: 1e9,  res: 27, lab: 25,  rep: 216, ai: 120 },
  program: { n: 'Program', i: 'applicationCog', size: 1e9, value: 1e13,   res: 81, lab: 25,  rep: 1296, ai: 40 },
  game:    { n: 'Game',    i: 'controller',   size: 1e11, value: 1e17,   res: 243, lab: 25, rep: 7776, ai: 40 },
};
TYPES.forEach((t, x) => { T['n_' + t] = { id: 'n_' + t, n: FT[t].n + ' neuron', i: 'dotsHexagon', s: 'v', c: C.mind, u: '', t }; FT[t].x = x; });
// marks a file can carry. max: how many times. d: what it does, shown in the guide and when you point at one
export const MARK = {
  scan: { n: 'Checked', i: 'shieldCheck', d: 'Four times the value.' },
  sick: { n: 'Infected', i: 'virus', d: 'Uploading one halves all income for ten seconds.' },
  ver:  { n: 'Verified', i: 'checkDecagram', d: '+1 quality.' },
  bad:  { n: 'Damaged', i: 'fileAlert', d: 'Worth nothing. Can only be rebuilt or fetched again.' },
  sign: { n: 'Signed', i: 'seal', d: 'Twice the value and five times the reputation.' },
  enc:  { n: 'Encoded', i: 'barcode', d: 'Half the processor work, but worth nothing until decoded. Labs and trainers take it as it is.' },
  enh:  { n: 'Enhanced', i: 'chevronUp', i2: 'chevronDoubleUp', i3: 'chevronTripleUp', max: 3, d: '+1 quality each time, but bigger to send.' },
  comp: { n: 'Compressed', i: 'arrowCollapseVertical', max: 3, d: 'Half the size to send, each time.' },
  loss: { n: 'Squashed', i: 'arrowCollapse', max: 3, d: 'A quarter of the size to send each time, but a fifth less quality.' },
  ref:  { n: 'Refined', i: 'filter', d: 'Twice the research.' },
  ana:  { n: 'Pre-read', i: 'textSearch', d: 'Half as much research again.' },
  dist: { n: 'Distilled', i: 'flask', d: 'Twice the neurons.' },
  zip:  { n: 'Zipped', i: 'zipBox', d: 'Ten files in one, for five times the size.' },
  lock: { n: 'Locked', i: 'lock', d: 'Worth a quarter until it is unlocked.' },
  open: { n: 'Unlocked', i: 'lockOpenCheck', d: 'Twice the quality.' },
  seed: { n: 'Shared', i: 'sprout', d: 'Already gave its sharing credit.' },
  tor:  { n: 'Torrent', i: 'shareVariant', d: 'Five times the value.' },
  ai:   { n: 'Machine-made', i: 'robotHappy', d: 'Worth far more: a thousand times for text, forty times for games. But only a tenth of the research and neurons.' },
  stow: { n: 'Stowaway', i: 'horseVariant', d: 'Brings home helper computers instead of reputation, for half the money.' },
  hide: { n: 'Disguised', i: 'dramaMasks', d: 'A stowaway nobody notices: full price again.' },
  dup:  { n: 'Copied', i: 'contentDuplicate', d: 'Can\'t be copied again.' },
  meta: { n: 'Labelled', i: 'tagText', d: '+1 quality.' },
  pol:  { n: 'Polished', i: 'shimmer', d: 'Twice the quality, and it can be enhanced all over again.' },
  perf: { n: 'Perfected', i: 'diamond', d: 'Three times the quality, and it can be enhanced once more.' },
  rel:  { n: 'Relic', i: 'treasureChest', d: 'Ten times the value.' },
  dug:  { n: 'Searched', i: 'shovel', d: 'No relic in this one.' },
  sum:  { n: 'Summarised', i: 'textShort', d: 'Half the size and +1 quality.' },
  vect: { n: 'Traced', i: 'vectorCurve', d: 'A quarter of the size.' },
  ups:  { n: 'Upscaled', i: 'imageSizeSelectLarge', d: 'Twice the quality, twice the size.' },
  mast: { n: 'Mastered', i: 'tuneVertical', d: 'Twice the quality.' },
  den:  { n: 'Cleaned up', i: 'broom', d: '+1 quality.' },
  smo:  { n: 'Smoothed', i: 'filmstripBoxMultiple', d: 'Twice the quality, half as big again.' },
  thu:  { n: 'Cover picture', i: 'imageFrame', d: '+1 quality.' },
  lean: { n: 'Tuned', i: 'feather', d: 'Half the processor work.' },
  slim: { n: 'Slimmed', i: 'scissorsCutting', d: 'Half the size to send.' },
  bal:  { n: 'Balanced', i: 'scaleBalance', d: 'Twice the quality.' },
  dlc:  { n: 'Extra levels', i: 'puzzlePlus', d: 'Twice the value.' },
  ali:  { n: 'From elsewhere', i: 'alien', d: 'Only a very good lab can read it.' },
  hum:  { n: 'Translated', i: 'humanGreeting', d: 'Twice the quality and ten times the value.' },
  // marks on code
  bug:  { n: 'Buggy', i: 'bug', d: 'A quarter of the quality.' },
  test: { n: 'Tested', i: 'bugCheck', d: 'Four times the quality.' },
  tune: { n: 'Optimised', i: 'rocketLaunch', max: 3, d: 'Twice the quality, each time.' },
  com:  { n: 'Commented', i: 'commentText', d: 'Twice the value.' },
  tra:  { n: 'Ported', i: 'translate', d: 'Already copied to another language.' },
};
Object.keys(MARK).forEach((k, x) => { MARK[k].x = x; });
export const CODE = { fix: { n: 'Bug fix', i: 'wrench', value: 1 }, opt: { n: 'Speed-up', i: 'speedometer', value: 2 }, app: { n: 'App', i: 'applicationBrackets', value: 12 }, drv: { n: 'Driver', i: 'usbPort', value: 80 } };
export const VARS = ['bool', 'int', 'float', 'char'], MIXED = ['flags', 'big', 'dec', 'str', 'vec'];
export const PAIR = { 'bool+int': 'flags', 'int+int': 'big', 'float+int': 'dec', 'char+char': 'str', 'float+float': 'vec' };
export const COINS = {
  pebble:  { work: 2e5,  value: 6e3, top: 2 },
  cobble:  { work: 4e7,  value: 2e6, top: 3 },
  boulder: { work: 1.2e10, value: 1e9, top: 5 },
};
// the numbers that set the pace, found by letting a robot play (test/robot.js)
export const TUNE = { net: 2.2, cpu: 4, work: 3, gen: 3000, train: 10000, comp: 3000, rep: 1.5, firm: 1.25, state: 1.25, helper: .5 };
