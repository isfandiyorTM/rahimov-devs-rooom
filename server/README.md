# Shared leaderboard

The game saves and reads the class top 10 here. It runs on Vercel as the project
`before-the-bell-scores`, with the scores in a Vercel Blob store of the same name.

- `GET /api/scores?tag=normal` returns the top 10 of a board.
- `POST /api/scores` with `{"tag":"normal","t":95,"n":"Ali"}` saves a score
  (`t` is the seconds left before the bell) and returns the new top 10.

Boards: `easy`, `normal`, `hard`, `daily-YYYYMMDD` (only around today's date) and `test`.
The server checks every score: a real board, a time inside the level's limit, and a name of
1–16 characters without rude words. Each board keeps its best 40 scores.

To change the server, edit `api/scores.js` and deploy this folder to that Vercel project.
The game finds the server through `SCORES` at the top of `js/game.js`.

## Removing a score

If a rude or fake name gets through, delete it with the teacher key. The key is the
`ADMIN_KEY` environment variable of the Vercel project (Vercel → before-the-bell-scores →
Settings → Environment Variables). Keep it secret; do not put it in this repository.

1. Find the score's `id`: open
   `https://before-the-bell-scores.vercel.app/api/scores?tag=normal` (use the board's tag).
2. Delete it from a terminal:

   ```
   curl -X DELETE -H "x-admin-key: YOUR_KEY" "https://before-the-bell-scores.vercel.app/api/scores?tag=normal&id=THE_ID"
   ```
