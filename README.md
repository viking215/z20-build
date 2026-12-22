# Jonsbo Z20: PSU on the floor

A 1:1 3D model of an mATX build in the Jonsbo Z20 that runs in the browser. It was made to check every
clearance and every cable length before a single screw was moved. Then the build was done for real.

**[▶ Open the example build in the 3D model](https://viking215.github.io/z20-build/#s=%7B%22psu%22%3A%22A%22%2C%22gpu%22%3A%22fe5070%22%7D)** · [the stock layout](https://viking215.github.io/z20-build/) · [Reddit thread](https://www.reddit.com/r/mffpc/comments/1yntvt8/heres_my_jonsbo_z20_layout_with_the_psu_on_the/)

![The build in the model: Jonsbo ZB fans, 240 AIO on top, RTX 5070 FE](images/hero.png)

## The idea

In the Z20 the SFX PSU normally takes the front of the case. In this build it stands on the floor in the front
corner instead. That frees the front for a 140 mm intake fan, so fresh air now comes in from the
bottom **and** the front instead of the bottom only. A 240 AIO on top is stock for this case and
has nothing to do with the move.

![Airflow with the PSU on the floor](images/airflow.png)

## What's inside

| Part | Model |
|---|---|
| Case | Jonsbo Z20 (mATX), 370 × 186 × 295 mm |
| CPU | AMD Ryzen 5 7600X |
| Motherboard | MSI MAG B850M Mortar WiFi |
| GPU | NVIDIA RTX 5070 Founders Edition |
| Cooler | EK-Nucleus AIO CR240 Dark, radiator on top |
| RAM | XPG Lancer Blade RGB DDR5-6000 CL30, black, 2 sticks |
| SSD | Kingston KC3000 1 TB |
| PSU | Thermaltake Toughpower SFX 750 W, fan swapped to an ID-COOLING TF-9215-ARGB wired to the motherboard |
| Fans | Jonsbo ZB-240 (top, exhaust through the radiator), ZB-120 (rear, exhaust), ZB-240BR (bottom, intake), be quiet! Light Wings 140 (front, intake) |

## Things the model caught before the build

- **The stock CPU 8-pin is too short** in this layout: routed the way the manual shows (up the cable channel
  by the mesh panel, then along the top edge of the tray) it needs about 625 mm, the cable is 400.
  An EPS extension hides in the cable channel.
- **Two 140 mm bottom fans block the USB 3.0 header.** They leave about 27 mm above the board, and the
  19-pin plug with a bent cable needs 35 to 40. Either a 90° adapter or no front USB-A.
  The 123 mm wide ZB-240BR doesn't have this problem.
- **The PSU won't sit flush against the front panel.** There's about 10 mm left there, and the bottom
  fans stop about 10 mm short of the rear wall. Two 140s fit between them with almost nothing to spare.
- **RAM vs the top fan frame: about 1 mm** in the model. It fits in the real build, which also tells you
  how accurate the model is in that corner.
- **JRGB1 on this board is 12 V.** Plug 5 V ARGB in there and it's gone. Use the JARGB_V2 headers.
- The board has **no thermistor header**. JCI1 is the chassis intrusion switch, not a temperature input,
  so the PSU fan runs on a CPU/GPU curve in Fan Control.

## Playing with the model

It opens in the browser, nothing to install. The plain link opens the classic layout from the manual: an SFX PSU
on the stock bracket (position P3) and an RTX 5080 Founders Edition. The link at the top of this page opens the example build. The page is one self-contained HTML file (three.js inside),
built from the sources in [`app/`](app/). The side panel lets you:

- pick the **PSU layout**: the stock mounts from the manual (ATX or SFX upright on the bracket in positions P1 to P4,
  SFX on its side), or two floor layouts of its own, **A** with the modular sockets facing the glass
  or **B** facing the mesh (the example build uses **A**);
- pick the **CPU cooler**: 240 AIO on top, a tower or a dual tower, with cooler and RAM height; for a tower, the platform (AMD 163 mm / Intel 164 mm limit, manual p. 2);
- pick the **fans** slot by slot (top, rear, bottom, front), or one of two sets: **Jonsbo ZB** or **be quiet! Light Wings**;
- pick the **graphics card** from the list or type in your own length, height and thickness, then choose the slot and the support bracket;
- add a **2.5″ or 3.5″ drive** in one of the manual's mounts;
- switch the **case colour**: black, black and orange, white and pink;
- turn the **rear fan to intake** (through the CPU cooler, top fans exhaust);
- show the airflow particles, the fan cables and the power cables;
- hide any part (panels, dust filters, board, RAM, GPU, cooler, each fan group, PSU) to look behind it.

Under the model the page tells you what fits and what doesn't: clearances, cable lengths, fan wiring,
and red zones where parts run into each other. Your choice is kept in the page address, so you can
send a link to a configuration. English and Russian are both in there.

Controls: drag to orbit · wheel or pinch to zoom · Shift, right button or two fingers to pan · double-click to reset.

## Fan wiring

Six PWM devices on six headers, ARGB split so no header goes over its 3 A limit.

![Fan wiring, Jonsbo ZB set](images/wiring-jonsbo-zb.png)

<details>
<summary>Wiring for the be quiet! Light Wings set</summary>

![Fan wiring, be quiet! set](images/wiring-be-quiet.png)

</details>

## Jonsbo ZB vs be quiet! Light Wings

The example build uses the Jonsbo ZB set. Light Wings stay in the model as an option.

![Jonsbo ZB vs be quiet! Light Wings, overview](images/compare-overview.png)

<details>
<summary>More renders</summary>

![Close-up](images/closeup.png)
![Fans](images/fans.png)
![Jonsbo ZB vs be quiet! Light Wings, close-up](images/compare-closeup.png)
![Jonsbo ZB vs be quiet! Light Wings, fans](images/compare-fans.png)

</details>

## How accurate is it

Everything is in millimetres at 1:1. Each number comes from one of five places: measured on a real case,
the manufacturer's spec, the drawings in the Jonsbo manual, photos, or an estimate. The sources say
which is which. The case follows the manual's drawings view by view, and the motherboard sits on the
hole pattern from the ATX spec. Expect about ±2 mm where a number came from photos or drawings.
Things nobody has measured yet: the exact fan mounting holes on the floor, the radiator bracket offset,
the sheet thicknesses inside the case and the front I/O module.

## Add your parts

Running a different GPU, AIO or PSU in a Z20? Let's put it in the model and see if it fits.

- **Not into code:** [open an issue](../../issues/new/choose) with the part name and its dimensions.
- **Into code:** the sources are in [`app/`](app/) (Vite + TypeScript). A graphics card is one line in a list.
  [CONTRIBUTING.md](CONTRIBUTING.md) explains the coordinate system, where things are and how to build.

Measurements of the case itself are just as welcome, especially anything from the list above.

## License

[MIT](LICENSE). Use the model for your own build, fork it, break it.
