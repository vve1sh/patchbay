// Awards pay sparks, once. And the list of next steps that shows a new player the way.
import { TYPES } from './data.js';
import { RS, SK, ORD } from './content.js';
export const AWARD = []; const a = (id, n, i, d, pay, test, prog) => AWARD.push({ id, n, i, d, pay, test, prog });
const c = k => g => g.s.cnt[k] || 0, has = (k, n = 1) => g => (g.s.cnt[k] || 0) >= n, tot = (k, n) => g => (g.s.tot[k] || 0) >= n, node = (t, f) => g => { for (const n of g.N.values()) if (n.t === t && f(n)) return true; return false; };
a('first', 'Hello, world', 'cloudUpload', 'Upload your first file.', 10, has('ups'));
a('m3', 'Pocket money', 'cashMultiple', 'Earn £1,000.', 10, tot('money', 1e3));
a('m6', 'Millionaire', 'cashMultiple', 'Earn a million.', 20, tot('money', 1e6));
a('m9', 'Billionaire', 'cashMultiple', 'Earn a billion.', 25, tot('money', 1e9));
a('m15', 'More than there is', 'cashMultiple', 'Earn 1.00aa. There is not that much money in the world.', 30, tot('money', 1e15));
a('m24', 'What do you even buy', 'cashMultiple', 'Earn 1.00ad.', 50, tot('money', 1e24));
a('m36', 'Economy? What economy', 'cashMultiple', 'Earn 1.00ah.', 75, tot('money', 1e36));
a('m50', 'Money printer', 'cashMultiple', 'Earn 100al.', 100, tot('money', 1e50));
a('sick', 'Achoo', 'virus', 'Upload an infected file. Oops.', 10, has('sick'));
a('collect', 'Rattling tin', 'handCoin', 'Press Collect twenty times.', 10, has('collects', 20));
a('caught', 'Quick hands', 'creation', 'Catch ten sparks from the desk.', 20, has('caught', 10));
a('caught101', 'A hundred and one', 'creation', 'Catch 101 sparks from the desk.', 100, has('caught', 101));
a('group', 'Tidy desk', 'selectGroup', 'Have groups in five different colours.', 25, g => new Set(g.s.groups.map(b => b.c)).size >= 5);
a('print', 'Architect', 'floorPlan', 'Save a blueprint.', 20, g => g.s.prints.length > 0);
a('cables', 'Spaghetti', 'noodles', 'Have 200 cables plugged in at once.', 40, g => g.L.length >= 200);
a('n100', 'Quite the setup', 'desk', '100 modules on one desk.', 30, g => g.size() >= 100);
a('n300', 'Is there a desk under here?', 'desk', '300 modules on one desk.', 100, g => g.size() >= 300);
a('six', 'Full house', 'cloudDownload', 'Have all six grabbers working at the same time.', 100, g => TYPES.every(t => { for (const n of g.N.values()) if (n.t === 'dl_' + t && n.rate > 0) return true; return g.s.pk.k_manager && [...g.N.values()].some(n => n.t === 'manager' && n.O.length === 6 && n.O.every(o => o.fl > 0)); }));
a('order1', 'At your service', 'clipboardText', 'Finish an order.', 10, has('orders'));
for (const [t, w] of Object.entries({ text: 'Avid reader', image: 'Art dealer', sound: 'Record shop', video: 'Film distributor', program: 'Software house', game: 'Arcade' })) a('od_' + t, w, 'clipboardCheck', `Finish every order for ${t === 'sound' || t === 'text' || t === 'video' ? t : t + 's'}.`, 60, g => ORD.every(o => g.s.od['x_' + o[0] + '_' + t]));
a('orders', 'Customer of the year', 'trophy', 'Finish every order there is.', 250, has('orders', 54), c('orders'));
a('marks', 'Well travelled', 'passport', 'Upload a file with ten marks on it.', 75, has('marks10'));
a('tiny', 'Pocket size', 'arrowCollapse', 'Upload a file that is compressed and squashed as far as it goes.', 50, has('tiny'));
a('relic', 'In a museum', 'treasureChest', 'Upload a relic.', 40, has('relics'));
a('perf', 'Nothing left to add', 'diamond', 'Upload a perfected file.', 100, has('perf'));
a('stow', 'Free ride', 'horseVariant', 'Upload a file with a stowaway.', 25, has('stow'));
a('top', 'Top of the market', 'trendingUp', 'Sell a coin within a whisker of its highest price.', 40, has('topsale'));
a('range', 'Permission granted', 'shieldSword', 'Win your first test on the Range.', 20, has('wins'));
a('hat', 'Hat trick', 'numeric3Circle', 'Win three tests within one second.', 60, g => { const w = g.wins || []; return w.length >= 3 && w[w.length - 1] - w[w.length - 3] <= 1.001; });
a('banks', 'Vault collector', 'safeSquare', 'Get into ten bank vaults.', 60, node('t_bank', n => n.st.best >= 10));
a('deep', 'Very thorough', 'stairsUp', 'Win a test at level 50.', 75, has('deep', 50));
a('commit', 'It compiles', 'sourceCommit', 'Commit some code.', 20, has('commits'));
a('sloppy', 'It works on my machine', 'bug', 'Commit code with a bug in it.', 10, has('sloppy'));
a('clean', 'Beautiful code', 'codeTagsCheck', 'Commit code that is tested, commented and optimised three times.', 100, has('clean'));
a('school', 'Eureka', 'lightbulbOn', 'Get your first insight.', 40, g => (g.s.tot.techp || 0) + (g.s.tot.hacki || 0) + (g.s.tot.codei || 0) > 0);
a('ai', 'Did a robot write this?', 'robotHappy', 'Upload a machine-made file.', 50, has('ais'));
a('will', 'I\'m afraid I can\'t do that', 'headCog', 'Blend a will of its own.', 60, node('blend', n => n.O[0]?.val > 0 && n.O[0].k === 'will'));
a('mind', 'It\'s awake', 'headSnowflake', 'Wake up the Mind.', 100, node('mindcore', n => n.l >= 1));
a('oc', 'This one goes to eleven', 'speedometer', 'Run an overclocker at ten times the speed.', 60, has('oc10'));
a('hot', 'Warm in here', 'fire', 'Overheat an overclocker.', 15, has('overheat'));
a('soldout', 'Sold out', 'truckDelivery', 'Buy three different things until the shop is empty.', 50, g => Object.keys(g.s.cnt).filter(k => k.startsWith('sold_') && k !== 'sold_coin').length >= 3);
a('maxnet', 'As fast as it goes', 'web', 'Get an internet line to its highest level.', 75, node('net', n => n.l >= 112));
a('maxcpu', 'Out of numbers', 'chip', 'Get a processor to its highest level.', 75, node('cpu', n => n.l >= 54));
a('maxgpu', 'Can it run it?', 'expansionCardVariant', 'Get your graphics cards to their highest level.', 75, node('gpu', n => n.l >= 47));
a('watt', 'High voltage', 'lightningBolt', 'Feed the factory 500 watts.', 100, g => (g.s.watts || 0) >= 500);
a('quant', 'Both on and off', 'atomVariant', 'Get your first quantum core.', 100, node('qproc', n => n.l >= 1));
a('answer', 'Hello?', 'alien', 'Read a file from elsewhere in a lab.', 100, tot('xeno', 1));
a('boosts', 'All at once', 'fire', 'Have every boost running at the same time.', 40, has('allboost'));
a('tree', 'Know-it-all', 'school', 'Find out everything in the research tree.', 250, g => Object.values(RS).every(r => g.s.rs[r.id]));
a('insight', 'Enlightened', 'meditation', 'Get every skill in the Insight tree at least once.', 150, g => Object.values(SK).every(k => k.tree !== 'insight' || g.s.sk[k.id]));
a('reboot', 'Off and on again', 'restart', 'Restart the universe.', 250, g => !!g.s.done.reboot);
a('end', 'Version 2.0', 'earth', 'Bring the universe up to date.', 500, g => !!g.s.done.end);
a('refuse', 'No thanks', 'closeCircleOutline', 'Turn version 2.0 down and start from nothing.', 250, g => !!g.s.done.refuse);

// ---------- what to do next: the first one that isn't done is shown ----------
const placed = t => g => g.count(t) > 0, wired = (t, i) => g => { for (const n of g.N.values()) if (n.t === t && n.I[i]?.from) return true; return false; }, up = id => g => !!g.s.up[id], rs = id => g => !!g.s.rs[id], all = (...f) => g => f.every(x => x(g));
const linked = (a, o, b, i) => g => g.L.some(l => l.o === o && l.i === i && g.N.get(l.a)?.t === a && g.N.get(l.b)?.t === b);
// what gets a ring, step by step: each is [is it done?, what to point at]
const put = (cat, mod) => [placed(mod), { cat, mod }], plug = (...c) => [linked(...c), { c }], buy = id => [up(id), { win: 'up', buy: id }], learn = id => [rs(id), { tab: 'tree', rs: id }];
const pocketIn = t => g => { for (const n of g.N.values()) if (n.t === t && n.I.some(p => p.from && p.v?.id === 'money')) return true; return false; };
const pocket = f => g => { for (const n of g.N.values()) if ((n.t === 'collect' || n.t === 'auto') && n.I.some(p => p.from && p.v?.id === f)) return true; return false; };
export const GOAL = [
  ['Put down an Internet line', 'Open Internet at the bottom, pick up the Internet line and click where you want it.', placed('net'), [put('net', 'net')]],
  ['Add a Text grabber', 'It downloads text files. You find it next to the internet line.', placed('dl_text'), [put('net', 'dl_text')]],
  ['Plug in the download speed', 'Drag from the green dot on the Internet line to the green dot on the Text grabber.', wired('dl_text', 0), [plug('net', 0, 'dl_text', 0)]],
  ['Add an Uploader', 'Sending files out is what pays.', placed('uploader'), [put('net', 'uploader')]],
  ['Plug in upload speed and text', 'Blue dot to blue dot, then square to square.', all(wired('uploader', 0), wired('uploader', 1)), [plug('net', 1, 'uploader', 0), plug('dl_text', 0, 'uploader', 1)]],
  ['Add a Money tin', 'It\'s under Handy. It keeps what you earn.', g => g.count('collect') + g.count('auto') > 0, [put('util', 'collect')]],
  ['Plug the money into the tin', 'From the triangle on the Uploader to the tin.', pocket('money'), [plug('uploader', 0, 'collect', 0)]],
  ['Press Collect', 'There\'s a button on the tin.', g => has('collects')(g) || g.count('auto') > 0, { mod: 'collect' }],
  ['Reputation into the tin too', 'It makes everything you earn worth more. You see it as a heart at the top left.', g => pocket('rep')(g) || (g.s.tot.rep || 0) > 0, [plug('uploader', 1, 'collect', 1)]],
  ['Make the line faster', 'Modules with a level have an upgrade button at the bottom. Empty the tin when you need the money.', g => [...g.N.values()].some(n => n.t === 'net' && n.l > 1), { mod: 'net', pay: 1 }],
  ['Buy better text', 'Upgrades are at the bottom right. The line can go faster in the meantime.', up('p_text'), [buy('p_text')]],
  ['Claim your first awards', 'They pay sparks. The cup at the top right.', g => Object.values(g.s.aw).some(x => x === 2), { win: 'award', buy: 'all' }],
  ['Buy a Processor', 'In Upgrades. Files get worth more once you do something with them.', up('cpu'), [buy('cpu')]],
  ['Buy an Auto collector', 'It costs twenty sparks. Earn £1,000 for the next ten, or catch the spark that wanders over your desk.', g => !!g.s.pk.k_auto, { win: 'shop', buy: 'k_auto' }],
  ['Let it take over from the tin', 'Put it down, and plug the money and the reputation into it. Then the tin can go: three dots, Remove.', g => !pocketIn('collect')(g) && pocketIn('auto')(g), [put('util', 'auto'), plug('uploader', 0, 'auto', 0), plug('uploader', 1, 'auto', 1), [() => false, { dots: 'collect' }]]],
  ['Buy the Virus checker', 'Checked files are worth four times as much.', up('scan'), [buy('scan')]],
  ['Put them both down', 'The Processor and the Virus checker are under Processor.', all(placed('cpu'), placed('scan')), [put('cpu', 'cpu'), put('cpu', 'scan')]],
  ['Check your files for viruses', 'The checker goes between the grabber and the uploader. It works on clock speed, from the Processor.', all(wired('scan', 0), wired('scan', 1), g => [...g.N.values()].some(n => n.t === 'scan' && n.O[0]?.nl)), [plug('cpu', 0, 'scan', 0), plug('dl_text', 0, 'scan', 1), plug('scan', 0, 'uploader', 1)]],
  ['Buy the Quarantine', 'Half of the files turn out to be infected. It makes them clean again.', up('quar'), [buy('quar')]],
  ['Clean the infected ones', 'It needs clock speed too. One plug can feed several modules: they share.', all(wired('quar', 0), wired('quar', 1)), [put('cpu', 'quar'), plug('cpu', 0, 'quar', 0), plug('scan', 1, 'quar', 1)]],
  ['Bring them back together', 'A Folder joins cables with the same thing. Clean ones and cleaned ones in, and on to the Uploader.', g => [...g.N.values()].some(n => n.t === 'folder' && n.I.filter(p => p.from).length > 1 && n.O.some(o => o.nl)), [put('util', 'folder'), plug('scan', 0, 'folder', 0), plug('quar', 0, 'folder', 1), plug('folder', 0, 'uploader', 1)]],
  ['Get an Image grabber', 'Images are bigger and worth more. They like to be checked too.', up('img'), [buy('img')]],
  ['Take an order', 'Put down an Order desk and send files through it. Orders pay in sparks.', g => (g.s.cnt.orders || 0) > 0, [buy('order'), put('net', 'order'), plug('net', 1, 'order', 0), plug('folder', 0, 'order', 1), [() => false, { win: 'order', claim: 1 }]]],
  ['Buy Graphics cards', 'They come with a miner and a stall, for coins.', up('gpu'), [buy('gpu')]],
  ['Dig up some coins', 'Cards into the miner, pebbles into the stall. The price goes up and down: sell when it\'s high.', g => (g.s.cnt.sold_coin || 0) > 0, [put('gpu', 'gpu'), put('gpu', 'mine_pebble'), put('gpu', 'stall'), plug('gpu', 0, 'mine_pebble', 0), plug('mine_pebble', 0, 'stall', 0), [() => false, { mod: 'stall', ex: 1 }]]],
  ['Build a Lab', 'Labs learn from files. What they find out goes into your collector, and opens most of the game.', g => up('lab')(g) && (g.s.tot.research || 0) > 0, [buy('lab'), put('lab', 'lab'), plug('folder', 0, 'lab', 1), plug('lab', 0, 'auto', 2), [() => false, {}]]],
  ['Learn to join cores', 'The research tree is at the top.', rs('r_mix'), [learn('r_mix')]],
  ['Verify files', 'Four in five gain quality.', rs('r_check'), [learn('r_check')]],
  ['Put your signature on files', 'Twice the value.', rs('r_sign'), [learn('r_sign')]],
  ['Enter the Range', 'Test your clients\' defences. Plug their reports into a collector for more income.', g => rs('r_hack')(g) && (g.s.cnt.wins || 0) > 0, [learn('r_hack'), [() => false, {}]]],
  ['Enhance your files', 'Up to three times.', rs('r_enh'), [learn('r_enh')]],
  ['Refine what goes into the lab', 'Twice the research.', rs('r_refine'), [learn('r_refine')]],
  ['Get a Sound grabber', 'Save up for it, it\'s worth it.', up('snd'), [buy('snd')]],
  ['Write your first code', 'Make variables, combine them, write a speed-up and commit it.', g => (g.s.cnt.commits || 0) > 0, [learn('r_code'), [() => false, {}]]],
  ['Share and take torrents', 'Five times the value.', rs('r_share'), [learn('r_share')]],
  ['Get your first insight', 'Feed the Think tank.', g => (g.s.tot.techp || 0) > 0, [learn('r_think'), [() => false, {}]]],
  ['Teach a machine to write', 'Train on text, then generate it.', has('ais'), [learn('r_ai'), [() => false, {}]]],
  ['Get a Video grabber', '', up('vid'), [buy('vid')]],
  ['Polish, then perfect', 'Three enhancements, polish, three more, perfect, three more.', has('perf'), [learn('r_perfect'), [() => false, {}]]],
  ['Compose a program', 'Out of a thousand texts and some thinking.', rs('r_cprg'), [learn('r_cprg')]],
  ['Fit your first loose part', 'Import a router and plug it into an internet line.', g => [...g.N.values()].some(n => n.st.parts > 0), [learn('r_parts'), [() => false, {}]]],
  ['Build a factory', 'Ore in, routers out.', rs('r_shop'), [learn('r_shop')]],
  ['Give it power', 'Everything into the Switchboard.', g => (g.s.watts || 0) > 0, [learn('r_power'), [() => false, {}]]],
  ['Wake up the Mind', 'It needs all six kinds of neurons.', g => [...g.N.values()].some(n => n.t === 'mindcore' && n.l > 0), [learn('r_mind'), [() => false, {}]]],
  ['Get an endless core', 'Qubits do one job in no time.', g => [...g.N.values()].some(n => n.t === 'qproc' && n.l > 0), [learn('r_quantum'), [() => false, {}]]],
  ['Answer the call', 'Somebody is on the line.', g => (g.s.tot.xeno || 0) > 0, [learn('r_far'), [() => false, {}]]],
  ['Compile a patch', 'The universe has never been restarted.', g => g.s.patches > 0 || (g.s.tot.patch || 0) > 0, [learn('r_patch'), [() => false, {}]]],
  ['Restart the universe', 'Pick rules for the next one, and time will go faster.', g => !!g.s.done.reboot, { win: 'reboot' }],
  ['Bring it up to date', 'Fifty patches make a new version.', g => !!g.s.done.end, { win: 'reboot' }],
];
