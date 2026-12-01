/**
 * Default rule configuration for a match. Every field can be overridden
 * (e.g. from the settings screen) and is passed through the engine functions.
 */
export const DEFAULT_CONFIG = {
  normalWinPoints: 1, // points for a normal round win (7+ tricks)
  earlyWinBonus: 2, // points when a team wins each of the first 7 tricks
  courtBonus: 4, // points for "Court": a team wins all 13 tricks
  matchTarget: 7, // first team to reach this many points wins the match
  hiddenRang: false, // if true, trump stays hidden until someone can't follow suit
  bidding: true, // enable the bidding phase between trump choice and the full deal
  bidBonus: 1, // bonus points when a team makes its combined bid
};
