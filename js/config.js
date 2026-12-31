'use strict';
// ---- Things that are easy to change ----
const MUSIC = {                       // several files in a list play one after the other
  menu: ['music/menu.mp3'],
  game: ['music/game.mp3'],
};
const MUSIC_VOLUME = 0.55;
const SOUND_VOLUME = 0.6;

const MATCH_SECONDS = 180;            // length of a 2-player match
const DROP_DELAY = 0.55;              // seconds between two drops
const OVERFLOW_SECONDS = 2;           // how long a fruit may stick out of the jar
const STONE_COMBO = 3;                // merges in a row needed to send a stone
const DROP_WEIGHTS = [5, 5, 4, 3, 2]; // chance of each of the 5 smallest fruits
const DROP_WEIGHTS_KID = [4, 5, 5, 4, 3];

const JAR_W = 200, JAR_H = 236;
const RADII = [7, 10, 13, 16, 19, 23, 29, 35, 42, 50, 58]; // blueberry ... sheep
const STONE_R = 11;
const MAX_CRUMBS = 3500;              // lower this for very old tablets
