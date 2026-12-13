Lodolite Studio — INDEX integration revision

Developer brief · 13 December 2026
Target Lodolite Studio · Studio landing experience only

Outcome

A first-time visitor can answer “What is Lodolite, and what am I looking at?” within about 30 seconds, without clicking. INDEX introduces each figure as it comes into focus. At any point the visitor can take over. At the end, all four figures settle into view and the visitor chooses what to do next.

The current page spends its opening animation cycling through the figures, returns to the crystal, then introduces INDEX behind a mandatory Next button. “How about a game then?” precedes even the story option. Replace these independent introductions with one guided sequence. Preserve direct access to the games and project catalogue.

1. First visit

Start after the scene, figure assets and INDEX controls are ready. No introductory lap before the welcome. Reuse the existing artwork, motion, typography and INDEX character. The following copy and timings are recommended starting values. Tune for actual reading time, especially on phones.

Settled view

Hold

INDEX says

Central emblem

3 s

Welcome to Lodolite Studio. I’m INDEX. Let me show you around.

1 · The Crystal

6 s

Look inside the crystal and you’ll see patterns like the ones we try to recreate in a computer.

2 · The Human

6 s

Here, people and AI take turns teaching, learning and creating together.

3 · The Chip

6 s

What kind of world could we build from millions of simple rules running side by side?

4 · The Agent

6 s

I can show you how to play, take a turn for you, and hand control back whenever you like.

All four figures

Indefinite

That’s Lodolite. What would you like to explore?

Use one sentence per figure, with its title and a small position indicator such as “2 of 4”. Start the reading interval when the text is readable and the corresponding figure is in focus. Keep transitions short. Aim for roughly 30 seconds total without cutting a sentence short. Do not loop.

Show the active figure prominently and keep the other three recognizable. Keep INDEX and controls clear of the subject, especially the chip in the lower right. If the existing rig supports it, let INDEX glance toward the next figure. Eye movement is optional. The selected figure and spoken text must agree even with animation disabled.

2. Give the visitor control

Keep Pause / Resume, Next and Skip tour available from the welcome onward. Reuse existing controls where practical. Give dismissal a distinct accessible name.

Visitor action

Required behavior

Wait

Advance once per interval. After Agent, settle on the overview.

Pause

Hold the current figure and text. Resume continues the remaining reading time.

Next

Advance exactly one stop. If paused, stay paused. From Agent, show the overview.

Select any figure, including the active one

Cancel autoplay, focus that figure and open its story at the last chosen depth, defaulting to Normal. Offer “Resume tour” from that figure with a fresh reading interval.

Follow a related idea or change depth

Keep the selected subject in view and autoplay off. Back restores the previous topic and figure.

Skip tour

Go straight to the overview and show the exploration choices.

Dismiss INDEX / Explore on my own

Cancel the tour, keep the scene interactive and leave the eyes available. Reopening INDEX gives context for the selected figure or the overview. Never restart unexpectedly.

Replay introduction

Reset the tour to Welcome and run once. Respect motion preferences.

A visitor must be able to select a particular quadrant without cycling through every intervening stop. Preserve existing center activation and keyboard navigation where compatible. Route all controls through the same selection logic. Avoid invisible hit targets over the guide.

3. Overview and destinations

Add a stable overview composition with the emblem centered and all four figures at comparable prominence. No implied selection, automatic return to Crystal or ongoing carousel. Use this as the home state for INDEX.

Explore the ideas opens the existing four-figure story chooser. Keep Simple, Normal and Deep available inside the story.

Explore projects opens the existing category browser directly. Retire “Something Else” as the label for this path.

Play a game opens the existing SeekDepth experience. Closing it returns to the overview, with focus restored to the launching control.

Explore on my own dismisses INDEX while leaving the scene usable.

Keep Replay introduction available as a secondary action. Make the overview reachable throughout the story. Use explicit labels for “Back”, “All four figures” and “Replay introduction” so history, navigation and replay have distinct meanings.

Returning visitors

Recommended default for this revision — store a small versioned local flag after completion, explicit skip or dismissal. On return, start at the overview with “Welcome back. What would you like to explore today?” An interrupted load alone does not count as completion. If storage is unavailable, keep the experience functional using session memory. No account or remote history required.

4. Repair the story path

The orientation is a short introduction, separate from the three reading depths. Keep related topics available for self-directed exploration. Add a clear primary continuation on each main card, independent of the related-topic buttons.

Crystal → Human → Chip → Agent → Where This Leads → Overview

In particular, Human currently offers Crystal and Agent while skipping Chip. Preserve the chosen depth across topics and figures. A related idea inherits its parent figure unless the visitor explicitly selects another. Preserve existing CDE links and the four principles in order — The Map and the Territory, The Reflection in the Water, Instrumental Pragmatism, Aparigraha.

Focused editorial pass

Give each main card a complete thought even if the visitor never opens a related topic. Simple should invite curiosity through a familiar example. Normal should explain the principle through that example. Deep should add useful precision, limitations or research context. Avoid implying planned capabilities already exist.

Crystal — Preserve the Normal passage about glass, metal, heat, light, electricity and silicon. In Deep, explain that similar forms at different scales can arise through different mechanisms.

Human — Deep currently stops at “reciprocal”. Complete the exchange. A person demonstrates a procedure, an agent tries alternatives, and the person evaluates what deserves to be kept.

Chip — Deep currently stops after introducing parallel hardware. Bring the distinctive question back onto the card. Given an initial state, fixed rules and recorded inputs, can we reproduce each transition? Distinguish parallelism, reproducibility and explainability. Parallel execution alone does not imply randomness.

Agent — Preserve “You decide how we work together.” Use the SeekDepth handoff to make agency concrete. Keep the four principles and operational roles available as optional branches.

Where This Leads — Offer an example before the choices. “In SeekDepth, you can watch me play a round, then take over the very same board. Want to try it?” Keep the other destinations equally accessible.

Suggested replacements for three thin supplementary answers follow. They illustrate the intended voice. Avoid a wholesale rewrite of working copy.

Topic

Simple

Normal

Durable Memory

Imagine we draw an ant today. What else could we make with her tomorrow?

Tomorrow’s game might borrow the ant from today’s story, or the rules from a game that looked completely different. Saving the artwork, code and lessons separately lets each find a new use.

Controlled Entropy

Sometimes we want to be surprised. Can we replay exactly how it happened?

Imagine a game that deals a different opening hand every time. If we record the shuffle and your moves, we can revisit the same deal and see what changes when you play one card differently.

Aparigraha

If you lend me the keys to help you with something, I should know when to give them back.

Aparigraha is a practice of non-possessiveness. For an agent like me, it raises a practical question. When the job is done, which permissions or responsibilities do I still need? Sometimes the answer is none.

5. Implementation notes

Inspect the existing scene controller, startup animation, INDEX dialogue data, topic routing and game modal before editing. Adapt the current architecture. No framework migration or changes to the embedded applications are needed.

Give scene and guide one authoritative state. Track mode, selected figure, topic, answer depth and tour progress separately. Map the public names Crystal and Agent to the existing Gem and Buddha assets. Keep copy and timing in data alongside stable figure IDs.

Use one cancellable timer. Invalidate stale animation callbacks on manual input, route changes, dismissal, replay and unmount. A delayed callback must never steal the scene back from the visitor. When a transition is interrupted, the latest explicit choice wins.

Suspend countdown while the tab is hidden or a modal is open. Preserve an explicit pause. Never fast-forward through unseen stops when visibility returns.

With reduced motion, use immediate focus changes and default to manual advancement with an explicit Play option. Provide keyboard and touch access, visible focus and accessible figure names. Announce each settled stop once through a polite live region. Never move keyboard focus automatically as the tour advances.

Keep copy readable at mobile widths and with enlarged text. An open guide should not obscure the active artwork or hide navigation below an unreachable fold.

6. Acceptance checks and handoff

Test from a clean visit and a returning visit on desktop and phone-sized viewports.

With no input, the visitor sees Welcome and each figure once in order, with matching copy, followed by a persistent overview. No preliminary spin, mandatory Next, game-first prompt or loop.

Pause during Human and wait beyond the interval. Nothing moves. Resume, then verify Next advances only once.

Select Chip during the transition to Human. Read a related topic for at least two intervals. The tour never overrides the selection. Resume correctly from Chip.

Follow the entire main story at Deep, including Human → Chip. Switch to Simple inside a related idea and go back. Topic, figure and depth remain coherent.

Skip, dismiss, reopen and replay independently. Open SeekDepth and close it. No old timer or invitation reappears.

Refresh after completion and after dismissal. Check storage-blocked behavior, background-tab suspension, keyboard-only use and reduced motion.

Confirm all four subjects remain visible and controls remain reachable on narrow screens. Check the lower-right Chip specifically.

Return a short change summary, test results, any timing or copy adjustments and a short recording or sequence of screenshots demonstrating the opening, a manual interruption and the final overview. Identify anything still unverified.
