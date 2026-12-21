# M7MD STRIKE

An original PC browser FPS set in Sikka Relay, a fictional Dubai Creek courtyard. Hold the illuminated center ring to earn one point per second. Each elimination is worth three points. The first team to reach 30 wins, or the higher score wins at three minutes.

## Run and play

Use Node.js 22 or later. Run `npm ci` and `npm start`. Open `http://localhost:3000` on the host PC. Friends on the same network can open the host's LAN address on port 3000. For internet play, every participant needs the same reachable game server URL. The room code selects a match on that server.

Choose **Create private room**, enter a call sign and select **Duel · 1v1**. The other player selects **Join with code**. When both players arrive, choose **Enter arena**. **Squad · 5v5** starts when ten clients join. If one team loses all connected players, the remaining team wins by forfeit. A disconnect ends that player's participation in the live round.

Use WASD to move, the mouse or arrow keys to look, left click to fire, R to reload, 1/2 to switch fictional weapons, Shift to sprint, Tab for the scoreboard and Escape for the match menu. Settings persist on the device. Training starts with one explicitly labeled bot.

## Replit

Import this game branch, or upload its ZIP, into a Node.js project. Install the locked dependencies with `npm ci` if needed. The included Replit Run configuration starts the server on port 3000. Open the development preview in a separate browser tab for pointer lock. Share the running development URL and a room code for a private match, subject to your workspace's access settings. Confirm usage limits before starting hosted compute or enabling publishing.

## Tests and standalone training preview

Run `npm test` for the simulation and real WebSocket integration tests. Generate a self-contained playable training file with `node scripts/preview.js`. This file embeds the game client, graphics engine, simulation and original audio. Private online rooms use the server version.

The server owns movement constraints, hits, ammunition, armor, respawns and scores. The room service stores active matches in memory. This version has private matches and bot training. Ranking, public matchmaking, persistent profiles and voice chat are outside this build.
