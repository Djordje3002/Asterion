# Asterion · Arc One

**[Open the interactive atelier](https://djordje3002.github.io/Asterion/)**

Arc One is a fictional skeleton wristwatch, modelled in code. Slide from the drafting table into a polished case, separate its layers and turn the working movement over. A single 3D model carries the story through seven chapters.

| Chapter | Interaction |
| --- | --- |
| Blueprint | Drag the red divider to compare linework and steel. |
| Openwork | Inspect the oscillating balance and gear train up close. |
| Assembly | Watch the sapphire, bezel, dial and case separate along the shaft. |
| Calibre | Study the movement outside the case. |
| Winding rotor | Rotate the mechanism to see the reverse. |
| Luminescence | Watch the hands and markers light up. |
| Finishes | Try steel, rose gold or onyx and drag to inspect the bracelet. |

Scroll, swipe vertically or use the arrow keys. The index opens a chapter list and a pause control. Drag the model to turn it and double-click to reset the viewing angle. Reduced motion is supported.

## Engineering

- [case.js](case.js) builds the stepped bezel, recessed fasteners, knurled crown, caseback and linked bracelet.
- [calibre.js](calibre.js) builds the skeleton bridges, gears, balance, rotor and hands around independent pivots. The motion is illustrative. This is a design study, not a timekeeping instrument.
- [studio.js](studio.js) batches rigid pieces by material and lights them with a generated HDR environment. A depth and colour shader draws the blueprint from the same geometry.
- [app.js](app.js) coordinates the camera, controls, lighting and chapter transitions.

## Run

Clone the repository and open `index.html` in a WebGL 2 browser, or serve the directory with `python3 -m http.server 8080`. No package installation or build step is required. GitHub Pages serves the root of `main`.

Three.js r188, Anton and Manrope are bundled locally. See [Three.js licence](THREE-LICENSE.txt), [Anton licence](anton-OFL.txt) and [Manrope licence](MANROPE-LICENSE.txt).
