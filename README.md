# Asterion · Arc One

**[Open the interactive atelier](https://djordje3002.github.io/Asterion/)**

Arc One is a fictional skeleton wristwatch, modelled in code. Slide from the drafting table into a polished case, separate its layers and turn the working movement over. A single 3D model carries the story through ten chapters.

**Play tour** runs a continuous guided sequence from the first drawing to the final three finishes. The blueprint sweeps across the turning case and eight threaded fasteners unwind. The camera then follows the balance wheel into the movement, crosses to the reverse as the rotor swings back into place and returns to a luminous dial. Take control at any time with the chapter buttons or by scrolling.

| Chapter | Interaction |
| --- | --- |
| Blueprint | Drag the red divider to compare linework and steel. |
| Openwork | Inspect the oscillating balance and gear train up close. |
| Assembly | Separate the sapphire, bezel, screws and case. Drag the divider for the technical view. |
| Calibre | Study the movement outside the case. |
| Balance | See the 3 Hz balance oscillate in a moving macro shot. |
| Winding rotor | Rotate the mechanism to see the reverse. |
| Luminescence | Watch the hands and markers light up. |
| [Night vision](https://djordje3002.github.io/Asterion/#lume) | Zoom into the dial and switch the glow between mint, ice blue and amber. |
| [Crown](https://djordje3002.github.io/Asterion/#crown) | Inspect the fluted winding crown and turn it to advance the hands five minutes. |
| Finishes | Try steel, rose gold or onyx and drag to inspect the bracelet. |

A critically damped spring smooths changes in scroll speed. Scroll, swipe vertically or use the arrow keys. The index opens a chapter list and a pause control. Drag the model to turn it and double-click to reset the viewing angle. With reduced motion enabled the site skips the tour and cuts directly between chapters.

## Engineering

- [case.js](case.js) builds the stepped bezel, recessed fasteners, knurled crown, caseback and linked bracelet.
- [calibre.js](calibre.js) builds the skeleton bridges, gears, balance, rotor and hands around independent pivots. The motion is illustrative. This is a design study, not a timekeeping instrument.
- [studio.js](studio.js) batches rigid pieces by material and lights them with a generated HDR environment. A depth and colour shader draws the blueprint from the same geometry.
- [app.js](app.js) coordinates the camera, controls, lighting and chapter transitions.

## Verification

Run `node --test assembly.test.cjs` from the project directory to check the eight fastener pivots, mesh coordinates and animation transforms without a browser. No additional modules are required.

## Run

Clone the repository and open `index.html` in a WebGL 2 browser, or serve the directory with `python3 -m http.server 8080`. No package installation or build step is required. GitHub Pages serves the root of `main`.

Three.js r188, Anton and Manrope are bundled locally. See [Three.js licence](THREE-LICENSE.txt), [Anton licence](anton-OFL.txt) and [Manrope licence](MANROPE-LICENSE.txt).
