// Loads every module file once, and hands out a game.
import './m/net.js'; import './m/cpu.js'; import './m/gpu.js'; import './m/lab.js'; import './m/hack.js'; import './m/code.js'; import './m/ai.js'; import './m/factory.js'; import './m/power.js'; import './m/far.js'; import './m/util.js'; import './m/home.js';
export * from './engine.js'; export * from './data.js'; export * from './num.js'; export * from './content.js'; export * from './awards.js'; export { rules, ORDERS, GIVER, fuelBoost, BOOSTT } from './rules.js';
import { Game } from './engine.js'; import { rules } from './rules.js';
export const newGame = () => new Game(rules);
