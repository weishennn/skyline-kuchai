# Skyline Kuchai · Type C

[Open the apartment planner](https://weishennn.github.io/skyline-kuchai/)

A browser-based 3D and 2D planning model for the 920 sq ft Type C apartment. The site runs from a single self-contained `index.html`. Open that file for an offline copy.

## Sharing one home

Each visit starts in **View**. Drag anywhere to orbit in 3D or pan the floor plan. Choose **Edit** to unlock furniture, changes, undo and saved revisions. Returning to View keeps your room and saved edits. This toggle prevents accidental changes on the family homepage.

For friends, open **Share** in View or the save menu in Edit and select **Copy view-only link**. The [home tour](https://skyline-kuchai-family.honedcockatoo32.chatgpt.site/view.html) shows the most recent saved home in 3D, Plan and Walk. It checks for updates every six seconds while visible, pausing during gestures and Walk. Visitors can view dimensions but cannot edit, save, open history or see stored furniture in the tour. Anyone who has the separate public GitHub homepage can still edit.

The tour has a separate entry point. Run `npm run build:guest` and deploy `dist/view.html` alongside the Sites worker serving the read-only `GET /api/view` endpoint. It cannot be served standalone from GitHub Pages.

Open [the GitHub Pages homepage](https://weishennn.github.io/skyline-kuchai/) on each phone or computer. Everyone who visits the public homepage can view and edit the same home. No account, invitation code or previous visit is required. **Copy family link · Edit** copies that short address. **Family · Saved** confirms the layout reached the server. Releasing a valid drag, applying edits, changing presets, undoing or storing furniture triggers an automatic save.

You can edit together. Moving a bed while someone moves the desk saves both changes. Even on the same piece, changing the finish and moving it can be combined. **Review edits** appears if two people choose different positions for one piece, remove and edit the same piece, or create a collision. Choose which conflicting changes to keep. Compatible changes from both sides are retained. Replacing the entire layout or opening an older draft without matching furniture IDs can require choosing a whole layout.

Active screens check every three seconds and when the page returns to the foreground. Finish your drag, apply or cancel an edit, close previews or leave Walk to see incoming changes. Undo keeps compatible family edits and stops at a conflicting step. Offline changes are queued in browser storage when available. Restoring one of the last 25 versions creates a new shared version. Supported product links retain their path and numeric variant. Camera position and temporary previews stay on each device.

**Open local layout** in the save menu takes you to the [local-only workspace](https://weishennn.github.io/skyline-kuchai/?project=local). Earlier local designs, previews and offline copies stay separate. Old family bookmarks still work. The Sites Worker issues short-lived anonymous edit sessions for the GitHub planner and stores revisions in D1.

## Master bedroom and whole-home finishes

[Compare five Bedroom 2 layouts and Malaysian prices](https://weishennn.github.io/skyline-kuchai/?room=second&ideas=work) or [try the recommended study in 3D](https://weishennn.github.io/skyline-kuchai/?room=second&preview=second-work). Each preview saves to its own browser workspace. The comparison uses the initial coordinates. Applying an option from the family planner asks for confirmation and changes only the four matching pieces in Bedroom 2. Other rooms, gifts and stored pieces stay intact. The diagrams use centimetres from the top left inside corner. Tests also check a room 2 cm shorter. Check the external frame dimensions, curtains, window handles, sockets and wardrobe access on site before ordering.

The raised divan has 10 cm legs, a 15 cm base and an illustrative 20 cm mattress. Its 70 cm model height includes pillows. For the desk along the right wall, the drawer passes above the foot of the bed with the desk set at 78 cm and the chair rolled back 10 cm in the simulation. Product prices are indications, and the desk budget uses the owner's estimate.

[Edit the master](https://weishennn.github.io/skyline-kuchai/?room=master) or [see the whole apartment](https://weishennn.github.io/skyline-kuchai/?room=all). The editor opens straight overhead with equal scale on both axes. Use **Angle** to orbit or **Walk** to view the room from the doorway. The eye button hides the walking controls and the camera saves a PNG. Wall cases and pegboards cut away in overhead views so you can select the pieces below them. Use the furniture list to select the wall pieces.

| Walk preview | Master bedroom | Clearance in the starting layout |
| --- | --- | --- |
| [MALM 165](https://weishennn.github.io/skyline-kuchai/?room=master&walk=master&preview=malm165&clean=1) | Two 150 × 70 cm MAGNUS Pro desks, Regular and Small TITAN chairs, 165 × 210 cm bed, 200 × 46 × 236 cm wardrobe and one 121 × 37 × 152 cm LANESUND | 54 cm past the wardrobe, 62 cm past LANESUND, 47 cm behind tucked chairs. Pulling both chairs out 30 cm leaves only 17 cm. |
| [Twin studio](https://weishennn.github.io/skyline-kuchai/?room=master&walk=master&preview=twin&clean=1) | Two 150 × 70 cm MAGNUS Pro desks, Regular and Small TITAN chairs, MALM, PAX and one LANESUND | The 34 cm aisle blocks the 44 cm walker. A 21.5 cm chair tuck leaves 3.5 cm behind each base. |
| [Solo studio](https://weishennn.github.io/skyline-kuchai/?room=master&walk=master&preview=solo&clean=1) | One MAGNUS Pro with a Regular chair and two LANESUND cabinets | The same tight aisle and chair clearance remain. |
| [Twin · Queen](https://weishennn.github.io/skyline-kuchai/?room=master&walk=master&preview=roomy&clean=1) | Both stations, a 156 × 205 cm queen frame and a custom 40 cm deep sliding wardrobe. MALM and PAX are in Storage. | The foot gap is 63.5 cm. Both chairs tuck 26 cm under the desks, leaving 47 cm to walk behind them. With the chairs in use this passage can close. |

Two [MAGNUS Pro Regular desks](https://assets.secretlab.co/assets/secretlab-magnus-pro-compact-pro-proxl-tech-spec-en.pdf) need at least 300 cm along the window. The model leaves 4 cm at each end and 2 cm between them. The furnished scan suggests only 287 cm of lined width. Check the actual finished wall before ordering. The overhead cases, window shelf, pegboards, accessories and lighting are illustrative. Verify mounting and clearance on site.

MALM 165 uses requested centimetres for the **outer** frame and wardrobe. The listed 70⅞ × 78¾ inch mattress measures 180 × 200 cm and would be wider than that frame. The [Malaysian PAX / MEHAMN](https://www.ikea.com/my/en/p/pax-mehamn-wardrobe-with-sliding-doors-dark-grey-black-double-sided-walnut-s39630588/) is 66 cm deep. Select the wardrobe to compare it with the requested 46 cm depth. The 66 cm option leaves only 34 cm at the bed foot.

[Bedroom 2](https://weishennn.github.io/skyline-kuchai/?room=second) in MALM 165 has a queen, shallow cupboard, [TTRacing Duo V3 Black](https://ttracing.my/products/ttracing-duo-v3-gaming-chair?variant=7196603121726) and a [160 × 60 cm 18 mm CF + Drawer desk](https://my.shp.ee/NJ75ckJL). The 71–118 cm electric desk starts at 74 cm. With its back in the same position it leaves 51 cm to the bed, up from 31 cm. This measurement excludes the chair and open drawer. The drawer travel, leg placement and accessories are illustrative. The chair assumes low armrests. The shared layout can differ from the preset.

**Compare desks** previews the carbon desk, two walnut OKDO ARISE sizes and a fixed-height dark oak Anker. Try a height or open the electric desk’s drawer locally. **Use this desk** applies the replacement and height to the layout. The preview and drawer position stay local. Prices are estimates before delivery. Earlier studio options use a 48 × 51 cm desk chair. [Open the previous studio](https://weishennn.github.io/skyline-kuchai/?project=studio) to see its local autosave. Walk previews restore the editor on exit.

## Earlier furnished home

[See the earlier apartment](https://weishennn.github.io/skyline-kuchai/?project=furnished&room=all) or [walk from the entrance](https://weishennn.github.io/skyline-kuchai/?walk=foyer&preview=home). The walk preview keeps existing edits intact. The furnished planner saves separately from the earlier version. The save menu lists earlier browser designs and a shortcut back to the family layout after you join.

| Room | Starting furniture | Space to check |
| --- | --- | --- |
| [Master bedroom](https://weishennn.github.io/skyline-kuchai/?project=furnished&room=master) | MALM, one 160 × 80 cm UTMANING desk, TITAN Regular and two LANESUND cabinets | The aisle is 62 cm with cabinet doors closed. PAX stays full size in Storage. |
| [Bedroom 2](https://weishennn.github.io/skyline-kuchai/?project=furnished&room=second) | 156 × 205 cm queen frame, 160 × 80 cm UTMANING desk, TITAN Small and 60 × 40 cm sliding cupboard | 60 cm side aisle, 31 cm foot gap and 28 cm of chair travel before reaching the cupboard |
| [Bedroom 3](https://weishennn.github.io/skyline-kuchai/?project=furnished&room=third) | 156 × 205 cm queen frame, 80 × 40 cm sliding cupboard, 80 × 40 cm table and 32 cm stool | 60 cm side aisle, 49 cm at the foot. Tuck the stool under the table to pass. A 256 cm finished width reduces the aisle to 56 cm. |
| [Living room](https://weishennn.github.io/skyline-kuchai/?project=furnished&room=living) | 215 × 90 cm sofa, 180 × 38 cm cabinet and 55-inch TV | 168 cm between sofa and cabinet in the model |
| [Dining area](https://weishennn.github.io/skyline-kuchai/?project=furnished&room=dining) | 160 × 85 cm table with four chairs | 77.5 cm on the right with chairs in their starting positions, or 66.5 cm at 293 cm room width |

The sample queen frames assume a 150 × 200 cm mattress. The slim cupboards suit folded clothes. These are editable planning sizes. Use the seller’s outside measurements for a specific model. Decorative objects, rugs, wall art and desk accessories can be switched off together in **View settings**.

## Other layouts

- **Door-side desk** keeps the same furniture and moves the middle bedroom desk near the entrance, with the queen bed by the window. This gives 77 cm between the bed and the desk, with 17 cm of chair travel.

- **Single desk** keeps one 160 × 80 cm UTMANING desk by the window, the Regular chair, MALM bed and PAX wardrobe. Two desks need 320 cm on the estimated 310 cm wall. The 34 cm gap between PAX and the bed blocks the simulated walker.
- **Clear aisle** keeps the bed, one workstation and both LANESUND cabinets in the master. PAX and the second workstation go in Bedroom 2. With the cabinets closed there is a 62 cm aisle to the chair. Bedroom 3 stays empty.
- **Compact desks** keeps both workstations in the master with smaller 140 × 60 cm desktops. Check working space around the bed.
- **Split setup** keeps the full-size desks and chairs, one pair in each spare room. The two display cabinets then fit beside the wardrobe in the master.
- **Developer shell** shows the kitchen and bathroom fittings without the personal pieces. The styling accessories on desks can be switched off in view settings.

## Walk through the apartment

[Start in the master bedroom](https://weishennn.github.io/skyline-kuchai/?walk=master) or [start at the entrance](https://weishennn.github.io/skyline-kuchai/?walk=foyer). These links use your current layout. [Preview Clear aisle](https://weishennn.github.io/skyline-kuchai/?walk=master&preview=aisle) to see the alternative without changing your edits. In the editor, choose **Walk** to start in the room you are viewing.

Drag or swipe to look. Hold W / S to move, A / D to sidestep, or use the joystick. Arrow keys move and turn. Tap visible floor to walk straight toward it. Walking starts at **1.5×** the previous pace. Tap the speed control to cycle between 1×, 1.5× and 2× on this device. Hold Shift for 2×. Move the stick gently to ease through tight spaces. The room menu changes starting point and the mini map tracks your location. Exit walk or press Escape to edit again.

The model uses a 160 cm eye height and a 44 cm wide walker. Walls, windows and visible furniture footprints block movement. Interior doors are shown open and the balcony opens in the centre. The ceiling lights and city view are illustrative. The route is a simulation. Verify clearance in person, including chair travel and cabinet doors.

Each of the seven hinged openings uses its original pivot and swing direction. The editor cuts the door leaves down with the walls. The walk view uses full-height doors opened 90° and checks the walker against the panels. The frames, lever handles, veneer, 3.8 cm thick leaves and 211 cm height are model estimates. Opening labels include the jambs.

## Dimensions

Use **cm / ft** beside the ruler to show or hide the overlay on your device. The editor saves this preference separately from the family layout. The whole-home view shows room sizes. Open a room for furniture widths and depths, then tap an item for height and nearby clearances. Small screens skip labels that would cover others. The master entry and the kitchen return are measured separately.

**View settings → All dimensions** lists all the rooms, visible items, wall spans, wall thicknesses and openings. Search by room, item or opening. Values use centimetres and decimal feet, rounded for display. A foot measures exactly 30.48 cm. Enter sizes in centimetres to see the feet conversion as you type.

## On your phone

Open the same site in portrait or landscape. Choose **Edit**. In portrait, swipe across the furniture strip and tap a piece to edit it. Drag the handle up for the full list or down for more drawing space. Tap the chevron to expand or collapse the panel. In landscape the list moves to the side. The expand icon hides it.

Pinch around a point to zoom and move two fingers together to pan. Tap **Move** for the placement controls. Use the arrows to adjust the position along the plan axes and tap **1 cm** to switch to **5 cm**. Red previews can be rotated freely. Drop to save a valid position or use **Store** to set the piece aside.

In Walk, move with the left joystick and swipe elsewhere to look around. Tap the map icon to see your position. Open the family link on another device to continue with the shared plan.

## Controls

Use the room menu for a close-up or **Whole apartment** to move pieces between rooms. The adjacent menu switches layouts. Drag open space to orbit, right-drag to pan and scroll or pinch to zoom.

1. Select furniture in the scene or the item list. The list reaches pieces obscured by other items. Edit dimensions, position, colour, elevation and room in the details panel. In **Floor plan**, gap labels measure to the next footprint or room edge. They exclude door swing and working space.
2. Drag across furniture and release in a clear spot to save immediately. A blocked landing stays visible in red. Keep rotating, drag to a new spot, or choose **Find fit** to look for a nearby position at any of the four angles. Switching between the floor plan and 3D keeps the preview. Walls stay fixed.
3. Drag well outside the room or use **Store** to set an item aside. **Clear room** stores all personal pieces in that room and keeps developer gifts in place. Undo restores the previous arrangement.
4. Open the destination room, choose **Storage**, then **Place**. Tap the suggestion or drag and release to keep it. **Done** also saves a valid rotation or nudge. Stored items retain their dimensions. Older layouts with conflicts also keep those pieces in Storage.

**Add furniture** checks all four angles by default. Choosing a specific rotation lets you try that angle first, even if the piece overlaps. In the master bedroom you can also select MALM and tap **Swap to Queen** to store the old frame in one step. Swap back or undo to restore it. Keeping PAX leaves 39 cm at the foot of the 156 × 205 cm queen in the standard bay. This blocks the 44 cm walker. The **Twin · Queen** preset also changes the wardrobe and chair positions to provide a wider path.

A TV centred on top of the console moves with it. You can move the screen separately. When storing both, put the console back first so the TV can find it again.

| Shortcut | Action |
| --- | --- |
| V / H / M | Select / pan / floor ruler |
| Arrow keys | Nudge the selected item 1 cm |
| Shift + arrow | Nudge 10 cm |
| R | Rotate 90° |
| S | Store a selected piece in the editor |
| Enter | Confirm a valid placement |
| Ctrl or ⌘ + Z | Undo |
| Ctrl or ⌘ + Shift + Z | Redo |
| Escape | Cancel placement or clear measurement and selection |

Add furniture accepts a product URL and dimensions from a listing. Paste the chosen variant’s size in width × depth × height order. The parser recognises mm, cm and m, including sizes embedded in a product slug. Confirm the order and outer dimensions. The planner makes no requests to the shop. Shared versions retain HTTPS product paths from IKEA, Shopee Malaysia, TTRacing Malaysia and Secretlab.

## Scale and limits

The footprint follows the provided dimension lines, 9.30 m across and 10.50 m deep, including the stepped entrance and the separately projecting A/C ledge. The stated 920 sq ft is a unit area. Interior clear floor area differs because of walls, the entrance and service areas. The interior drawing is a proportional reconstruction. The ceiling is assumed to be 2.70 m. Thickness is included in the model. The 310 × 320 cm master bay is measured between wall faces. Its exterior west wall is 20 cm, window and Bedroom 2 walls are 18 cm, and hall partitions are 16 cm. These thicknesses, sill heights, door positions and furniture shapes are estimates.

The [developer walkthrough](https://my.matterport.com/show/?m=Lh7N631SwyH) was measured with its metric floor-plan ruler. Curtains, linings and built-ins hide parts of the shell.

| Feature | Approximate scan reading | Model |
| --- | --- | --- |
| Master, across lined sleeping area | 2.87 m | 3.10 m estimated bare width |
| Master, curtain to wall return | 3.06 m | 3.20 m |
| Master, full length through entry | 4.29 m | 4.45 m |
| Master entry width | 1.99 m | 2.00 m |
| Middle bedroom | 2.60 × 3.18 m | 2.60 × 3.20 m |
| Small bedroom | 2.56–2.57 × 2.60 m | 2.60 × 2.56 m |
| Living and dining width | 2.93–2.96 m | 3.04 m |
| Common bathroom depth | 2.54 m | 2.56 m |

Both bathrooms include an editable 80 × 200 cm fixed glass screen with a 3 cm footprint for brackets. Openings are 70 cm in the master bath and 63 cm in the common bath. These are estimates. Amber question marks indicate that supply is unconfirmed. An older save gains a panel only where a shower is still visible. A conflicting panel goes into Storage. Removing a screen in a current save keeps it removed.

The other gift groups represent red stickers visible on base cabinets, hob, cooker hood, mixer tap, basins, toilets, instant shower heaters and small sanitary fittings. The sink position follows the drawing. Smaller accessories are grouped with each bathroom by analogy. Verify the final package against the developer’s inventory. No tour imagery or scan files are included.

- [IKEA MALM storage bed](https://www.ikea.com/ph/en/p/malm-storage-bed-black-brown-60404809/) has a 195 × 210 cm outer frame for a 180 × 200 cm mattress.
- [IKEA UTMANING](https://www.ikea.com/my/en/p/utmaning-gaming-desk-sit-stand-electric-black-s29571693/) uses a 160 × 80 cm desktop. The depicted seated height is adjustable through the item editor.
- [PAX / MEHAMN size reference](https://www.ikea.com/my/en/p/pax-mehamn-wardrobe-with-sliding-doors-grey-beige-black-double-sided-walnut-s09630622/) gives 200 × 66 × 236.4 cm. The planner depicts a dark frame and walnut panels.
- [Secretlab TITAN Evo specifications](https://assets.secretlab.co/assets/secretlab-titan-evo-technical-specification.pdf) give both sizes a 70 cm wheelbase. Heights and armrest settings are illustrative.
- LANESUND dimensions and glass doors follow the supplied specification.

Fit checks cover visible footprints, room boundaries, door arcs, height overlap and the assumed ceiling. Chairs can slide partly under a desk. Verify wall-to-wall measurements, outlets, actual installation space, chair travel, door access and walking clearance before purchase.

## Development

Use Node.js 22 or newer. Run `npm ci`, `npm test`, `npm run build` and `npm start`. The server listens on 127.0.0.1 only. Rebuild after editing the files in `src/`. Commit the regenerated `index.html` along with the source. GitHub Pages serves the root directory of the main branch.

Third-party notices are in [THIRD_PARTY.txt](THIRD_PARTY.txt).
