# Deictic

## One-line idea

Deictic reconstructs the visual referents hidden inside STEM lecture captions — turning phrases like “this equation”, “that figure”, and “here” into explicit references to the exact equation, term, diagram, or region the teacher is pointing at.

## Target user

A deaf STEM learner watching a lecture where meaning is split between speech and visual context.

## The narrow barrier

Conventional captions can transcribe the spoken words while losing the visual referent. A hearing learner can use the teacher's pointing, gaze, board position, or gesture to resolve “this”; a caption-only learner may see only:

> “Now this becomes negative.”

Deictic should turn that into something like:

> “Now **−v₀** becomes negative.”
>
> THIS → Equation 2, velocity term −v₀

## Core insight

The accessibility failure is not simply missing speech. It is missing **reference resolution across speech + visual material**.

## Core loop

1. User opens a seeded STEM lecture.
2. System processes a short video containing speech and a board/slide.
3. Speech is transcribed.
4. Visual frames are analyzed for equations, diagrams, objects, and regions.
5. Deictic references such as this/that/here/there/this term are detected.
6. Each reference is linked to a visual target.
7. The transcript displays the resolved target.
8. Clicking a resolved reference highlights the exact target on the lecture frame.

## Non-goals

- ASL generation
- Human interpreter replacement
- General accessibility platform
- Full lecture transcription product
- Full video understanding
- General-purpose computer vision
- Live classroom deployment
- General educational tutor

## Winner-level claim

“Deictic reconstructs the visual context that ordinary STEM captions leave implicit.”

## Headline proof target

Unresolved visual references:
`8 → 0`
on one fixed, public, 3-minute STEM lecture containing 8 deliberately selected deictic references.

This is a build-time measurement target, not a claim until measured.
