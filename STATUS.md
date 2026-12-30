# Status

## Now
- Split out of `anantf-site` (23 Oct 2026): files copied with no history, links to the landing and other apps made
  absolute, own Worker `regional` for regional.anantf.com. Regional suites pass here.

## Waiting on the owner
- Connect Workers Builds (or the deploy secrets) for this repo; the Cloudflare deploy that moves regional.anantf.com
  onto it is a separate step.

## Next (in order)
1. After the deploy: check https://regional.anantf.com/ and a few block pages, then merge the redirect-stub PR in `anantf-site`.
2. Backlog of the app itself: `shared/regional/STATUS.md` (scan view on phones, 44 px targets on the brachial diagram,
   structured dose fields, more animations).

## Recently done
- 30 Dec 2026: superior trunk lines (brachial, shoulder) describe the needle path over the middle scalene; owner approved.
- 30 Dec 2026: Anatomy in 3D vetted and polished: diagram labels no longer collide (`diagram.stretchY`, two-line labels),
  clearer PENG, above and lumbar front views, model files 1.96 MB to 0.94 MB, the 3D shows before the level question.
  Content: PENG can weaken the quadriceps (was listed as spared), phrenic palsy depends on volume, "nerve point" wording.
- 30 Dec 2026: `/blocks/#search` keeps focus in the search box on a slow load (the browser cleared it after the page set it;
  this was the off-and-on failure in `skin.mjs`).
- 7 Dec 2026: the browser suites pass again: the pinned app core (rc.35) had been taken off core.anawj.com, so the
  theme 404'd and the offline worker could not precache it (never installed); now rc.148. Also: the 320px tab label,
  the core pattern in `static.mjs`, and the leftover `edit.html` checks in `deeplinks.mjs`. They run locally, not on GitHub.
- 7 Dec 2026: going back keeps the scroll position on the hash-routed pages (the engine pages' hub and chapters,
  `spinal/`): `shared/regional/js/scrollback.js`, tested by `shared/regional/test/scrollback.mjs`.
- 23 Oct 2026: repo created from the public template and filled from `anantf-site`.

## Decisions (dated, one line each)
- 23 Oct 2026: own subdomain and Worker for the regional app; old `anantf.com` paths forward by stub pages.
- 23 Oct 2026: `edit.html` and the page-editor test stay with the editor, not here.
- 7 Dec 2026: Back and the Hub button land where the reader left a screen; forward moves open at the top. Only the
  pages whose own router scrolls (`shell.js`, `spinal/`) set `history.scrollRestoration = 'manual'`; plain pages and
  the in-place routers (landings, `/blocks/`, plexus, brachial, animation player) keep the browser's own restore.
