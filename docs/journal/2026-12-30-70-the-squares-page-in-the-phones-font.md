# 2026-12-30 (70): `#squares` in the phone's own font, without the debug console

On townage.app the debug console's gear sat on the Settings button, and "Take them home" and "1 call to Allemande Left" were cut off. The test
page has its own `index.html`, so neither showed there: the site's one forces a wide monospace font on everything and loads eruda for everyone.

`index.html` now leaves both out when the page opens on `#squares`. Every other page is as it was. Walk the live page as well as the test page
when a layout changes.
