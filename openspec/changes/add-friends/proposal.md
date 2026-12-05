## Why

The owner asked for a friends option on the home screen, like other game apps: today a second player has to be sent a room code every time. Friends make it one tap to invite someone you already played with, and the head-to-head record gives a reason to come back.

## What Changes

- **Friend code:** each device gets a six-character code (from its existing anonymous account), shown on a new «الأصدقاء» screen with copy and share.
- **Adding friends:** by typing a friend's code, from the friends screen for the last opponent, or with «أضف كصديق» on the result screen of an online match.
- **Friends list:** name, online dot (seen in the last 75 seconds), and our record (wins – losses); a friend can be removed.
- **Invites:** the waiting room lists friends with «ادعُ»; the friend sees «… يدعوك لـ …» on their home screen with «انضم» (joins the room) or «لاحقًا».
- **Head-to-head:** the room creator's device records each finished online match.
- **Accounts stay anonymous** (owner's choice): the friends list belongs to the phone and is lost if the app data is deleted. Optional sign-in can come later.

## Capabilities

### New Capabilities
- `friends`: friend codes, friends list with online status and head-to-head, invites to a room.

### Modified Capabilities
None.

## Impact

- New Supabase migration `20261206000000_friends.sql` (profiles, friends, invites, match_results; functions only, no direct table access) and `supabase/tests/friends_test.sql` in CI.
- `RoomBackend.friends` (Supabase and the local test backend), `src/ui/friends.ts`, Friends screen, home invite banner and footer button, waiting-room invite list, result-screen button.
- Older app versions are unaffected: they never call the new functions.
