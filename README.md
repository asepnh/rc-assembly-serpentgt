# Serpent Cobra GT RTR — 3D assembly guide

Interactive, step-by-step 3D assembly guide for the Serpent Cobra GT RTR (S811 GT), built from the exploded views on pages 14–19 of the manual / reference guide.

- **Step by step:** 53 steps across 10 sections (2-speed gearbox, differential, transmission centre, rear, front, steering, engine & clutch, shocks, radio, final). Parts fly into place along their assembly axis.
- **Exploded view:** slider to pull the whole car, or one section, apart.
- Click a part to identify it; hover a row in the parts table to highlight it.

Plain static site — no build step. Three.js r128 loads from cdnjs.

```
index.html   page + styles
lib.js       geometry helpers and part names (from the parts list, pp. 9–13)
model.js     every part's position, explode direction and the step list
app.js       viewer, step logic, picking, labels
manual/      manual pages 14–19 for reference
```

3D parts are simplified shapes sized from the drawings, not factory CAD.
