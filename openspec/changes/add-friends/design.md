## Context

Every device signs in to Supabase anonymously, so it already has a stable user id. Rooms are created and joined through security-definer functions; tables have row-level security and no direct grants.

## Decisions

- **Same pattern as rooms:** four tables with RLS on and no grants to `anon`/`authenticated`; everything goes through functions (`friends_hello`, `add_friend`, `add_room_friend`, `remove_friend`, `friends_list`, `send_invite`, `my_invites`, `dismiss_invite`, `record_match`). Users never see another user's id unless they are friends.
- **Friend code** is six characters from the room-code alphabet (no 0/O/1/I/L), created on the first `friends_hello`, retried on collision.
- **Online** means `last_seen` within 75 seconds; the app calls `friends_hello` with the polling (every 15 s on home, friends and online screens while visible). No realtime presence channel: polling is simpler and cheap at this scale.
- **Friendship is symmetric** (two rows), capped at 100 per player.
- **Invites** only to a friend, only to a room the sender hosts with a free seat; one pending invite per friend, 30 per hour; shown for 10 minutes and only while the seat is free. Invites older than a day are deleted when a new one is sent.
- **Results** are written by the room's host, at most once a minute per room, and only for a match the screen saw being played (a resumed, already-ended match is not recorded again). Hand's lower total wins; the other games' higher total.
- **Adding after a match** uses the room code (`add_room_friend`), so the opponent's id is never sent to the client.

## Risks / Trade-offs

- Anonymous accounts: clearing app data loses the code and friends (accepted by the owner).
- The host can record a false result; it only affects the record between two friends, the same trust as the host running the match.
