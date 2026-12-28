# ATOM rollback

Live Poehali was not changed by this branch. Rollback here means GitHub comparison points and a future Poehali restore, not a production revert performed in this task.

## GitHub comparison points

| Point | SHA | Use |
| --- | --- | --- |
| Original V10 commit | `e42618e06647f945688cd21b746cac21dce88a92` | History only. Do not deploy: shop hero and 74/106 widget were wrong |
| V10 branch after PR #1 squash | `32bec53f16731036e2ad71d62933e4e60f5847bd` | Tree matches V11 |
| V11 HEAD | `3e770c8fc3a20a33ae090e2fd5cda2f333a891d0` | Base of PR #2 |
| Accepted V12 visual HEAD | `5b29dde962bb646280c24f0ea1cc0bf55045928a` | Transparent brain, product copy, workspace rails |
| Current V12 HEAD | See PR #2 after the latest push | Adds docs, PWA, public catalog routing |

Do not force-push these branches.

## If a future Poehali preview of V12 fails

1. Restore the previous live Poehali release.
2. Keep `Deep_Voice_Man` and the existing audio class.
3. Keep the shop hero image and compact 62/96 widget.
4. Keep CRM routes.
5. Compare against V11 `3e770c8` if the brain or commercial pages must come off preview.

## What this rollback file does not do

It does not publish, unpublish, or restart the live site.
