# Adding parts to the model

The page you open on GitHub Pages is `index.html` in the root. It is a build: don't edit it by hand.
The sources are in [`app/`](app/): TypeScript, three.js r128, built by Vite into that one HTML file.

```
cd app
npm install        # once
npm run dev        # local server, reloads as you edit
npm test           # unit tests of the fit rules
npm run build      # type check + build to app/dist/index.html
```

[`app/README.md`](app/README.md) has the full map of the sources (it's in Russian, the file names speak
for themselves). `npm run check` there compares the model against a snapshot that is not in this
repo, so skip it: `npm test` and `npm run build` are enough for a pull request.

## Measurements first

Every part in the model is placed by numbers in millimetres. When you add something, say where each
number came from: **measured**, **spec** (link the page), **from photos**, or **estimate**. That's how the
rest of the model is kept honest, and it lets the next person know what to trust.

## Coordinates

All sizes are in millimetres, measured from the outside of the case:

- **x**: along the case, from the rear wall (0) to the front (370);
- **y**: up, from the floor (0) to the top (295);
- **z**: across, from the right mesh panel (0) to the glass (186).

"Rear on the left, front on the right" when you look through the glass.

Helpers in `app/src/core/world.ts` do the conversion for you:

- `V(x, y, z)` gives a `THREE.Vector3` for a point in mm;
- `mm(x0, x1, y0, y1, z0, z1, color, group)` adds a box between those bounds;
- `modG('name')` returns (and creates) a group, and any checkbox with `data-mod="name"` in
  `app/index.html` shows and hides that group.

## Where things are

| Part | x | y | z |
|---|---|---|---|
| Motherboard PCB (mATX) | 3…246.84 | 4.51…248.35 | 12.6…14.2 |
| PCIe x16 slot | 41…135 | 82.2…89.8 | 14.2…25.4 |
| RTX 5070 FE | 1…243 | 49…89 | 25.4…129.4 |
| PSU (as built, layout A) | 294.5…358 | 2…127 | 32…135.8 |
| Front 140 fan | 341.4…366.4 | 135…275 | 26.5…166.5 |
| Glass (inner face) | | | 183.5 |

The board sits on the ATX hole pattern (ATX 2.2 spec), the numbers are in `app/src/rules/board.ts`.
The card hangs down from the x16 slot: its length runs along x, its thickness goes down in y from
about 89, and its height goes from the board towards the glass in z.

## Add your graphics card

You may not need code at all: the card list in the page has **custom card…**, where you type in
length, height and thickness.

To put a card in the list for everyone, add one line to `GPUS` in `app/src/rules/gpus.ts`, above the
`custom` entry:

```ts
{ id: 'mycard', name: 'Brand RTX 0000 Model', L: 250, H: 120, T: 50, fans: 2, need: 35, src: 'srcMycard', url: 'https://link-to-the-spec-page' },
```

- `L`, `H`, `T`: length, height and thickness in mm, from the maker's spec;
- `fans`: how many fans to draw;
- `need`: room the power plug needs with its cable bend, mm (35 is the usual guess);
- `src`: a key for the "where the numbers come from" text. Add it to both `app/src/i18n/en.ts` and
  `app/src/i18n/ru.ts`, or reuse an existing one (`srcNv`, `srcMsi`, `srcAsus`).

That's all: the card shows up in the list, and the page checks it against the PSU, the fans,
the drives and the glass by itself. Red zones in the model mean two parts overlap, and the text under the model
says by how much.

## Add another kind of part

1. Sizes and the fit rule go in `app/src/rules/` (a box in mm, a check), with a test in `app/tests/unit/`.
   The rules are covered by tests at 100 %, and `npm test` fails below that.
2. The 3D part goes in a new module in `app/src/parts/` with a `buildXxx()` function. Draw it with
   `mm(…, modG('name'))`.
3. Call it from `app/src/main.ts`, or from `app/src/config/apply.ts` if it depends on the settings.
4. Add its checkbox to `app/index.html`: `<input type="checkbox" data-mod="name" checked>` with a
   `data-t="key"` label, and put the key in both dictionaries.

## Pull requests

- One part per PR is easiest to review.
- Put the dimensions and their sources in the PR description.
- A screenshot of the part in the model helps a lot.
- You don't need to rebuild the root `index.html`, the maintainer does that when merging.
