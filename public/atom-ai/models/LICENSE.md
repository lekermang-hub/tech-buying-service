# ATOM brain model license

The runtime mesh `atom-brain.glb` is derived from BodyParts3D 4.0.

- Source anatomy: BodyParts3D, © The Database Center for Life Science
- License: Creative Commons Attribution 4.0 International
- License text: `CC-BY-4.0.txt`
- License URL: https://creativecommons.org/licenses/by/4.0/
- Archive: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- Archive license page: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
- Intermediate distribution used here: OrganUI Brain, `public/models/brain.glb` from https://github.com/organui/brain-3d
- SHA-256 of the stored GLB: `10702cc43c0a54fdc900eced69b94760d41fcbd7fc360ac4d8071a55c59a128a`

Commercial use and modification are allowed under CC BY 4.0 when this attribution is kept.

## Changes in this repository

The GLB is stored unchanged from the OrganUI runtime asset. ATOM does not render it as biological tissue. The engine samples the named anatomical surfaces and draws a digital particle brain inside a transparent energy sphere.

Named structures kept in the file:

- left and right frontal, parietal, temporal, and occipital lobes
- cerebellum
- midbrain, pons, and medulla
- hippocampi and ventricles

Legacy BodyParts3D OBJ headers mention CC BY-SA 2.1 Japan. The official archive license currently grants CC BY 4.0. This notice follows that official grant and keeps the discrepancy visible, as recorded by the OrganUI attribution in `ATTRIBUTION.md`.

DBCLS does not endorse ATOM.
