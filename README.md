# Scent and Glow

Online cosmetics shop. Customers browse, fill a bag and send the order on WhatsApp. Payment is mostly by EcoCash, agreed in the chat.

It is a plain static site with no build step. To view it, run `python3 -m http.server` in this folder and open http://localhost:8000.

## Changing the shop

Everything the owner changes is in `products.js`:

- `whatsapp`: the shop number with country code, digits only.
- `soon:true`: shows Coming soon and a WhatsApp question instead of a price. To start selling, remove it and add a price.
- `PRODUCTS`: names, sizes, prices, shades, photos, how to use, and what goes well with what. These are samples for now.
- `soldOut:true` stops orders for a product. `was:12` shows an old price crossed out.
- `ROUTINE`: which products each answer in the routine finder suggests.

To use a real photo, put it in `img/` and change the file name in `PRODUCTS`. Portrait photos at 4:5 (such as 720 x 900) fit best.

## Card payments (Pay now)

Customers pay on Paynow's page by Visa, Mastercard or EcoCash. Each paid order is emailed to the shop. It is built and switched off.

Never put a key in this repository, because anyone can read it. Keys go in the host's environment variables:

- `PAYNOW_ID` and `PAYNOW_KEY`: from Paynow, under Integration Keys.
- `RESEND_KEY`: from resend.com, which sends the order emails.
- `ORDER_EMAIL`: where paid orders arrive. Until a domain is set up in Resend, this must be the email the Resend account uses.
- `PAYNOW_TEST_EMAIL`: the Paynow account's own email. Set it only while testing and delete it before going live.

To switch it on: make the products, prices and `delivery` prices in `products.js` real, add the variables, set `payOnline:true`, make one test payment, then ask Paynow to set the account live. The button stays hidden if any variable is missing.

Prices are worked out on the server from `products.js`, so a customer cannot change them in the browser.

## Files

- `index.html`: the page. `style.css`: the look. `app.js`: how it behaves.
- `privacy.html` and `404.html`: the privacy and not-found pages. `thanks.html`: the page after a payment.
- `api/` and `server/`: the payment step that runs on the server.
- `vercel.json`: caching and security headers for Vercel.

## Before launch

- Add the real products, prices and photos.
- Agree a returns policy and add it to "Before you buy".
- If the shop moves to its own web address, replace `scentglow.vercel.app` in `index.html`, `privacy.html`, `sitemap.xml` and `robots.txt`.

## Studio images

The current photos are 3D renders made by `tools/studio.py`. To make one again:

    pip install bpy pillow
    python3 tools/studio.py out 100 128 bloom

This writes `out/bloom.png`. Convert it to WebP before putting it in `img/`.
