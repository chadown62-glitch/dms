# One-click Mac launch — SCRUM-48

Download the whole repository ZIP, extract it, then double-click **Launch_DMS.command** in Finder. Keep the Terminal window open: it hosts only the existing DMS.html on a random loopback port and opens your default browser. No installation or admin credentials are requested by the launcher. Requires an already available Python 3 runtime. If Finder or enterprise policy blocks execution, contact the administrator; do not bypass protections.

From the menu: List cameras → select the intended physical camera → Probe camera. Grant permission only if authorized. Start camera and calibrate only after explicit consent for the external runtime/model. The built-in webcam is not a substitute for identifying the Femto Bolt. Test stationary only.

Close the browser tab and stop the launcher with Ctrl+C when finished. A stationary operator smoke test on 14 December 2026 confirmed browser RGB acquisition and face tracking with the selected Femto Bolt in Safari using the experimental presentation-clock fallback. This does not establish hardware qualification, repeatable perception accuracy, or sensor exposure timing. If default browser is incompatible, use an approved compatible browser at the printed local address.

Developer smoke check: `bash Launch_DMS.command --check`. The check serves the actual HTML without launching a browser, verifies exact bytes and rejects a non-menu route. It does not validate Finder, permissions or physical camera acquisition.

## Approved manual launch fallback
If the downloaded command file is blocked, do not bypass Gatekeeper. When Python 3 and a terminal are already authorized, open a terminal in the extracted repository folder and run `python3 -m http.server 8000 --bind 127.0.0.1`. Open `http://127.0.0.1:8000/DMS.html` in the approved browser; leave the terminal open and use Ctrl+C to stop the server. This path was used successfully during the stationary operator smoke test. Finder launch remains unverified on that host. No admin access required for this already-authorized local workflow.
