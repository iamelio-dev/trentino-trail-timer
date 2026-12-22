# Trentino Trail Timer

A minimal 3D map of Trentino for choosing a trail and timing the hike in real minutes. Pick one of 1,651 trails, start the hike, and a marker moves along the real terrain at walking pace.

Made with three.js.

## Run it

```bash
npm install
npm run build
npx serve dist/site
```

`dist/site` is the hosted version, which loads terrain piece by piece. `dist/index.html` is the whole thing in a single file.

Pushing to `main` builds and publishes the site to GitHub Pages.

## Data and fonts

- Trails, official times and place names: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL
- Elevation: Copernicus DEM GLO-30, © DLR 2010–2014, © Airbus 2014–2018, provided under Copernicus by the EU and ESA
- Typefaces: Bebas Neue and Switzer, downloaded from [Fontshare](https://www.fontshare.com) during the build

Times are estimates, not for navigation.
