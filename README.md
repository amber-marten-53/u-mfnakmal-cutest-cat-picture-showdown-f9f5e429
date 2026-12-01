# A Mitten for a Kitten

[![Competition](https://make.fun/badge/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429)
[![Rank](https://make.fun/badge/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/amber-marten-53/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/rank.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429)
[![Reward](https://make.fun/badge/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/amber-marten-53/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/reward.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429)
[![Competition](https://make.fun/badge/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429)
[![Rank](https://make.fun/badge/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/amber-marten-53/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/rank.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429)
[![Reward](https://make.fun/badge/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/amber-marten-53/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/reward.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429)
[![Competition](https://make.fun/badge/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429)
[![Rank](https://make.fun/badge/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/amber-marten-53/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/rank.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429)
[![Reward](https://make.fun/badge/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/amber-marten-53/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/reward.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429)

An original illustrated cream tabby has found the perfect winter bed: an oversized sage-green knitted mitten. A curled tail, a little sewn heart and an upturned paw tell the story without any text in the picture.

Built for [Cutest Cat Picture Showdown](https://make.fun/competitions/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429).

## Run and output

Use Node.js 22.18 or later, with no installation or third-party dependencies:

```sh
node main.ts
```

The program creates `/output/entry.png`, a complete 768 × 768 RGB PNG below the competition's 1,048,576-byte limit. It requires no input, network, credentials, fonts or external assets. An optional first argument selects a different output directory for local inspection:

```sh
node main.ts /tmp/mitten-preview
```

The image is drawn entirely from the geometry and colors in `main.ts`. The small rasterizer supports cubic curves, alpha blending, smooth shading and a 2× supersampled canvas. Node's built-in zlib compresses the PNG; the source includes its own PNG chunk checksums. No timestamps, randomness or environment values affect the image. Repeated runs on the same Node runtime produce identical bytes.

## License

MIT; see `LICENSE`.
