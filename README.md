# Skyline Kuchai · Type C

[Open the apartment planner](https://weishennn.github.io/skyline-kuchai/)

A browser-based 3D and 2D planning model for the 920 sq ft Type C apartment. The site runs from a single self-contained `index.html`. Open that file for an offline copy. Layouts autosave in the current browser on the current site. Download a JSON layout before resetting the browser or moving to another device.

## Layouts

- **Single desk** keeps one 160 × 80 cm UTMANING desk by the window, the Regular chair, MALM bed and PAX wardrobe. Two desks need 320 cm on the estimated 310 cm wall. The 34 cm gap between PAX and the bed blocks the simulated walker.
- **Clear aisle** keeps the bed, one workstation and both LANESUND cabinets in the master. PAX and the second workstation go in Bedroom 2. With the cabinets closed there is a 62 cm aisle to the chair. Bedroom 3 stays empty.
- **Compact desks** keeps both workstations in the master with smaller 140 × 60 cm desktops. Check working space around the bed.
- **Split setup** keeps the full-size desks and chairs, one pair in each spare room. The two display cabinets then fit beside the wardrobe in the master.
- **Developer shell** shows the kitchen and bathroom fittings without the personal pieces. The styling accessories on desks can be switched off in view settings.

## Walk through the apartment

[Start in the master bedroom](https://weishennn.github.io/skyline-kuchai/?walk=master) or [start at the entrance](https://weishennn.github.io/skyline-kuchai/?walk=foyer). These links use your current layout. [Preview Clear aisle](https://weishennn.github.io/skyline-kuchai/?walk=master&preview=aisle) to see the alternative without changing your edits. In the editor, choose **Walk** to start in the room you are viewing.

Drag or swipe to look. Hold W / S to move, A / D to sidestep, or use the joystick. Arrow keys move and turn. Tap visible floor to walk straight toward it. The room menu changes starting point and the mini map tracks your location. Exit walk or press Escape to edit again.

The model uses a 160 cm eye height and a 44 cm wide walker. Walls, windows and visible furniture footprints block movement. Interior doors are shown open and the balcony opens in the centre. The ceiling lights and city view are illustrative. The route is a simulation. Verify clearance in person, including chair travel and cabinet doors.

## Controls

Click the room name to switch rooms, and use the neighbouring layout button to compare setups. Drag the background to orbit, right-drag to pan and scroll or pinch to zoom. Click an item to edit dimensions, elevation, colour, position or room. Drag the piece to move it. Drag within the fixed room boundary. To transfer a piece, change **Room** in the item details and apply. An edit that crosses a wall, blocks a door swing or collides with another piece is rejected. Conflicting pieces from older edited layouts are retained as hidden, unplaced items.

| Shortcut | Action |
| --- | --- |
| V / H / M | Select / pan / floor ruler |
| Arrow keys | Nudge the selected item 1 cm |
| Shift + arrow | Nudge 10 cm |
| R | Rotate 90° |
| Ctrl or ⌘ + Z | Undo |
| Ctrl or ⌘ + Shift + Z | Redo |
| Escape | Clear measurement and selection |

Add furniture accepts a product URL and dimensions from a listing. Paste the chosen variant’s size in width × depth × height order. The parser recognises mm, cm and m, including sizes embedded in a product slug. Confirm the order and outer dimensions. The planner stores links locally and makes no requests to the shop.

## Scale and limits

The footprint follows the provided dimension lines, 9.30 m across and 10.50 m deep, including the stepped entrance and the separately projecting A/C ledge. The stated 920 sq ft is a unit area. Interior clear floor area differs because of walls, the entrance and service areas. The interior drawing is a proportional reconstruction. The ceiling is assumed to be 2.70 m. Wall thickness, sill heights, door positions and furniture shapes are estimates.

The [developer walkthrough](https://my.matterport.com/show/?m=Lh7N631SwyH) was measured with its metric floor-plan ruler. Curtains, linings and built-ins hide parts of the shell.

| Feature | Approximate scan reading | Model |
| --- | --- | --- |
| Master, across lined sleeping area | 2.87 m | 3.10 m estimated bare width |
| Master, curtain to wall return | 3.06 m | 3.20 m |
| Master, full length through entry | 4.29 m | 4.45 m |
| Master entry width | 1.99 m | 2.00 m |
| Middle bedroom width | 2.60 m | 2.60 m |
| Small bedroom width | 2.56 m | 2.60 m |
| Living area width | 2.93 m | 3.04 m |
| Common bathroom depth | 2.54 m | 2.56 m |

The gift groups represent red stickers visible on base cabinets, hob, cooker hood, mixer tap, basins, toilets, instant shower heaters and small sanitary fittings. The sink position follows the drawing. Smaller accessories are grouped with each bathroom by analogy. Verify the final package against the developer’s inventory. No tour imagery or scan files are included.

- [IKEA MALM storage bed](https://www.ikea.com/ph/en/p/malm-storage-bed-black-brown-60404809/) has a 195 × 210 cm outer frame for a 180 × 200 cm mattress.
- [IKEA UTMANING](https://www.ikea.com/my/en/p/utmaning-gaming-desk-sit-stand-electric-black-s29571693/) uses a 160 × 80 cm desktop. The depicted seated height is adjustable through the item editor.
- [PAX / MEHAMN size reference](https://www.ikea.com/my/en/p/pax-mehamn-wardrobe-with-sliding-doors-grey-beige-black-double-sided-walnut-s09630622/) gives 200 × 66 × 236.4 cm. The planner depicts a dark frame and walnut panels.
- [Secretlab TITAN Evo specifications](https://assets.secretlab.co/assets/secretlab-titan-evo-technical-specification.pdf) give both sizes a 70 cm wheelbase. Heights and armrest settings are illustrative.
- LANESUND dimensions and glass doors follow the supplied specification.

Fit checks cover visible footprints, room boundaries, door arcs, height overlap and the assumed ceiling. Chairs can slide partly under a desk. Verify wall-to-wall measurements, outlets, actual installation space, chair travel, door access and walking clearance before purchase.

## Development

Use Node.js 22 or newer. Run `npm ci`, `npm test`, `npm run build` and `npm start`. The server listens on 127.0.0.1 only. Rebuild after editing the files in `src/`. Commit the regenerated `index.html` along with the source. GitHub Pages serves the root directory of the main branch.

Third-party notices are in [THIRD_PARTY.txt](THIRD_PARTY.txt).
