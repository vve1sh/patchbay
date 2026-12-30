// Everything you can buy, find out, earn or finish. Words and prices; what it does is in rules.js.
import { TYPES, FT } from './data.js';

// ---------- upgrades for money ----------
export const UP = {}; const up = (id, n, i, d, base, grow = 1, max = 1, o = {}) => { UP[id] = { id, n, i, d, base, grow, max, ...o }; };
up('cpu', 'Processor', 'chip', 'Your first processor. It can do things to files that make them worth more.', 600, 1, 1, { gives: ['cpu'], see: 120 });
up('scan', 'Virus checker', 'shieldSearch', 'Checked files are worth four times as much. Half of them turn out to be infected.', 2000, 1, 1, { gives: ['scan', 'bin'], after: 'cpu' });
up('quar', 'Quarantine', 'biohazard', 'Cleans infected files so nothing goes to waste. Comes with folders to join cables.', 9000, 1, 1, { gives: ['quar', 'folder'], after: 'scan' });
up('img', 'Image grabber', 'image', 'Images are a hundred times bigger than text and worth more than that.', 25e3, 1, 1, { gives: ['dl_image'], see: 5e3 });
up('order', 'Order desk', 'clipboardText', 'People ask for files. Finished orders pay in sparks.', 6e4, 1, 1, { gives: ['order'], see: 2e4 });
up('rent', 'Number cruncher', 'calculatorVariant', 'Rents out clock speed you have left over.', 15e4, 1, 1, { gives: ['rent'], see: 6e4 });
up('switch', 'Network switch', 'lan', 'Joins all your internet lines into one fast stream, a tenth faster for every extra line.', 1e6, 1, 1, { gives: ['switch'], see: 3e5 });
up('cswitch', 'Processor switch', 'lan', 'Joins the cores of all your processors into one fast stream, a tenth faster for every extra processor.', 3e6, 1, 1, { gives: ['cswitch'], see: 1e6 });
up('panel', 'Patch panel', 'connection', 'Moving cables by itself. A switch takes over all of them in one press, and forgotten plugs get theirs back.', 2.5e7, 1, 1, { after: 'switch' });
up('vac', 'Vaccine lab', 'needle', 'Turns viruses into money, and into immunity: a bit more income for good.', 1.5e6, 1, 1, { gives: ['vaccine'], after: 'quar' });
up('gpu', 'Graphics cards', 'expansionCardVariant', 'Digs for coins, and much more later. Comes with a pebble miner and a stall to sell them.', 2e6, 1, 1, { gives: ['gpu', 'mine_pebble', 'stall'], see: 4e5 });
up('lab', 'Lab', 'microscope', 'Opens the research tree. Labs learn from any file.', 1e7, 1, 1, { gives: ['lab'], see: 2e6 });
up('home', 'Your homelab', 'serverNetwork', 'Three modules that run on real numbers from home: packets, visitors turned away, and downloads.', 5e5, 1, 1, { gives: ['homeline', 'doorman', 'courier'], need: g => !!g.s.home && (g.s.tot.money || 0) > 2e5 });
up('slots', 'Bigger folders', 'folder', 'One more socket on every folder, up to ten.', 2e5, 60, 5, { after: 'quar' });
up('buyer', 'Buyer', 'cartArrowUp', 'Presses Upgrade for you, within a budget that you set.', 1e9, 1, 1, { gives: ['buyer'], see: 1e8 });
up('snd', 'Sound grabber', 'waveform', 'A hundred times bigger again, and more than worth it.', 5e09, 1, 1, { gives: ['dl_sound'], see: 2.5e08 });
up('vid', 'Video grabber', 'filmstrip', 'Now you need some real bandwidth.', 5e16, 1, 1, { gives: ['dl_video'], see: 2.5e15 });
up('prg', 'Program grabber', 'applicationCog', 'A gigabyte each. Can be tuned and slimmed.', 2e22, 1, 1, { gives: ['dl_program'], see: 1e21 });
up('gam', 'Game grabber', 'controller', 'The biggest files there are.', 2e34, 1, 1, { gives: ['dl_game'], see: 1e33 });
const PB = { text: 60, image: 2e4, sound: 4e9, video: 3e14, program: 1e21, game: 1e29 };
for (const t of TYPES) up('p_' + t, 'Better ' + FT[t].n.toLowerCase() + (t === 'text' || t === 'sound' || t === 'video' ? '' : 's'), FT[t].i, `Every ${FT[t].n.toLowerCase()} file is worth a fifth more.`, PB[t], 4, 400, { prem: t });
up('desk', 'Bigger desk', 'arrowExpandAll', 'Room for ten more modules.', 4e4, 9, 30, { see: 5e3 });
up('line', 'Another internet line', 'web', 'One more line into the house.', 1e6, 1e7, 3, { see: 3e4 });
up('cpus', 'Another processor', 'chip', 'One more processor.', 6e6, 1e6, 3, { see: 1e6 });
up('hype', 'Coin fever', 'trendingUp', 'All coins are worth a fifth more.', 3e6, 3, 300, { after: 'gpu' });
up('floor', 'Bigger factory', 'factory', 'Floor space for five more machines.', 1e39, 5, 60, { need: g => g.s.rs.r_shop });

// ---------- research ----------
export const BRANCH = { net: ['Speed', '#38bdf8'], coin: ['Coins', '#fcd34d'], file: ['Files', '#2dd4bf'], lab: ['Labs', '#7dd3fc'], hack: ['The Range', '#a3e635'], code: ['Code', '#818cf8'], ai: ['Machine mind', '#c084fc'], fab: ['Factory', '#e0b088'], far: ['Visitors', '#f472b6'] };
export const RS = {}; let br = ''; // later research costs more than what is written here: labs learn faster since 0.4.4, and this keeps the long game as long as it was
const late = c => c > 5e14 ? +(c * Math.min(60, (c / 5e14) ** .25)).toPrecision(2) : c;
const rs = (id, n, i, d, c, need, o = {}) => { if (!o.cur) c = late(c); RS[id] = { id, b: br, n, i, d, c, need: need ? [].concat(need) : [], max: 1, grow: 1, cur: 'research', ...o }; };
br = 'net';
rs('r_mix', 'Joining cores', 'sitemap', 'The clock mixer: five cores in, and share them out as you like.', 15, null, { gives: ['mix_clock'] });
rs('r_route', 'Routing', 'routerNetwork', 'Mixers for download and upload speed.', 60, 'r_mix', { gives: ['mix_down', 'mix_up'] });
rs('r_swap', 'Swapping lines', 'swapHorizontalBold', 'Too much download speed? Turn it into upload speed.', 40000, 'r_route', { gives: ['swap'] });
rs('r_line', 'More lines', 'web', 'One more internet line each time.', 1e5, 'r_route', { max: 4, grow: 1e7 });
rs('r_fast', 'Better protocol', 'speedometer', 'Internet lines are a quarter faster each time.', 400, 'r_route', { max: 20, grow: 40 });
rs('r_over', 'Faster cores', 'chip', 'Processors are a quarter faster each time.', 300, 'r_mix', { max: 20, grow: 40 });
rs('r_cpu', 'More processors', 'chip', 'One more processor each time.', 4000, 'r_over', { max: 4, grow: 1e6 });
rs('r_sched', 'Helping hand', 'handshake', 'Graphics cards can help the processor.', 400, 'r_mix', { gives: ['sched'] });
rs('r_mixg', 'Joining cards', 'sitemap', 'The GPU mixer.', 900, 'r_sched', { gives: ['mix_gpu'] });
rs('r_card', 'Faster cards', 'expansionCardVariant', 'Graphics cards are a quarter faster each time.', 800, 'r_sched', { max: 20, grow: 40 });
rs('r_gpu', 'More card racks', 'expansionCardVariant', 'Room for one more set of graphics cards each time.', 3e4, 'r_card', { max: 4, grow: 1e6 });
br = 'coin';
rs('r_cobble', 'Cobbles', 'hexagonOutline', 'A bigger coin with a wilder price.', 2500, 'r_mixg', { gives: ['mine_cobble'] });
rs('r_boulder', 'Boulders', 'octagon', 'The heaviest coin of all.', 1e09, 'r_cobble', { gives: ['mine_boulder'] });
rs('r_top', 'Wild market', 'trendingUp', 'Every coin can go up by another 100% of its normal price.', 2e4, 'r_cobble', { max: 3, grow: 2000 });
rs('r_rent', 'Card rental', 'cashClock', 'Rent out graphics cards you have left over.', 2e08, 'r_mixg', { gives: ['rentgpu'] });
br = 'file';
rs('r_check', 'Verifying', 'checkDecagram', 'Find out which files arrived whole. Those get more quality.', 120, null, { gives: ['check'] });
rs('r_rebuild', 'Rebuilding', 'puzzle', 'Two damaged files make one good one.', 2000, 'r_check', { gives: ['rebuild'] });
rs('r_careful', 'Careful checking', 'magnifyScan', 'Four out of a hundred fewer files get damaged, each time.', 2e6, 'r_rebuild', { max: 4, grow: 1000 });
rs('r_comp', 'Compression', 'arrowCollapseVertical', 'Half the size to send, up to three times.', 2000, 'r_check', { gives: ['comp'] });
rs('r_loss', 'Squashing', 'arrowCollapse', 'Even smaller, if you don\'t mind losing a little.', 2.5e09, 'r_comp', { gives: ['loss'] });
rs('r_comp3', 'Triple compression', 'archiveArrowDown', 'All three in one module.', 1e10, 'r_loss', { gives: ['comp3'] });
rs('r_sign', 'Signing', 'seal', 'Twice the value, five times the reputation.', 6000, 'r_check', { gives: ['sign'] });
rs('r_enc', 'Encoding', 'barcode', 'Half the processor work on the way.', 1.2e05, 'r_sign', { gives: ['enc', 'dec'] });
rs('r_enh', 'Enhancing', 'chevronUp', 'Better quality, up to three times.', 4e05, 'r_sign', { gives: ['enh'] });
rs('r_enh3', 'Triple enhancing', 'chevronTripleUp', 'All three in one module.', 1.5e11, 'r_enh', { gives: ['enh3'] });
rs('r_label', 'Labels', 'tagText', 'A text file about another file.', 4e11, 'r_enh3', { gives: ['label'] });
rs('r_text', 'Summaries', 'textShort', 'Shorter and better text.', 2e09, 'r_enh', { gives: ['sum'] });
rs('r_image', 'Tracing', 'vectorCurve', 'Images made of lines: a quarter of the size.', 1.5e10, 'r_text', { gives: ['trace'] });
rs('r_sound', 'Clean sound', 'broom', 'Takes the noise out.', 1.5e12, 'r_image', { gives: ['clean'] });
rs('r_up', 'Upscaling', 'imageSizeSelectLarge', 'Twice the quality for images and video.', 4e13, 'r_sound', { gives: ['upscale'] });
rs('r_master', 'Mastering', 'tuneVertical', 'Twice the quality for sound.', 3e14, 'r_up', { gives: ['master'] });
rs('r_video', 'Covers and smooth frames', 'filmstripBoxMultiple', 'A cover picture and the frames in between.', 3e19, 'r_master', { gives: ['cover', 'smooth'] });
rs('r_prog', 'Lean programs', 'feather', 'Lighter and smaller programs.', 8e21, 'r_video', { gives: ['lean', 'slim'] });
rs('r_game', 'Game making', 'puzzlePlus', 'Balance, and extra levels.', 8e25, 'r_prog', { gives: ['balance', 'levels'] });
rs('r_share', 'Torrents', 'sprout', 'Share what you have, and take files that are worth five times as much.', 1e12, 'r_comp3', { gives: ['seeder', 'tracker', 'leech'] });
rs('r_torrent', 'Zips and locks', 'zipBox', 'Torrents can be zipped (ten in one) or locked (worth more once open).', 4e14, 'r_share', { gives: ['unzip', 'unlock'] });
rs('r_relic', 'Digging for relics', 'treasureChest', 'One in ten files is worth ten times as much.', 3e18, 'r_label', { gives: ['relic'] });
rs('r_polish', 'Polishing', 'shimmer', 'Twice the quality, and room for three more enhancements.', 1e20, 'r_relic', { gives: ['polish'] });
rs('r_perfect', 'Perfection', 'diamond', 'Three times the quality on top.', 1.2e22, 'r_polish', { gives: ['perfect'] });
br = 'lab';
rs('r_lab', 'More labs', 'microscope', 'One more lab each time.', 200, null, { max: 6, grow: 1200 });
rs('r_quick', 'Quicker labs', 'speedometer', 'Labs work a third faster each time.', 500, 'r_lab', { max: 20, grow: 40 });
rs('r_refine', 'Refining', 'filter', 'Twice the research from the same file.', 4e07, 'r_quick', { gives: ['refine'] });
rs('r_ana', 'Pre-reading', 'textSearch', 'Half as much research again.', 4e12, 'r_refine', { gives: ['preread'] });
rs('r_think', 'Insight', 'thoughtBubble', 'The think tank. It opens the Insight tree.', 1e13, 'r_ana', { gives: ['think'] });
br = 'hack';
rs('r_hack', 'The Range', 'shieldSword', 'Test how safe your clients are. Their reports bring in more money.', 20000, 'r_check', { gives: ['hdesk', 'strike', 'foothold', 't_firm'] });
rs('r_dmg', 'Sharper tools', 'sword', 'Strikes and footholds are a fifth stronger each time.', 4e4, 'r_hack', { max: 40, grow: 12 });
rs('r_state', 'State tests', 'bank', 'Ministries. Their briefings make labs smarter.', 2.5e06, 'r_hack', { gives: ['t_state', 'mix_hack'] });
rs('r_ghost', 'Ghost step', 'ghost', 'Through the firewall instead of against it.', 5e08, 'r_state', { gives: ['ghost'] });
rs('r_lucky', 'Lucky shots', 'clover', 'Sometimes a hit lands three times as hard.', 2.5e09, 'r_ghost', { gives: ['lucky'] });
rs('r_bank', 'Banks', 'safeSquare', 'Every vault pays sparks.', 4e09, 'r_state', { gives: ['t_bank'] });
rs('r_barb', 'Barbed strikes', 'arrowProjectile', 'Strikes that leave something behind.', 2.5e11, 'r_lucky', { gives: ['barb'] });
rs('r_stow', 'Stowaways', 'horseVariant', 'Viruses can bring home helper computers. They make all your hardware faster.', 8e11, 'r_barb', { gives: ['stow'] });
rs('r_coil', 'Coils', 'arrowExpandHorizontal', 'Hold back, then let go.', 2e12, 'r_barb', { gives: ['coil'] });
rs('r_probe', 'Weak spots', 'targetVariant', 'Look first, hit later.', 2.5e13, 'r_coil', { gives: ['probe'] });
rs('r_fork', 'Forks', 'callSplit', 'One hit, three targets.', 2e14, 'r_probe', { gives: ['fork'] });
rs('r_mask', 'The Stranger', 'incognito', 'Somebody is watching you practise.', 8e16, 'r_fork', { gives: ['t_mask'] });
rs('r_roots', 'Deep roots', 'forest', 'Footholds that survive the test.', 6e17, 'r_mask', { gives: ['roots'] });
rs('r_streak', 'Winning streaks', 'fire', 'Stronger with every win in a row.', 3e20, 'r_roots', { gives: ['streak'] });
rs('r_dojo', 'Dojo', 'karate', 'Range insight for the Insight tree.', 1e14, 'r_probe', { gives: ['dojo'] });
br = 'code';
rs('r_code', 'Writing code', 'codeTags', 'Your own code desk. Start small: variables, and a first speed-up.', 3e10, 'r_enc', { gives: ['cdesk', 'var', 'comb', 'w_opt', 'commit', 'old'] });
rs('r_build', 'Building', 'hammerWrench', 'Put your code to work.', 6e10, 'r_code', { gives: ['build', 'mix_code'] });
rs('r_debug', 'Debugging', 'bugCheck', 'Old code is quick to find. Now it can be fixed too.', 5e11, 'r_code', { gives: ['w_fix', 'debug'] });
rs('r_list', 'Lists', 'codeBrackets', 'Four of the same in a list. Enough for an app.', 3e12, 'r_build', { gives: ['list', 'w_app'] });
rs('r_tune', 'Optimising', 'rocketLaunch', 'Speed-ups that make other code better.', 6e12, 'r_list', { gives: ['tune'] });
rs('r_com', 'Comments', 'commentText', 'Say what it does.', 1.5e13, 'r_tune', { gives: ['comment'] });
rs('r_index', 'Indexes', 'codeBraces', 'Look things up by name. Enough for a driver.', 1e15, 'r_com', { gives: ['index', 'w_drv'] });
rs('r_school', 'Code school', 'schoolOutline', 'Code insight for the Insight tree.', 3e14, 'r_com', { gives: ['school'] });
rs('r_port', 'Porting', 'translate', 'The same code twice.', 1.2e19, 'r_index', { gives: ['port'] });
rs('r_tune3', 'Triple optimising', 'rocketLaunchOutline', 'All three in one module.', 1e21, 'r_port', { gives: ['tune3'] });
br = 'ai';
rs('r_ai', 'Machine learning', 'brain', 'Train on text, then let a machine write it.', 8e14, 'r_code', { gives: ['trainer', 'gen_text'] });
rs('r_distil', 'Distilling', 'flask', 'Twice the neurons from the same file.', 6e15, 'r_ai', { gives: ['distil'] });
rs('r_read', 'Language model', 'forum', 'Learns to read.', 1.2e17, 'r_distil', { gives: ['m_text'] });
rs('r_gimg', 'Machine-made images', 'image', 'The image generator.', 2e16, 'r_ai', { gives: ['gen_image'] });
rs('r_blend', 'Blending skills', 'blender', 'Two skills make a new one.', 2e19, 'r_read', { gives: ['blend'] });
rs('r_cprg', 'Composing programs', 'autoFix', 'A thousand texts, one program.', 3e21, 'r_blend', { gives: ['c_program'] });
rs('r_pic', 'Picture model', 'palette', 'Learns to see, which is a help in the lab too.', 1e18, 'r_gimg', { gives: ['m_image', 'see_lab'] });
rs('r_gsnd', 'Machine-made sound', 'waveform', 'The sound generator.', 4e17, 'r_gimg', { gives: ['gen_sound'] });
rs('r_voice', 'Voice model', 'microphone', 'Learns to hear.', 5e19, 'r_gsnd', { gives: ['m_sound'] });
rs('r_gvid', 'Machine-made video', 'filmstrip', 'The video generator.', 6e18, 'r_gsnd', { gives: ['gen_video'] });
rs('r_cvid', 'Composing video', 'autoFix', 'Images and sound become video.', 1.5e22, ['r_voice', 'r_blend'], { gives: ['c_video'] });
rs('r_gprg', 'Machine-made programs', 'applicationCog', 'The program generator.', 6e20, 'r_gvid', { gives: ['gen_program'] });
rs('r_ggam', 'Machine-made games', 'controller', 'The game generator.', 1.5e23, 'r_gprg', { gives: ['gen_game'] });
rs('r_cgam', 'Composing games', 'autoFix', 'Programs and video become a game.', 8e24, ['r_cvid', 'r_cprg'], { gives: ['c_game'] });
rs('r_mind', 'The Mind', 'headSnowflake', 'All neurons together. It wakes up.', 2e26, ['r_ggam', 'r_read'], { gives: ['synth', 'mindcore', 'mix_mind', 'focus'] });
rs('r_prompt', 'Working together', 'robotHappy', 'Let the mind help with code and on the Range.', 6e26, 'r_mind', { gives: ['prompt', 'hackmind'] });
br = 'fab';
rs('r_oc', 'Overclocking', 'speedometer', 'Faster than the box says. Mind the heat.', 4e19, 'r_gpu', { gives: ['oc', 'sink'] });
rs('r_parts', 'Loose parts', 'truckDelivery', 'Buy routers, cores and chips and fit them in your machines. It never stops helping.', 2e22, 'r_oc', { gives: ['import'] });
rs('r_shop', 'Your own factory', 'factory', 'Why buy what you can make?', 2.5e23, 'r_parts', { gives: ['mine_cu', 'mine_oil', 'mine_qz', 'mine_sand', 'press', 'mill', 'refinery', 'poly', 'solder', 'purify', 'grow', 'cut', 'a_router', 'a_core', 'a_chip'] });
rs('r_work', 'Better machines', 'cogs', 'All machines work a third faster each time.', 1.5e25, 'r_shop', { max: 20, grow: 20 });
rs('r_freeze', 'Freezers', 'snowflakeThermometer', 'Serious cooling.', 8e22, 'r_oc', { gives: ['freezer'] });
rs('r_power', 'Power', 'lightningBolt', 'Sun and wind. Every watt makes the factory faster.', 4e25, 'r_shop', { gives: ['solar', 'wind', 'dynamo', 'grid', 'wires'] });
rs('r_steam', 'Steam', 'kettleSteam', 'Coal, water and a turbine.', 2.5e26, 'r_power', { gives: ['coaldig', 'pump', 'boiler', 'turbine', 'pipe'] });
rs('r_split', 'Splitting atoms', 'radioactive', 'A lot of steam from a little uranium.', 1.2e27, 'r_steam', { gives: ['uranium', 'boronmine', 'fission', 'pump2'] });
rs('r_sun', 'A little sun', 'whiteBalanceSunny', 'What the sun does, on your factory floor.', 5e28, 'r_split', { gives: ['heavyw', 'electro', 'evap', 'activate', 'fusion'] });
rs('r_quantum', 'Quantum', 'atomVariant', 'Qubits do one job in no time at all.', 4e26, 'r_shop', { gives: ['superc', 'qubits', 'qproc'] });
rs('r_qgpu', 'Quantum graphics', 'swapHorizontalBold', 'The same for anything that needs a graphics card.', 1e28, 'r_quantum', { gives: ['qgpu'] });
br = 'far';
rs('r_far', 'Somebody is calling', 'alien', 'Write to them. Wait. Read what comes back.', 2e28, ['r_mind'], { gives: ['pen', 'rift', 'listen', 'alidec'] });
rs('r_human', 'Interpreting', 'humanGreeting', 'What they send is worth a fortune, once people can read it.', 2.5e28, 'r_far', { gives: ['human'] });
rs('r_hole', 'Heat hole', 'imageFilterTiltShift', 'Cooling is no longer a problem.', 2e5, 'r_far', { cur: 'xeno', gives: ['heathole'] });
rs('r_hatch', 'Hatching', 'egg', 'Files that make more files.', 1e6, 'r_hole', { cur: 'xeno', gives: ['hatch'] });
rs('r_warp', 'Folding distance', 'orbitVariant', 'Uploading takes no time any more.', 1e7, 'r_hatch', { cur: 'xeno', gives: ['warp'] });
rs('r_patch', 'The source', 'bandage', 'They sent you the source of the universe. It has never been restarted, and it is badly out of date.', 2e7, 'r_far', { cur: 'xeno', gives: ['compiler'] });

// ---------- skills: three small trees, each with its own points ----------
export const SK = {}; let tr = ''; const sk = (id, n, i, d, cur, c, max = 1, grow = 0, o = {}) => { SK[id] = { id, tree: tr, n, i, d, cur, c, max, grow, ...o }; };
tr = 'range';
sk('s_hit', 'Heavy hands', 'swordCross', 'Strikes are 10% harder each time.', 'hp', 1, 50);
sk('s_rot', 'Green fingers', 'anchor', 'Footholds are 10% stronger each time.', 'hp', 1, 50);
sk('s_beat', 'Quick', 'metronome', 'The beat is 4% faster each time.', 'hp', 1, 20);
sk('s_time', 'Patience', 'timerOutline', 'One more second for every test, each time.', 'hp', 4, 5);
sk('s_spoil', 'Good reports', 'domain', 'Reports and briefings are worth twice as much.', 'hp', 5, 1);
sk('s_spec', 'Gardener', 'forest', 'Footholds twice as strong, strikes 40% weaker.', 'hp', 4, 1);
sk('s_luck', 'Lucky charm', 'clover', 'Lucky shots come 3% more often each time.', 'hp', 1, 10);
sk('s_luckm', 'Luckier still', 'cards', 'Lucky shots land half as hard again, each time.', 'hp', 2, 8);
sk('s_coil', 'Tight spring', 'arrowExpandHorizontal', 'Coils let go after two hits instead of three.', 'hp', 4, 1);
sk('s_xp', 'Quick learner', 'school', 'A quarter more experience each time.', 'hp', 2, 12);
sk('s_auto', 'Bold', 'stairsUp', 'Tests climb sooner by themselves, and lose less when they fall.', 'hp', 2, 1);
tr = 'code';
sk('c_work', 'Lighter work', 'feather', 'Everything a processor or graphics card does to a file takes 6% less work.', 'optp', 1, 12, .5);
sk('c_lab', 'Tidy labs', 'microscope', 'Labs work 15% faster each time.', 'optp', 1, 20, .5);
sk('c_net', 'Better packets', 'web', 'Internet lines are 10% faster each time.', 'optp', 1, 20, .5);
sk('c_code', 'Good habits', 'codeTags', 'A quarter more coding speed each time.', 'optp', 1, 20, .5);
sk('c_beat', 'Scripts', 'metronome', 'The beat on the Range is 5% faster each time.', 'optp', 2, 10, 1);
sk('c_cost', 'Thrift', 'piggyBank', 'Upgrades for money cost 3% less each time.', 'optp', 2, 10, 1);
sk('a_refetch', 'Second fetch', 'cloudSync', 'Repairs damaged files by downloading just the broken bit.', 'appp', 1, 1, 0, { gives: ['refetch'] });
sk('a_fixes', 'Many fixes', 'toolbox', 'Six bug fixes in one go.', 'appp', 1, 1, 0, { gives: ['w_fixes'] });
sk('a_hide', 'Disguiser', 'dramaMasks', 'Stowaways nobody notices.', 'appp', 2, 1, 0, { gives: ['hide'] });
sk('a_copy', 'Copier', 'contentDuplicate', 'One file in, two out.', 'appp', 4, 1, 0, { gives: ['copier'] });
sk('a_debug', 'Better debugger', 'bugCheck', 'The debugger works 8% more often each time.', 'appp', 1, 4, 1);
sk('a_order', 'Good name', 'clipboardText', 'Every finished order adds 1% to all income.', 'appp', 3, 1);
tr = 'insight';
sk('i_money', 'Sense for business', 'cashMultiple', 'Half as much income again, each time.', 'techp', 1, 60, .34);
sk('i_lab', 'Method', 'microscope', 'Half as much research again, each time.', 'techp', 1, 40, .5);
sk('i_hard', 'Electronics', 'chip', 'All hardware a quarter faster, each time.', 'techp', 1, 40, .5);
sk('i_line', 'Fibre', 'web', 'One more internet line.', 'techp', 3, 2, 5);
sk('i_cpu', 'Rack space', 'chip', 'One more processor.', 'techp', 3, 2, 5);
sk('i_gpu', 'Cooling fans', 'expansionCardVariant', 'One more set of graphics cards.', 'techp', 3, 2, 5);
sk('i_relic', 'Archaeology', 'treasureChest', 'Relics are 3% more likely each time.', 'techp', 2, 5, 1);
sk('i_hack', 'Red team', 'shieldSword', 'All hits on the Range half as hard again, each time.', 'hacki', 1, 40, .34);
sk('i_rep', 'Good reputation', 'heart', 'Half as much reputation and as many helpers again, each time.', 'hacki', 1, 20, .5);
sk('i_spoil', 'Better clients', 'domain', 'Half as many reports and briefings again, each time.', 'hacki', 1, 20, .5);
sk('i_code', 'Flow', 'codeTags', 'Half as much coding speed again, each time.', 'codei', 1, 40, .34);
sk('i_contrib', 'Teamwork', 'sourceCommit', 'Half as much contribution again, each time.', 'codei', 1, 40, .5);
sk('i_neuron', 'Deep learning', 'dotsHexagon', 'Half as many neurons again, each time.', 'codei', 1, 40, .34);

// ---------- what sparks buy. These stay after a reboot ----------
export const PK = {}; const pk = (id, k, n, i, d, c, max = 1, grow = 0, o = {}) => { PK[id] = { id, k, n, i, d, c, max, grow, ...o }; };
pk('k_auto', 'module', 'Auto collector', 'robotVacuum', 'Puts everything you earn straight in your pocket.', 20, 1, 0, { gives: ['auto'] });
pk('k_valve', 'module', 'Valve and storage box', 'valve', 'Let through as much as you want, or keep things for later.', 30, 1, 0, { gives: ['valve', 'vault'] });
pk('k_broker', 'module', 'Coin broker', 'accountCash', 'Sells coins by itself at the price you set.', 90, 1, 0, { gives: ['broker'], need: g => g.s.up.gpu });
pk('k_steady', 'module', 'Steady miner', 'cashSync', 'Digs money directly.', 80, 1, 0, { gives: ['mine_steady'], need: g => g.s.up.gpu });
pk('k_guard', 'module', 'All-in-one guard', 'shieldStar', 'Virus checker and quarantine in one.', 120, 1, 0, { gives: ['guard'], need: g => g.s.up.quar });
pk('k_manager', 'module', 'Download manager', 'downloadMultiple', 'Every kind of file from one module.', 150, 1, 0, { gives: ['manager'], need: g => g.s.up.img });
pk('k_ide', 'module', 'Big editor', 'microsoftVisualStudioCode', 'All four kinds of variables from one module.', 120, 1, 0, { gives: ['ide'], need: g => g.s.rs.r_code });
pk('k_desk', 'perk', 'Extra desk', 'arrowExpandAll', 'Room for twenty more modules.', 40, 12, 20);
pk('k_all', 'perk', 'Better everything', 'chip', 'All hardware a quarter faster.', 60, 10, 40);
pk('k_cheap', 'perk', 'Haggling', 'piggyBank', 'Upgrades for money cost 4% less.', 50, 10, 25);
pk('k_luck', 'perk', 'Magnet', 'magnet', 'Every spark you catch is worth two more.', 15, 10, 10);
pk('k_rest', 'perk', 'Night shift', 'weatherNight', 'Your time away counts for half as much again, and more of it can be saved up.', 40, 6, 30);
pk('k_line', 'perk', 'Neighbour\'s line', 'web', 'One more internet line.', 200, 2, 200);
pk('k_cpu', 'perk', 'Second-hand server', 'server', 'One more processor.', 200, 2, 200);
pk('k_lab', 'perk', 'Garden shed', 'microscope', 'One more lab.', 200, 2, 200);
pk('k_floor', 'perk', 'Basement', 'factory', 'Floor space for ten more machines.', 100, 10, 50, { need: g => g.s.rs.r_shop });
pk('k_market', 'perk', 'Good supplier', 'truckDelivery', 'Importers have twice as much in stock.', 100, 6, 100, { need: g => g.s.rs.r_parts });
pk('k_shop', 'perk', 'Oil and grease', 'cogs', 'The factory works a third faster.', 80, 10, 40, { need: g => g.s.rs.r_shop });
pk('k_quant', 'perk', 'Steady hands', 'atomVariant', 'Room for one more quantum core than usual.', 300, 2, 200, { need: g => g.s.rs.r_quantum });
export const BOOST = { money: ['Income', 'cashMultiple', 8], res: ['Research', 'atom', 8], hard: ['Hardware', 'chip', 12], hack: ['The Range', 'shieldSword', 8], code: ['Code', 'codeTags', 8], shop: ['Factory', 'factory', 12] };      // twice as much for ten minutes
export const SERVICE = { range: ['Range points back', 'Take back every range point you spent and choose again.', 30], insight: ['Insight back', 'Take back all insight you spent and choose again.', 60] };

// ---------- orders ----------
const fine = v => !v.m.sick && !v.m.bad && !v.m.lock && !v.m.zip;
export const ORD = [
  ['plain', '{} files', 100, 15, fine, 'Any will do, as long as they\'re whole and healthy'], ['clean', 'checked {} files', 1e3, 20, v => v.m.scan && fine(v), 'Through a virus checker'], ['ver', 'verified {} files', 1e4, 20, v => v.m.ver && fine(v), 'Through a verifier'],
  ['bad', 'damaged {} files', 1e4, 20, v => v.m.bad, 'Somebody collects them'], ['comp', 'triple compressed {} files', 1e5, 25, v => v.m.comp === 3 && fine(v), 'Three compressions'], ['zip', 'zipped {} files', 1e6, 25, v => v.m.zip, 'Straight from a torrent'],
  ['open', 'unlocked {} files', 1e8, 25, v => v.m.open && fine(v), 'Locked first, then opened'], ['enh', 'triple enhanced {} files', 1e12, 35, v => v.m.enh === 3 && fine(v), 'Three enhancements'], ['ai', 'machine-made {} files', 1e13, 35, v => v.m.ai && fine(v), 'From a generator or a composer'],
];

// ---------- rules for the next universe, paid with patches ----------
export const RULE = {
  zip: ['Everything is zipped', 'zipBox', 5, 'Every download arrives zipped: ten files in one, once you unzip it. Unzippers are known from the start.'],
  lock: ['Locked doors', 'lock', 5, 'Every download arrives locked. Unlockers are known from the start.'],
  flu: ['Flu season', 'virus', 5, 'Every file you check turns out infected. Helper computers do five times as much.'],
  gold: ['Golden age', 'treasureChest', 5, 'Three in ten files are relics. Machine-made files are worth a quarter.'],
  hand: ['Made by hand', 'handHeart', 10, 'Generators and composers stand still. Everything else is worth a hundred times as much.'],
  nofab: ['No factories', 'factory', 10, 'Nobody makes or sells parts. Lines, processors and cards have no highest level any more.'],
  under: ['Underground', 'shareVariant', 10, 'Only torrents get paid, at ten times the price.'],
  dead: ['Quiet internet', 'robotHappy', 20, 'Grabbers get a hundredth of the speed. Machine-made files are worth twenty times as much.'],
  busy: ['Busy internet', 'web', 20, 'Ten times the download speed, a tenth of the graphics cards\' speed.'],
  pipe: ['One big pipe', 'pipe', 20, 'Only one internet line. It is fifty times as fast.'],
  mixb: ['A bit of everything', 'shapeOutline', 20, 'Selling one kind of file pays a tenth. Selling all six at once pays thirty times as much.'],
  far: ['Everybody is calling', 'alien', 20, 'Visitors are known from the start and any lab can read them. Other files are worth a tenth.'],
  one: ['One of each', 'numeric1Box', 30, 'Only one of every machine, but all hardware is a thousand times as fast.'],
};
