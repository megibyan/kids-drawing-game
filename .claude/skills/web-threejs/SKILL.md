---
name: web-threejs
description: "Use when building or improving a three.js scene for the marketing website in site/ (wakeydoodle.com; not for the game): renderer setup, materials, lighting, loaders, animation, shaders, post-processing, interaction, performance and visual quality."
license: MIT
source: https://github.com/CloudAI-X/threejs-skills at 9dd1234d3a3bbc23be6d0d46bce63c2962b940c6 ; https://github.com/gokberknur/threejs-skills at 7109ff710bcb465a85813aeaeb80f70bffb72020
---

# three.js for the website

> Project note: site/ does not use three.js yet; prototype/ does (`three` ^0.188.0). Adding it to the site is a new dependency of the site and needs the owner's go; it must be self-hosted (no CDN). For the game itself this skill does not apply. The skill text is under the MIT licences in this folder; three.js has its own MIT licence (see THIRD-PARTY-NOTICES.md).

## Releases each source targets

| References | From | Targets |
|---|---|---|
| all but `visual-quality*` | CloudAI-X/threejs-skills | three r188 |
| `visual-quality*` | gokberknur/threejs-skills | three r187 (some lines do not work on r188; marked) |

## Which reference to read

| Work | Read |
|---|---|
| Renderer, scene, camera, loop, resize | [fundamentals](references/fundamentals.md) |
| Materials | [materials](references/materials.md) |
| Lights and shadows | [lighting](references/lighting.md) |
| Textures, colour space | [textures](references/textures.md) |
| Loading models and assets | [loaders](references/loaders.md) |
| Animation clips and mixers | [animation](references/animation.md) |
| Custom shaders, TSL | [shaders](references/shaders.md) |
| Post-processing | [postprocessing](references/postprocessing.md) |
| Pointer picking and controls | [interaction](references/interaction.md) |
| Frame cost, draw calls, memory | [performance](references/performance.md) |
| "Looks flat, plastic or washed out" | [visual-quality](references/visual-quality.md), then [color](references/visual-quality-color.md), [pbr](references/visual-quality-pbr.md), [shadows](references/visual-quality-shadows.md), [post](references/visual-quality-post.md) |

## Rules for the site

- The page is complete without WebGL and under `prefers-reduced-motion`.
- Cap the pixel ratio, pause rendering off screen, and measure on a real phone before claiming a frame rate.
