# Reward Cards

A web app that keeps reward card barcodes on your phone and shows them at the till. No accounts and no server: cards, usage counts and the places cards are used are stored only on that phone. Looking up nearby shops sends a position rounded to about 100 m to OpenStreetMap’s Overpass service.

- Run locally: `python -m http.server 4560 --bind 127.0.0.1`
- Test: `node match.test.mjs`
- Publish: push to `main`; GitHub Pages serves this folder as it is.

Barcodes are read and drawn by [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) (MIT). Nearby shops come from [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
