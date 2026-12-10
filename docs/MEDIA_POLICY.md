# Media policy (MVP release rule)

**All media uploaded through native EmDash is public-safe only.** This applies to every entry and experiment regardless of draft status or `access` value (`public`, `private`, `restricted`).

## Rule

- Upload only images/files that are safe to be seen by anyone.
- Never upload confidential, personal, licensed-restricted or otherwise sensitive material — not even to a draft or a private/restricted record.
- Do not rely on unguessable URLs, ULIDs, `publicUrl`, R2 object privacy or browser caching for confidentiality. Native media download routes are public and unauthenticated in this setup.
- There is no private media storage or authenticated media proxy in MVP.

## Consequence for content authors

A private or restricted entry may reference media, but that media must already be safe for public viewing. Treat the media library as a public asset library.

## Verification limits

Tests may verify that public-safe media rules are documented and that records reference only intended assets. **No test may claim to infer confidentiality from an image or a URL.** If confidential media is ever required, stop and request a scoped architecture decision; signed/private media would require a storage-layer change.
