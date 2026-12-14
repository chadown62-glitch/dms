# One-click Mac launch — SCRUM-48

Download the whole repository ZIP, extract it, then double-click **Launch_DMS.command** in Finder. Keep the Terminal window open: it hosts only the existing DMS.html on a random loopback port and opens your default browser. No installation or admin credentials are requested by the launcher. Requires an already available Python 3 runtime. If Finder or enterprise policy blocks execution, contact the administrator; do not bypass protections.

From the menu: List cameras → select the intended physical camera → Probe camera. Grant permission only if authorized. Start camera and calibrate only after explicit consent for the external runtime/model. The built-in webcam is not a substitute for identifying the Femto Bolt. Test stationary only.

Close the browser tab and stop the launcher with Ctrl+C when finished. Safari, physical camera and model accuracy remain unverified. If default browser is incompatible, use an approved compatible browser at the printed local address.

Developer smoke check: `bash Launch_DMS.command --check`. The check serves the actual HTML without launching a browser, verifies exact bytes and rejects a non-menu route. It does not validate Finder, permissions or physical camera acquisition.
