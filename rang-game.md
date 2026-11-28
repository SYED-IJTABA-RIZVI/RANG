

\# RANG (RUNG / COURT PIECE) - GAME RULES



\## 1. Game Overview



Rang is a four-player partnership-based trick-taking card game.



\### Game Configuration

\- Players: 4

\- Teams: 2 teams of 2 players

\- Deck: Standard 52-card deck

\- Cards per player: 13

\- Jokers: Not used

\- Objective: Win at least 7 tricks

\- Game direction: Anticlockwise

\- Match target: Configurable (commonly 7 or 10 points)



Partners sit opposite each other.



\## 2. Team Formation



\- Team A: Player 1 and Player 3

\- Team B: Player 2 and Player 4

\- Partners sit opposite each other.

\- Players cannot reveal their cards to their partners.



\## 3. Card Ranking



Cards are ranked from highest to lowest:



1\. Ace

2\. King

3\. Queen

4\. Jack

5\. 10

6\. 9

7\. 8

8\. 7

9\. 6

10\. 5

11\. 4

12\. 3

13\. 2



The trump suit does not change the ranking of cards within a suit.



\## 4. Game Initialization



1\. Create a new game.

2\. Add four players.

3\. Assign two teams.

4\. Select a dealer.

5\. Shuffle the 52-card deck.

6\. Deal five cards to each player.

7\. The player to the dealer's right selects the trump suit.

8\. Complete the deal by giving each player the remaining eight cards.

9\. Each player now has 13 cards.



\## 5. Trump Selection



The trump caller selects one of the following suits:



\- Hearts

\- Diamonds

\- Clubs

\- Spades



The selected suit becomes the trump suit for the entire round.



The trump caller must select a suit before the remaining cards are dealt.



\## 6. Turn Order



\- Play proceeds anticlockwise.

\- The trump caller leads the first trick.

\- Each player plays exactly one card per trick.

\- The trick winner leads the next trick.



\## 7. Card Playing Rules



\### Following Suit



\- The first player may play any card.

\- Other players must follow the suit of the first card if they have that suit.

\- If a player does not have the required suit, they may play any card.



\### Determining the Trick Winner



1\. If one or more trump cards are played, the highest trump wins.

2\. If no trump cards are played, the highest card of the led suit wins.

3\. Cards from other non-trump suits cannot win the trick.



\### Example



\- First player: 10 of Hearts

\- Second player: King of Hearts

\- Third player: 3 of Hearts

\- Fourth player: 2 of Hearts



Winner: King of Hearts.



If a trump card is played, the highest trump wins instead.



\## 8. Trick Collection



\- Each trick contains four cards.

\- The winner collects all four cards.

\- The winner leads the next trick.

\- There are 13 tricks in each round.



\## 9. Round Winning Conditions



Each team can win a maximum of 13 tricks.



\- A team winning 7 or more tricks wins the round.

\- A team winning all 13 tricks achieves a Court.

\- A team winning the first seven tricks without losing one achieves a special early-win condition in applicable versions.



\## 10. Scoring Rules



Scoring must be configurable because local Rang variations differ.



Suggested default scoring:



| Result | Points |

|---|---:|

| Normal round victory | 1 |

| First seven tricks consecutively | 2 |

| Court (all 13 tricks) | Special configurable bonus |



The application administrator should be able to configure:

\- Normal win points.

\- Court bonus.

\- Early-win bonus.

\- Match target.



\## 11. Game End Conditions



\- Update team scores after every round.

\- Start another round if neither team has reached the target.

\- The team reaching the target wins the match.

\- If both teams reach the target simultaneously, apply the configured tie-breaking rule.



\## 12. Special Variations



\### Single Sar

The normal Court Piece game.



\### Double Sar

A variation with additional consecutive trick-winning conditions. Exact rules should be configurable.



\### Hidden Rang

The trump suit is selected secretly and revealed according to the agreed local rules.



\### Court

One team wins all 13 tricks.



\## 13. Validation Rules for Software



The game engine must validate:



\- Exactly four active players.

\- Correct team assignments.

\- Exactly 52 cards in the deck.

\- No duplicated cards.

\- Exactly 13 cards per player after dealing.

\- Trump suit must be selected before play begins.

\- Players must follow suit whenever possible.

\- Only the active player can play a card.

\- A played card must belong to the player's hand.

\- A card cannot be played twice.

\- Each trick must contain exactly four cards.

\- Exactly 13 tricks must be played unless a configured early-win rule ends the round.

\- Scores must be updated only after a valid round result.



\## 14. Game States



Recommended game states:



1\. WAITING\_FOR\_PLAYERS

2\. TEAM\_ASSIGNMENT

3\. SHUFFLING

4\. INITIAL\_DEAL

5\. TRUMP\_SELECTION

6\. FINAL\_DEAL

7\. PLAYING

8\. TRICK\_COMPLETED

9\. ROUND\_COMPLETED

10\. SCORE\_UPDATED

11\. MATCH\_COMPLETED



\## 15. Recommended Database Entities



\- Game

\- Player

\- Team

\- Card

\- Deck

\- Round

\- Trick

\- TrumpSuit

\- Score

\- MatchHistory



\## 16. Winning Condition



The first team to reach the configured match target wins.



The game must store the complete match history, including:

\- Players

\- Teams

\- Trump selections

\- Tricks won

\- Round scores

\- Court achievements

\- Final winner



END OF RANG GAME RULES



