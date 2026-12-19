# Adding parts to the model

The whole model is `index.html`: one file, three.js r128 from cdnjs, all code inside one function.
Open it in a browser, edit, reload. No build step.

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

Two helpers do the conversion for you:

- `V(x, y, z)` gives a `THREE.Vector3` for a point in mm;
- `mm(x0, x1, y0, y1, z0, z1, color, group)` adds a box between those bounds.

Parts are grouped. `modG('name')` returns (and creates) a group, and any checkbox with
`data-mod="name"` shows and hides that group. No extra wiring needed.

## Where things are

| Part | x | y | z |
|---|---|---|---|
| Motherboard PCB | 3…247 | 8.5…252.5 | 12.6…14.2 |
| PCIe x16 slot | 41…135 | 82.2…89.8 | 14.2…25.4 |
| RTX 5070 FE | 1…243 | 49…89 | 25.4…129.4 |
| Bottom fans, Jonsbo ZB-240BR | 12…254 | 2…30 | 58.5…181.5 |
| Bottom fans, 2× Light Wings 140 | 11…291 | 2…27 | 41.5…181.5 |
| PSU (as built) | 294.5…358 | 2…127 | 32…135.8 |
| Front 140 fan | 343…368 | 135…275 | 41.5…181.5 |
| Glass (inner face) | | | 183.5 |

The card hangs down from the x16 slot: its length runs along x, its thickness goes down in y from
about 89, and its height goes from the board towards the glass in z.

## Example: add your GPU

The RTX 5070 FE is built in the block that starts with `var fe=new THREE.Group()` and sits in the
`gpu` group. A box-level card is enough to check the fit. Put this right after that block:

```js
// Your card: length × height × thickness in mm (source: spec, link here)
(function(){
  var g = modG('gpuMine');
  var L = 250, H = 120, T = 50;           // replace with your card's numbers
  mm(1, 1 + L, 89 - T, 89, 25.4, 25.4 + H, 0x3a3c40, g);
  g.visible = false;                      // off until its checkbox is ticked
})();
```

And add a checkbox next to the `GPU` one:

```html
<label style="display:flex;align-items:center;gap:6px;cursor:pointer;user-select:none"><input type="checkbox" data-mod="gpuMine"> my GPU</label>
```

Untick `GPU` to hide the Founders Edition, tick yours. "Show all" turns on every group, so both cards
will overlap there. That's fine for now. If you add a few cards, a proper GPU picker in the same PR is very welcome.

## Things to check after adding a part

- **Bottom fans**: the card shouldn't go below y 30 (ZB-240BR) or y 27 (Light Wings 140).
- **PSU**: it starts at x 294.5 and goes up to y 127, so a long card meets it there.
- **Glass**: everything stays below z 183.5.
- **Airflow**: the particles are drawn for the flow-through FE. With another card they still follow the
  FE path. That's a known simplification.

There's no automatic collision check in the page. Hide the case panels and look from a few angles.

## Pull requests

- One part per PR is easiest to review.
- Put the dimensions and their sources in the PR description.
- A screenshot of the part in the model helps a lot.
