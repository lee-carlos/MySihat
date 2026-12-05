import type { MuscleId } from '../types'

export type Anim =
  | 'pulldown' | 'row' | 'curl' | 'press' | 'overhead' | 'raise' | 'pushdown'
  | 'squat' | 'hinge' | 'pullup' | 'pushup' | 'bentrow' | 'straightarm' | 'legpress' | 'thrust' | 'calf' | 'plank' | 'facepull' | 'wrist' | 'legcurl'

export interface Coaching {
  do: string
  ensure: string
  check: string
  breathe: string
  avoid: string
  rom: string
}

export interface Exercise {
  id: string
  name: string
  muscles: MuscleId[]
  pattern: Pattern // two exercises with the same pattern overlap in volume
  anim: Anim
  tips?: Partial<Coaching> // replaces the pattern's tips where equipment differs
}

const c = (d: string, ensure: string, check: string, breathe: string, avoid: string, rom: string): Coaching =>
  ({ do: d, ensure, check, breathe, avoid, rom })

export const PATTERNS = {
  'vertical-pull': { label: 'Vertical pull', coach: c(
    'Pull your elbows down towards your ribs until the bar or your chin reaches upper-chest height.',
    'Chest stays tall and shoulders move down before the elbows bend.',
    'Grip is even and the seat or thigh pad is set so you stay anchored.',
    'Breathe out as you pull, breathe in as you return.',
    'Swinging the torso or pulling behind the neck.',
    'Let the arms straighten fully and the shoulder blades rise at the top.') },
  'horizontal-pull': { label: 'Horizontal row', coach: c(
    'Draw the handle towards your lower ribs, elbows close to your sides.',
    'Spine stays neutral and the movement starts from the shoulder blades.',
    'Feet are planted and the weight does not drag you out of position.',
    'Breathe out as you row, breathe in on the way back.',
    'Rounding the lower back or jerking with your body weight.',
    'Reach forward at the start, then squeeze the shoulder blades together.') },
  'shoulder-extension': { label: 'Straight-arm pull', coach: c(
    'With arms almost straight, sweep the bar down to your thighs.',
    'Elbow angle stays the same for the whole rep.',
    'You can feel the lats working, not mainly the triceps.',
    'Breathe out on the way down, in on the way up.',
    'Turning it into a triceps pushdown.',
    'Start with arms raised in front until you feel a lat stretch.') },
  'curl-supinated': { label: 'Palms-up curl', coach: c(
    'Bend the elbows to lift the weight towards your shoulders, palms up.',
    'Elbows stay beside your torso.',
    'Wrists are straight, not bent back.',
    'Breathe out as you curl, in as you lower.',
    'Rocking the hips to swing the weight up.',
    'Lower until the elbows are almost straight, under control.') },
  'curl-neutral': { label: 'Neutral-grip curl', coach: c(
    'Curl with palms facing each other.',
    'Upper arms stay still.',
    'Both sides move at the same speed.',
    'Breathe out as you curl, in as you lower.',
    'Shrugging the shoulders at the top.',
    'Full stretch at the bottom, controlled squeeze at the top.') },
  'horizontal-press': { label: 'Horizontal press', coach: c(
    'Press the weight away from your chest until the arms are extended.',
    'Shoulder blades stay pulled back and feet stay planted.',
    'Safety bars or a spotter are in place for heavy sets.',
    'Breathe in as you lower, out as you press.',
    'Bouncing off the chest or flaring elbows straight out.',
    'Lower as deep as is comfortable for your shoulders.') },
  'vertical-press': { label: 'Overhead press', coach: c(
    'Press from shoulder height to overhead.',
    'Ribs stay down and glutes tight.',
    'The path overhead is clear.',
    'Brace, press, then breathe out near the top.',
    'Arching the lower back to push the weight up.',
    'Start near chin level and finish with biceps close to the ears.') },
  'lateral-raise': { label: 'Lateral raise', coach: c(
    'Raise the arms out to the sides up to shoulder height.',
    'Slight elbow bend, lead with the elbows.',
    'The weight is light enough to lift without swinging.',
    'Breathe out on the way up, in on the way down.',
    'Shrugging or lifting far above shoulder height.',
    'Lower slowly all the way to your sides.') },
  'elbow-extension': { label: 'Triceps extension', coach: c(
    'Straighten the elbows to push the handle down.',
    'Elbows stay pinned to your sides.',
    'Cable and attachment are secure.',
    'Breathe out as you push, in as you return.',
    'Leaning your body weight onto the handle.',
    'Let the forearms come up past parallel before each rep.') },
  'face-pull': { label: 'Face pull', coach: c(
    'Pull the rope towards your face, elbows high and wide.',
    'Rotate so the hands finish beside your ears.',
    'Pulley is set around face height.',
    'Breathe out as you pull.',
    'Going so heavy that you lean far back.',
    'Reach fully forward between reps.') },
  squat: { label: 'Squat', coach: c(
    'Sit down and back, then drive up through the whole foot.',
    'Knees track in line with the toes.',
    'Rack height and safety bars are set.',
    'Breathe in and brace going down, out coming up.',
    'Heels lifting or knees collapsing inward.',
    'Go as deep as you can while keeping a neutral back.') },
  hinge: { label: 'Hip hinge', coach: c(
    'Push the hips back with soft knees, then drive them forward to stand.',
    'Bar stays close to the legs.',
    'Back is neutral before every rep.',
    'Breathe in and brace on the way down, out as you stand.',
    'Rounding the back or turning it into a squat.',
    'Lower until you feel a hamstring stretch without losing position.') },
  'hip-thrust': { label: 'Hip thrust', coach: c(
    'Drive the hips up until the torso is level.',
    'Shins are vertical at the top.',
    'Bench is stable and the bar is padded.',
    'Breathe out as you lift.',
    'Over-arching the lower back at the top.',
    'Lower the hips close to the floor, then lock out with the glutes.') },
  'knee-flexion': { label: 'Leg curl', coach: c(
    'Bend the knees to bring the pad towards your glutes.',
    'Hips stay down on the pad.',
    'Knee joint lines up with the machine pivot.',
    'Breathe out as you curl.',
    'Kicking or lifting the hips.',
    'Return until the legs are nearly straight.') },
  calf: { label: 'Calf raise', coach: c(
    'Rise onto the balls of your feet, pause, then lower.',
    'Ankles stay straight, not rolling out.',
    'Platform is stable and not slippery.',
    'Breathe out as you rise.',
    'Bouncing through the bottom.',
    'Let the heels drop below the step for a stretch.') },
  core: { label: 'Core brace', coach: c(
    'Hold a straight line from shoulders to heels on your forearms.',
    'Glutes and abs stay tight.',
    'Elbows are directly under the shoulders.',
    'Breathe slowly and steadily; do not hold your breath.',
    'Letting the hips sag or pike up.',
    'Enter seconds held in the reps box.') },
  wrist: { label: 'Wrist curl', coach: c(
    'Curl the weight using only the wrists.',
    'Forearms stay supported.',
    'The weight is light.',
    'Breathe normally.',
    'Fast, jerky reps.',
    'Lower into a gentle stretch, then curl fully.') },
} satisfies Record<string, { label: string; coach: Coaching }>

export type Pattern = keyof typeof PATTERNS

const e = (id: string, name: string, muscles: MuscleId[], pattern: Pattern, anim: Anim, tips?: Partial<Coaching>): Exercise =>
  ({ id, name, muscles, pattern, anim, tips })

export const EXERCISES: Exercise[] = [
  e('lat-pulldown', 'Wide-Grip Lat Pulldown', ['lats'], 'vertical-pull', 'pulldown'),
  e('pull-up', 'Pull-Up', ['lats', 'biceps'], 'vertical-pull', 'pullup', { check: 'The bar is secure and you can step on and off it safely.' }),
  e('seated-row', 'Seated Cable Row', ['lats'], 'horizontal-pull', 'row'),
  e('db-row', 'One-Arm Dumbbell Row', ['lats'], 'horizontal-pull', 'bentrow', { check: 'The bench is stable and your free hand supports your torso.' }),
  e('straight-arm', 'Straight-Arm Pulldown', ['lats'], 'shoulder-extension', 'straightarm'),
  e('db-curl', 'Dumbbell Biceps Curl', ['biceps'], 'curl-supinated', 'curl'),
  e('ez-curl', 'EZ-Bar Curl', ['biceps'], 'curl-supinated', 'curl'),
  e('hammer-curl', 'Hammer Curl', ['biceps', 'forearms'], 'curl-neutral', 'curl'),
  e('bench-press', 'Barbell Bench Press', ['pectorals', 'triceps'], 'horizontal-press', 'press'),
  e('push-up', 'Push-Up', ['pectorals', 'triceps'], 'horizontal-press', 'pushup', {
    do: 'Lower your chest towards the floor, then push back up in one straight line.',
    ensure: 'Hips, ribs and shoulders move together.',
    check: 'Hands are just wider than the shoulders on a non-slip surface.',
    avoid: 'Letting the hips sag or flaring elbows straight out.',
  }),
  e('ohp', 'Dumbbell Shoulder Press', ['deltoids', 'triceps'], 'vertical-press', 'overhead'),
  e('lat-raise', 'Lateral Raise', ['deltoids'], 'lateral-raise', 'raise'),
  e('face-pull', 'Face Pull', ['deltoids'], 'face-pull', 'facepull'),
  e('pushdown', 'Triceps Pushdown', ['triceps'], 'elbow-extension', 'pushdown'),
  e('squat', 'Back Squat', ['quadriceps', 'glutes'], 'squat', 'squat'),
  e('leg-press', 'Leg Press', ['quadriceps'], 'squat', 'legpress', {
    do: 'Lower the platform towards you, then press it away through the whole foot.',
    ensure: 'Hips and lower back stay against the pad.',
    check: 'Safety catches are set before you start.',
    avoid: 'Locking the knees hard or letting them collapse inward.',
  }),
  e('rdl', 'Romanian Deadlift', ['hamstrings', 'glutes'], 'hinge', 'hinge'),
  e('leg-curl', 'Lying Leg Curl', ['hamstrings'], 'knee-flexion', 'legcurl'),
  e('hip-thrust', 'Hip Thrust', ['glutes'], 'hip-thrust', 'thrust'),
  e('calf-raise', 'Standing Calf Raise', ['calves'], 'calf', 'calf'),
  e('plank', 'Plank', ['abs'], 'core', 'plank'),
  e('wrist-curl', 'Wrist Curl', ['forearms'], 'wrist', 'wrist'),
]

export const exerciseById = (id: string) => EXERCISES.find((x) => x.id === id)!
