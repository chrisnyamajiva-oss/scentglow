# Scent and Glow

Online cosmetics shop. Customers browse, fill a bag and send the order on WhatsApp. Payment is mostly by EcoCash, agreed in the chat.

It is a plain static site with no build step. To view it, run `python3 -m http.server` in this folder and open http://localhost:8000.

## Changing the shop

Everything is in `index.html`, under `EDIT THE SHOP HERE`:

- `whatsapp`: the shop number with country code, digits only. It is still blank.
- `PRODUCTS`: names, sizes, prices, shades and photo files. These are samples for now.

To use a real photo, put it in `img/` and change the file name in `PRODUCTS`. Portrait photos at 4:5 (such as 720 x 900) fit best.

## Studio images

The current photos are 3D renders made by `tools/studio.py`. To make one again:

    pip install bpy pillow
    python3 tools/studio.py out 100 128 bloom

This writes `out/bloom.png`. Convert it to WebP before putting it in `img/`.
