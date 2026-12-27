# Reward Cards

A web app that keeps reward card barcodes on your phone and shows them at the till. No accounts and no server: cards are stored only on the phone that added them.

- Run locally: `python -m http.server 4560 --bind 127.0.0.1`
- Test: `node match.test.mjs`
- Publish: push to `main`; GitHub Pages serves this folder as it is.

Barcodes are read and drawn by [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) (MIT). Nearby shops come from [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
