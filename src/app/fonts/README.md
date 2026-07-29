# Local fonts

`geist-latin.woff2` and `geist-mono-latin.woff2` are the Latin variable fonts
used by the application. They are self-hosted through `next/font/local`, so a
production build does not contact Google Fonts.

Geist is distributed under the SIL Open Font License 1.1:
https://github.com/vercel/geist-font

Chinese text uses the operating system's CJK sans, serif, and Kai font stacks
defined in `src/app/globals.css`. This avoids shipping a large CJK webfont and
removes font downloads from the first page load.
