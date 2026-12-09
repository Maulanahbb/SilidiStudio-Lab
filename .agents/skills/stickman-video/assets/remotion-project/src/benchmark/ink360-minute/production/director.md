# Ink360 — The Courier Who Tried to Finish Early

**Episode:** INK360_SHORTCUT_01  
**Status:** original-fiction production candidate; not an approved engine release or publication.  
**Target:** 60 seconds / 1800 frames at 30 fps.  
**Narration:** English, verified Supertonic M1 pipeline. 21 cues, 168 spoken words.  
**Timing:** PENDING MEASURED VO. `cues.json` is the authoritative spoken text. Weights, minimum frames, tail allowances and normalized events are directing intentions, not measured speech timestamps.

## The one recommendation

Keep the recognizable B courier and develop one coherent delivery mishap. The courier guesses two detached destination labels because he wants to leave early. When a supervisor notices the error, he tries to hide the permanent serial number instead of checking it. That physical deception occupies both hands and causes a second parcel to slide. After the shared rescue, he admits the mistake, checks the dispatch book, secures the correct labels, and earns the keys.

This gives each camera movement a reason: follow his route, expose what he is hiding, or reveal the next physical danger. It also turns the requested front/side/back coverage into storytelling rather than a character turntable.

## Story logic and continuity

- **Parcel A:** permanent ID **17**, correct destination **NORTH**.
- **Parcel B:** permanent ID **42**, correct destination **SOUTH**.
- Labels begin **detached**. The courier guesses: SOUTH on 17 and NORTH on 42. His mistake is skipping the book; simply exchanging two known destinations would not actually save a route.
- The dispatch book contains exactly two matching rows: **17 → NORTH** and **42 → SOUTH**. These relationships never change between shots.
- Parcel A has the same printed ID on its back/side and bottom. Turning the removable paper label away cannot change that permanent identity.
- Parcel B slides because the courier's elbow/hip nudges it toward the cart edge while he is occupied with A. Give the slide a visible cause; it must not drift on a motionless level cart by itself.
- The courier abandons A to catch B. The supervisor catches A. At the shared freeze, each character holds exactly one parcel.
- Both parcels return to the office/cart together. They are corrected there, then loaded once more. No teleporting boxes and no duplicated parcel instances.
- The supervisor retains the keys until the final handoff. The van may be open for loading; the keys are permission to depart.
- The street, cart, van and office are one connected space. Maintain the world transform across cuts. Show the office doorway before entering, with the same interior visible through it as in the following shot.

## Director beat sheet

Camera azimuth is relative to the courier: 0° front, 90° side, 180° back, 270° other side. These are coverage intentions; solve actual world positions against the built scene and collision/occlusion checks.

| Key | Physical action and attention | Acting direction | Camera and readable payoff |
| --- | --- | --- | --- |
| shortcut | Courier takes the two loose labels and presses the wrong one onto A. Gaze follows label→box. | A quick glance toward the exit, impatient brows, decisive careless slap. | Open on the hand already in motion; include face and both parcels so the hook has physical evidence. |
| destinations | Present NORTH and SOUTH and their distinct parcels in the same geography. | Courier alternates eyes between the two labels, satisfied without reading the printed numbers. | Two short matching inserts or one lateral push; preserve left/right parcel order. |
| unchecked | Fingers pass over the permanent ID without pausing. | Small smug smile, chin lifted; eyes go to the van, not the viewer. | Close three-quarter shot that lets the audience see the ignored ID. |
| load_follow | Courier loads the parcel at the rear, then walks along the van toward the driver door. | Gait has heel plant, weight transfer and arm swing; slight eager acceleration. Look ahead along route. | **Tracking arc 1:** camera travels with him from front three-quarter through profile to rear three-quarter, about 180° over the beat. Minimum 135 frames. Avoid passing through the vehicle or a wall. |
| stop | Supervisor raises an open palm; courier decelerates and plants both feet. | Eyes stop first, then head, then torso. One small forward overshoot and recovery. | Reverse to supervisor's palm in foreground and courier behind; establishes the stop line. |
| backwards | Supervisor indicates the wrong labels, then the book/clipboard mapping. | Supervisor is calm and specific. Courier's smile drains; one brow lifts. | Clean two-shot with the pointed-at label visible. This line is narrator-delivered quotation; no unverified lip-sync claim. |
| closing_time | Courier looks from supervisor to the office wall clock, then back. | Tight mouth, compressed shoulders, calculating sideways glance. | Brief clock insert bracketed by the same eyeline. The clock is a story prop, not the master timing source. |
| turn_box | Courier rotates A so the incorrect paper faces away. | Anticipation in fingers and shoulders; hands stay attached to the turning box. Eyes track the paper disappearing. | Follow the box turn enough to show intent, while keeping the supervisor's sightline understandable. |
| false_relief | He sets A down and presents its blank face. | Short relief exhale; a premature smile and tiny chest lift. | Hold a clean silhouette for the false victory. No camera movement needed here. |
| stamp_reveal | Supervisor leans to see the opposite side and points to the permanent 17. Courier's eyes follow the point. | Smile freezes, pupils shift to the stamp, then the head follows. | **Evidence arc:** camera moves around the box/character to reveal the already-existing stamp, minimum 105 frames. The number is on actual geometry. |
| second_stamp | Courier covers that stamp, tips A, and discovers the same ID below. | His free hand snaps to the second stamp; elbow opens outward. A visibly fumbled cover, not graceful posing. | Low three-quarter insert looking toward the bottom face. Keep fingers separate from the printed evidence before they cover it. |
| hands_full | Both hands now hold/hide A; his elbow or hip nudges B. | Torso twists, knees flex, eyes flick between the two blocked stamps. | Wider shot establishes the cause of the next slide. Keep B near the visible edge. |
| parcel_slide | B slips toward the cart edge. Courier notices late. | Eyes dart down first; brows rise and mouth tightens before the body lunges. | Track B briefly, then include the reaching courier. Motion must accelerate plausibly toward the edge. |
| double_catch | Courier releases A and catches B; supervisor catches A. | Clear anticipation→lunge→contact→weight recovery. Supervisor braces with both feet. | Wider dynamic angle preserving both boxes in frame. Minimum 90 frames. Move laterally with the rescue; avoid fast spins here. |
| caught_pause | Each holds one box; they look at each other. | One sheepish blink from courier; supervisor's raised brow. Hold for a short comic pause, not dead air. | Stable two-shot. Silence in narration tail may expose cloth movement/breath/ambient sound; ambience continues. |
| admit_return | Courier indicates the loose labels honestly, lowers his shoulders, and carries the box back toward the office. | Embarrassment softens into attention. Look at supervisor during admission, then at the route and doorway. | **Tracking arc 2:** rear three-quarter→other profile→front three-quarter, approximately the remaining 180° of character coverage. Minimum 135 frames. Reveal the open office through its real doorway before cutting inside. |
| book_match | Supervisor traces17→NORTH, then42→SOUTH. Courier checks actual stamps against each row. | Deliberate eye and finger shifts; one small confirming nod per match. | Over the courier's shoulder to the ledger, then a close hand/label view. Left/right order remains stable. |
| secure_labels | Courier ties the correct tags on and checks that each is secure. | Focused mouth, shoulders relaxed, small controlled hand work. No impossible knot simulated by a floating tag. | Detail shot; the visible attachment may use an authored tie/loop state. Mark it as procedural animation, not simulated cloth/rope physics. |
| check_then_load | Courier checks17/NORTH and42/SOUTH before placing them into the van. | Read→confirm→lift→place, with a visible pause before each lift. | Follow from office exit toward van, then close on the second placement. Minimum 105 frames; use a cut only if the travel cannot read at actual measured VO speed. |
| keys | Supervisor gives the key ring; courier receives it with an open hand. | Eye contact, restrained smile, brief grateful nod. | Medium two-shot with the transfer centered away from face silhouettes. One key-ring instance changes attachment. |
| payoff | Courier closes the van rear door, checks the labels once more through the opening/last glimpse, and leaves for the driver side. | Relief without smugness; motion resolves into purposeful walking. | Pull back enough to see the now-correct parcels, both characters and connected street. End on a resolved action, not an arbitrary orbit. |

## Camera coverage contract

- `load_follow` and `admit_return` together cover the front, both profiles and rear of the courier. Call this **360° viewpoint coverage across the story**, not a single uninterrupted 360° orbit unless the implemented path truly makes that complete circuit.
- Camera follows an **actor/prop target in world coordinates**. Do not keep looking at a fixed point after the character walks away.
- Lead the movement slightly: eyes/path first, camera acceleration next. Ease into and out of tracking rather than linearly sweeping constant-speed circles.
- Preserve screen direction for each leg of the journey. A visible turn or neutral frontal shot motivates crossing the action axis.
- Keep head/hand/parcel separation readable. A technically reachable hand can still be hidden behind the box or merge with its silhouette.
- During the return track, the doorway must open into the room the next shot uses. Preserve positions of shelves, desk, book and windows.
- If a wide orbit hits a facade, revise the path/shot design. Do not rotate the whole world or make walls disappear halfway through a shot to pretend the camera can pass through them.

## Acting contract

1. **Task-directed gaze.** Default targets are labels, serial stamps, moving parcel, supervisor, dispatch book, and travel path. Direct-to-camera gaze is not the neutral default.
2. **Eyes→head→body.** Use that order for discovery, attention shifts and panic. A tiny delay makes intention visible without adding idle time.
3. **Contact lifecycle.** Anticipate→reach→attach→manipulate→release→recover. Keep grip active while turning/lifting; release before recoiling or lunging away.
4. **Stable support.** Planted feet stay in world space until a marked step begins. Walking requires a real stance/swing cycle; a rotating root does not count as a pivot step.
5. **Expression variety.** Impatient confidence→premature relief→caught calculation→panic→sheepish pause→focused cooperation→relief. Do not spread the same worried face across the entire episode.
6. **Two-character timing.** Supervisor reacts after seeing evidence or motion. Their gestures should answer the courier rather than loop independently.
7. **Readable hands.** A key/tag/parcel changes attachment only at an explicit contact event. Do not hide ownership errors behind a camera cut.

## Sound and captions

- Keep one continuous street ambience bed through exterior cuts. When entering the office, change filtering/perspective gradually while maintaining continuity at the doorway.
- Build separate VO, ambience, music and discrete Foley stems. Paper handling, cardboard friction, footsteps, two catches, page turn, keys and latch use the same event schedule as the physical animation.
- Foley levels/events in `cues.json` are starting intentions. Measure and balance against the actual voice; do not call them verified loudness values.
- Caption text must derive from the spoken cue, then be timed from measured speech/ASR. Any proportional word placement remains `estimated` until checked.
- Use short caption chunks with a highlighted operative word when useful. Avoid covering faces, the permanent 17/42, NORTH/SOUTH, or the key handoff.
- The quote “Those destinations are backwards” is spoken by the narrator in this version. Do not invent a separate character voice or claim lip-sync.

## Hooks and packaging

**Selected hook:** “This courier guessed the labels so he could finish early.”

Alternatives for a later controlled test, not additional lines in this render:

1. “He guessed two labels. Then started hiding the numbers.”
2. “Two loose labels. One shortcut. A very long finish.”

**Cover text:** `TWO LABELS. ONE BAD GUESS.`  
**Cover image direction:** the double-catch moment, both parcels visible, courier caught mid-recovery, supervisor calmly holding the other box. Preserve the B character identity. Minimal text, no fabricated metrics or platform claims.

**Caption draft:**

> Two loose labels. One rushed decision. An original animated workplace story about a shortcut that went the long way around. Would you check the numbers before loading?
>
> #Animation #ShortStory #Courier #WorkplaceComedy

## Measurement card

- **Hypothesis:** task-directed gaze, physical cause/effect and two motivated tracking arcs make the minute episode feel more alive and spatially coherent than the four-second B test.
- **User-review measures:** can a viewer explain why the labels are wrong; identify each box during the rescue; recognize the same street/office across cuts; and see distinct emotional intentions without relying on narration?
- **Technical gates:** actual native dimensions/fps/frame count; full decode; voice provenance and actual duration; no truncated cues; contact/support/ownership checks; per-shot occlusion and temporal review; final encoded loudness measurement.
- **Comparison scope:** the prior B clip is an art/action baseline, not a one-variable distribution experiment. This production changes multiple aspects at once. No retention or growth uplift may be inferred from a rendered video.
- **Channel KPI baseline:** `[DATA WAJIB]`. No channel ID or publication approval is assumed.
- **Evaluate:** after the first complete minute render and Maul's visual feedback. Rework the biggest observed defect before producing more episodes.

## Sources and production notes

- Read: project `Teks yang ditempel (1).txt` v0.4 and available `Buku_Pintar_Maul_v0.1.3.md`. Historical “Claude” wording is interpreted as the current assistant role; no external Claude artifact access is claimed.
- This is fiction in the animation experiment. It is not an invented Maul personal experience, a factual news account, or a Spiritual Journey script. No PB archive number is assigned.
- No religious quotation or factual claim requires a new source ledger in the narration.
- Keep original production assets and verified material licenses from the active branch. Reference video is for analysis only and is not part of this episode's frames/audio.
- No new channel, purchase, publication or engine release is decided by this document.

**UPDATE MODEL:** Maul's latest direction continues the B character and asks for richer acting, moving cameras and a one-minute episode. This candidate translates that into a single connected cause-and-effect story with explicit gaze, contact, props and camera coverage. Similarity and production-master approval remain for actual render review.

## Authoritative narration snapshot

**shortcut** — This courier guessed the labels so he could finish early.

**destinations** — One parcel belonged north. The other belonged south.

**unchecked** — The loose labels looked right. He never checked the numbers.

**load_follow** — He loaded the van and headed for the driver's door.

**stop** — Then his supervisor raised one hand.

**backwards** — Those destinations are backwards.

**closing_time** — The courier glanced at the clock. Nearly closing time.

**turn_box** — So he turned the first box around.

**false_relief** — The wrong label disappeared. Problem solved.

**stamp_reveal** — Except the number was stamped on the other side.

**second_stamp** — He covered it, then noticed another stamp underneath.

**hands_full** — Now both hands were hiding the evidence.

**parcel_slide** — And the second parcel started sliding.

**double_catch** — He lunged after it. His supervisor caught the first.

**caught_pause** — For a moment, neither of them moved.

**admit_return** — Then he stopped pretending and pointed at the loose labels.

**book_match** — Together, they matched each parcel to the dispatch book.

**secure_labels** — The courier tied the correct labels on securely.

**check_then_load** — This time, he checked the numbers before loading.

**keys** — His supervisor finally handed him the van keys.

**payoff** — His shortcut had taken longer than doing it right.

