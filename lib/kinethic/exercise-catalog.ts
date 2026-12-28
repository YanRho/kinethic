import {
  Equipment,
  ExerciseDefinition,
  MuscleGroup,
  TrackingType,
} from "./domain";

const builtInExercise = ({
  slug,
  name,
  primaryMuscleGroup,
  equipment,
  trackingType = "weight_reps",
  secondaryMuscleGroups = [],
  aliases = [],
  instructions,
}: {
  slug: string;
  name: string;
  primaryMuscleGroup: MuscleGroup;
  equipment: Equipment;
  trackingType?: TrackingType;
  secondaryMuscleGroups?: MuscleGroup[];
  aliases?: string[];
  instructions?: string;
}): ExerciseDefinition => ({
  id: `builtin:${slug}`,
  name,
  aliases,
  primaryMuscleGroup,
  secondaryMuscleGroups,
  equipment,
  source: "builtin",
  trackingType,
  instructions,
});

const catalog = [
  // Chest
  builtInExercise({
    slug: "machine-chest-press",
    name: "Machine Chest Press",
    primaryMuscleGroup: "Chest",
    equipment: "Machine",
    secondaryMuscleGroups: ["Triceps", "Shoulders"],
    aliases: ["Chest Press Machine", "Seated Chest Press"],
    instructions:
      "Sit with your back flat against the pad and grips at chest height. Press the handles forward until your arms are extended, then return with control.",
  }),
  builtInExercise({
    slug: "incline-smith-machine-press",
    name: "Incline Smith Machine Press",
    primaryMuscleGroup: "Chest",
    equipment: "Smith Machine",
    secondaryMuscleGroups: ["Shoulders", "Triceps"],
    aliases: ["Incline Smith Press", "Smith Machine Incline Bench"],
    instructions:
      "Set an incline bench under the Smith bar. Unrack the bar, lower it to your upper chest, then press back up until your arms are extended.",
  }),
  builtInExercise({
    slug: "pec-deck",
    name: "Pec Deck",
    primaryMuscleGroup: "Chest",
    equipment: "Machine",
    aliases: ["Chest Fly Machine", "Butterfly Machine"],
    instructions:
      "Sit with your back against the pad and forearms on the arm pads. Bring your arms together in front of your chest, then let them open back out with control.",
  }),
  builtInExercise({
    slug: "cable-chest-fly",
    name: "Cable Chest Fly",
    primaryMuscleGroup: "Chest",
    equipment: "Cable Machine",
    secondaryMuscleGroups: ["Shoulders"],
    aliases: ["Cable Crossover", "Standing Cable Fly"],
    instructions:
      "Stand between two cable towers set above shoulder height. Pull both handles forward and down in an arcing motion until your hands meet in front of you, then return slowly.",
  }),
  builtInExercise({
    slug: "flat-cable-press",
    name: "Flat Cable Press",
    primaryMuscleGroup: "Chest",
    equipment: "Cable Machine",
    secondaryMuscleGroups: ["Triceps", "Shoulders"],
    aliases: ["Cable Chest Press", "Standing Cable Press"],
    instructions:
      "Set both pulleys at chest height and stand facing away from the machine. Press both handles forward until your arms are extended, then return with control.",
  }),
  builtInExercise({
    slug: "decline-machine-press",
    name: "Decline Machine Press",
    primaryMuscleGroup: "Chest",
    equipment: "Machine",
    secondaryMuscleGroups: ["Triceps"],
    aliases: ["Decline Chest Press Machine"],
    instructions:
      "Sit with the seat adjusted so the handles line up with your lower chest. Press forward until your arms are extended, then return slowly.",
  }),
  builtInExercise({
    slug: "push-up",
    name: "Push-Up",
    primaryMuscleGroup: "Chest",
    equipment: "Bodyweight",
    trackingType: "reps",
    secondaryMuscleGroups: ["Triceps", "Shoulders"],
    instructions:
      "Start in a plank with hands under your shoulders. Lower your chest toward the floor, then press back up until your arms are extended.",
  }),

  // Back
  builtInExercise({
    slug: "lat-pulldown",
    name: "Lat Pulldown",
    primaryMuscleGroup: "Back",
    equipment: "Cable Machine",
    secondaryMuscleGroups: ["Biceps"],
    aliases: ["Pulldown Machine", "Wide Grip Pulldown"],
    instructions:
      "Sit with your thighs secured under the pad and grip the bar wider than shoulder width. Pull the bar down to your upper chest, then let it rise back up with control.",
  }),
  builtInExercise({
    slug: "close-grip-lat-pulldown",
    name: "Close-Grip Lat Pulldown",
    primaryMuscleGroup: "Back",
    equipment: "Cable Machine",
    secondaryMuscleGroups: ["Biceps"],
    aliases: ["Narrow Grip Pulldown", "V-Bar Pulldown"],
    instructions:
      "Use a close V-bar handle on the pulldown machine. Pull the handle down to your chest keeping your elbows close to your body, then return with control.",
  }),
  builtInExercise({
    slug: "seated-cable-row",
    name: "Seated Cable Row",
    primaryMuscleGroup: "Back",
    equipment: "Cable Machine",
    secondaryMuscleGroups: ["Biceps"],
    aliases: ["Cable Row Machine", "Low Row"],
    instructions:
      "Sit with knees slightly bent and grip the handle with arms extended. Pull the handle to your torso while keeping your back straight, then extend your arms back out.",
  }),
  builtInExercise({
    slug: "chest-supported-row-machine",
    name: "Chest-Supported Row Machine",
    primaryMuscleGroup: "Back",
    equipment: "Machine",
    secondaryMuscleGroups: ["Biceps", "Shoulders"],
    aliases: ["Seated Row Machine", "Machine Row"],
    instructions:
      "Sit with your chest against the support pad and grip the handles. Pull the handles toward you, squeezing your shoulder blades together, then return with control.",
  }),
  builtInExercise({
    slug: "assisted-pull-up-machine",
    name: "Assisted Pull-Up Machine",
    primaryMuscleGroup: "Back",
    equipment: "Machine",
    secondaryMuscleGroups: ["Biceps"],
    aliases: ["Assisted Chin-Up Machine"],
    instructions:
      "Kneel on the platform with a counterweight supporting part of your body weight. Pull your chin above the bar, then lower back down with control.",
  }),
  builtInExercise({
    slug: "straight-arm-pulldown",
    name: "Straight-Arm Pulldown",
    primaryMuscleGroup: "Back",
    equipment: "Cable Machine",
    secondaryMuscleGroups: ["Shoulders"],
    aliases: ["Cable Pulldown", "Lat Pushdown"],
    instructions:
      "Hold a straight bar attached to a high pulley with arms extended. Keeping your arms straight, pull the bar down to your thighs, then let it rise back up.",
  }),
  builtInExercise({
    slug: "t-bar-row-machine",
    name: "T-Bar Row Machine",
    primaryMuscleGroup: "Back",
    equipment: "Machine",
    secondaryMuscleGroups: ["Biceps", "Shoulders"],
    aliases: ["T-Bar Row"],
    instructions:
      "Straddle the bar with a chest pad supporting your torso and grip the handles. Pull the handles up toward your torso, then lower back down with control.",
  }),
  builtInExercise({
    slug: "reverse-pec-deck",
    name: "Reverse Pec Deck",
    primaryMuscleGroup: "Shoulders",
    equipment: "Machine",
    secondaryMuscleGroups: ["Back"],
    aliases: ["Rear Delt Fly Machine", "Reverse Fly Machine"],
    instructions:
      "Sit facing the pad with your chest against it and grip the handles in front of you. Open your arms out to the sides, squeezing your shoulder blades together, then return slowly.",
  }),

  // Shoulders
  builtInExercise({
    slug: "machine-shoulder-press",
    name: "Machine Shoulder Press",
    primaryMuscleGroup: "Shoulders",
    equipment: "Machine",
    secondaryMuscleGroups: ["Triceps"],
    aliases: ["Shoulder Press Machine", "Seated Shoulder Press"],
    instructions:
      "Sit with your back against the pad and grip the handles at shoulder height. Press upward until your arms are extended, then lower back down with control.",
  }),
  builtInExercise({
    slug: "smith-machine-shoulder-press",
    name: "Smith Machine Shoulder Press",
    primaryMuscleGroup: "Shoulders",
    equipment: "Smith Machine",
    secondaryMuscleGroups: ["Triceps"],
    aliases: ["Smith Press"],
    instructions:
      "Sit on a bench positioned under the Smith bar. Unrack the bar at shoulder height, press it overhead until your arms are extended, then lower back down.",
  }),
  builtInExercise({
    slug: "lateral-raise",
    name: "Lateral Raise",
    primaryMuscleGroup: "Shoulders",
    equipment: "Dumbbells",
    aliases: ["Side Raise", "Dumbbell Lateral Raise"],
    instructions:
      "Hold a dumbbell in each hand at your sides. Raise your arms out to shoulder height with a slight bend in the elbows, then lower back down with control.",
  }),
  builtInExercise({
    slug: "cable-lateral-raise",
    name: "Cable Lateral Raise",
    primaryMuscleGroup: "Shoulders",
    equipment: "Cable Machine",
    aliases: ["Cable Side Raise"],
    instructions:
      "Stand beside a low pulley and grip the handle with the far hand across your body. Raise your arm out to shoulder height, then lower back down with control.",
  }),
  builtInExercise({
    slug: "cable-face-pull",
    name: "Cable Face Pull",
    primaryMuscleGroup: "Shoulders",
    equipment: "Cable Machine",
    secondaryMuscleGroups: ["Back"],
    aliases: ["Rope Face Pull"],
    instructions:
      "Attach a rope to a high pulley and grip both ends. Pull the rope toward your face, flaring your elbows out wide, then return with control.",
  }),

  // Biceps
  builtInExercise({
    slug: "biceps-curl",
    name: "Biceps Curl",
    primaryMuscleGroup: "Biceps",
    equipment: "Dumbbells",
    aliases: ["Dumbbell Curl"],
    instructions:
      "Hold a dumbbell in each hand with arms extended. Curl the weights up toward your shoulders, then lower back down with control.",
  }),
  builtInExercise({
    slug: "hammer-curl",
    name: "Hammer Curl",
    primaryMuscleGroup: "Biceps",
    equipment: "Dumbbells",
    aliases: ["Neutral Grip Curl"],
    instructions:
      "Hold a dumbbell in each hand with palms facing each other. Curl the weights up keeping your wrists neutral, then lower back down with control.",
  }),
  builtInExercise({
    slug: "cable-biceps-curl",
    name: "Cable Biceps Curl",
    primaryMuscleGroup: "Biceps",
    equipment: "Cable Machine",
    aliases: ["Cable Curl", "Bar Cable Curl"],
    instructions:
      "Attach a straight or EZ bar to a low pulley and grip with palms up. Curl the bar up toward your shoulders, then lower back down with control.",
  }),
  builtInExercise({
    slug: "preacher-curl-machine",
    name: "Preacher Curl Machine",
    primaryMuscleGroup: "Biceps",
    equipment: "Machine",
    aliases: ["Machine Preacher Curl"],
    instructions:
      "Sit with your upper arms resting on the angled pad and grip the handles. Curl the handles up toward your shoulders, then lower back down with control.",
  }),

  // Triceps
  builtInExercise({
    slug: "rope-triceps-pushdown",
    name: "Rope Triceps Pushdown",
    primaryMuscleGroup: "Triceps",
    equipment: "Cable Machine",
    aliases: ["Cable Pushdown", "Triceps Rope Pushdown"],
    instructions:
      "Attach a rope to a high pulley and grip both ends with elbows at your sides. Push the rope down until your arms are extended, then let it rise back up with control.",
  }),
  builtInExercise({
    slug: "overhead-cable-triceps-extension",
    name: "Overhead Cable Triceps Extension",
    primaryMuscleGroup: "Triceps",
    equipment: "Cable Machine",
    aliases: ["Overhead Rope Extension"],
    instructions:
      "Face away from a low pulley with a rope handle held overhead. Extend your arms forward and up, then bend your elbows to return with control.",
  }),
  builtInExercise({
    slug: "assisted-dip-machine",
    name: "Assisted Dip Machine",
    primaryMuscleGroup: "Triceps",
    equipment: "Machine",
    secondaryMuscleGroups: ["Chest", "Shoulders"],
    aliases: ["Assisted Dip"],
    instructions:
      "Kneel on the platform with a counterweight supporting part of your body weight. Lower yourself by bending your elbows, then press back up until your arms are extended.",
  }),

  // Quadriceps
  builtInExercise({
    slug: "leg-press",
    name: "Leg Press",
    primaryMuscleGroup: "Quadriceps",
    equipment: "Machine",
    secondaryMuscleGroups: ["Glutes"],
    aliases: ["45-Degree Leg Press", "Sled Press"],
    instructions:
      "Sit in the machine with your feet shoulder-width on the platform. Lower the platform by bending your knees, then press back up until your legs are extended.",
  }),
  builtInExercise({
    slug: "hack-squat-machine",
    name: "Hack Squat Machine",
    primaryMuscleGroup: "Quadriceps",
    equipment: "Machine",
    secondaryMuscleGroups: ["Glutes"],
    aliases: ["Hack Squat"],
    instructions:
      "Position your shoulders under the pads and feet shoulder-width on the platform. Bend your knees to lower, then press back up until your legs are extended.",
  }),
  builtInExercise({
    slug: "smith-machine-squat",
    name: "Smith Machine Squat",
    primaryMuscleGroup: "Quadriceps",
    equipment: "Smith Machine",
    secondaryMuscleGroups: ["Glutes", "Hamstrings"],
    aliases: ["Smith Squat"],
    instructions:
      "Position the bar across your upper back and feet shoulder-width apart. Bend your knees to squat down, then press through your heels to stand back up.",
  }),
  builtInExercise({
    slug: "leg-extension",
    name: "Leg Extension",
    primaryMuscleGroup: "Quadriceps",
    equipment: "Machine",
    aliases: ["Quad Extension Machine"],
    instructions:
      "Sit with the pad resting on your lower shins and knees bent. Extend your legs until straight, then lower back down with control.",
  }),
  builtInExercise({
    slug: "bulgarian-split-squat",
    name: "Bulgarian Split Squat",
    primaryMuscleGroup: "Quadriceps",
    equipment: "Dumbbells",
    secondaryMuscleGroups: ["Glutes"],
    aliases: ["Rear Foot Elevated Split Squat"],
    instructions:
      "Rest one foot behind you on a bench and hold a dumbbell in each hand. Bend your front knee to lower, then press back up to standing.",
  }),
  builtInExercise({
    slug: "reverse-lunge",
    name: "Reverse Lunge",
    primaryMuscleGroup: "Quadriceps",
    equipment: "Dumbbells",
    secondaryMuscleGroups: ["Glutes"],
    instructions:
      "Hold a dumbbell in each hand and step one foot backward into a lunge. Push through your front foot to return to standing, then alternate legs.",
  }),
  builtInExercise({
    slug: "walking-lunge",
    name: "Walking Lunge",
    primaryMuscleGroup: "Quadriceps",
    equipment: "Dumbbells",
    secondaryMuscleGroups: ["Glutes"],
    instructions:
      "Hold a dumbbell in each hand and step forward into a lunge. Push off your back foot to bring it forward into the next lunge, alternating as you move.",
  }),
  builtInExercise({
    slug: "step-up",
    name: "Step-Up",
    primaryMuscleGroup: "Quadriceps",
    equipment: "Dumbbells",
    secondaryMuscleGroups: ["Glutes"],
    instructions:
      "Hold a dumbbell in each hand and step one foot onto a bench or box. Drive through that foot to bring your other foot up, then step back down.",
  }),
  builtInExercise({
    slug: "goblet-squat",
    name: "Goblet Squat",
    primaryMuscleGroup: "Quadriceps",
    equipment: "Dumbbells",
    secondaryMuscleGroups: ["Glutes"],
    instructions:
      "Hold a dumbbell vertically against your chest. Bend your knees to squat down, then press through your heels to stand back up.",
  }),

  // Hamstrings
  builtInExercise({
    slug: "romanian-deadlift",
    name: "Romanian Deadlift",
    primaryMuscleGroup: "Hamstrings",
    equipment: "Dumbbells",
    secondaryMuscleGroups: ["Glutes"],
    aliases: ["RDL", "Stiff Leg Deadlift"],
    instructions:
      "Hold a dumbbell in each hand in front of your thighs. Hinge at your hips to lower the weights along your legs, then drive your hips forward to stand back up.",
  }),
  builtInExercise({
    slug: "seated-leg-curl",
    name: "Seated Leg Curl",
    primaryMuscleGroup: "Hamstrings",
    equipment: "Machine",
    aliases: ["Seated Hamstring Curl"],
    instructions:
      "Sit with the pad against the front of your lower legs and knees extended. Curl your legs down and back, then return to the start with control.",
  }),
  builtInExercise({
    slug: "lying-leg-curl-machine",
    name: "Lying Leg Curl Machine",
    primaryMuscleGroup: "Hamstrings",
    equipment: "Machine",
    aliases: ["Prone Leg Curl"],
    instructions:
      "Lie face down with the pad against the back of your lower legs. Curl your legs up toward your glutes, then lower back down with control.",
  }),

  // Glutes
  builtInExercise({
    slug: "hip-thrust",
    name: "Hip Thrust",
    primaryMuscleGroup: "Glutes",
    equipment: "Smith Machine",
    secondaryMuscleGroups: ["Hamstrings"],
    instructions:
      "Rest your upper back against a bench with a bar across your hips. Drive your hips upward until your body forms a straight line, then lower back down.",
  }),
  builtInExercise({
    slug: "glute-bridge",
    name: "Glute Bridge",
    primaryMuscleGroup: "Glutes",
    equipment: "Bodyweight",
    secondaryMuscleGroups: ["Hamstrings"],
    instructions:
      "Lie on your back with knees bent and feet flat on the floor. Drive your hips upward until your body forms a straight line, then lower back down.",
  }),
  builtInExercise({
    slug: "hip-abduction",
    name: "Hip Abduction",
    primaryMuscleGroup: "Glutes",
    equipment: "Machine",
    aliases: ["Hip Abductor Machine", "Outer Thigh Machine"],
    instructions:
      "Sit with the pads against the outside of your knees. Push your legs outward against the resistance, then return with control.",
  }),
  builtInExercise({
    slug: "hip-adduction-machine",
    name: "Hip Adduction Machine",
    primaryMuscleGroup: "Glutes",
    equipment: "Machine",
    aliases: ["Inner Thigh Machine"],
    instructions:
      "Sit with the pads against the inside of your knees, legs spread apart. Squeeze your legs together against the resistance, then return with control.",
  }),
  builtInExercise({
    slug: "cable-pull-through",
    name: "Cable Pull-Through",
    primaryMuscleGroup: "Glutes",
    equipment: "Cable Machine",
    secondaryMuscleGroups: ["Hamstrings"],
    instructions:
      "Face away from a low pulley with the rope between your legs. Hinge at your hips to let the rope travel back, then drive your hips forward to stand up.",
  }),

  // Calves
  builtInExercise({
    slug: "calf-raise",
    name: "Calf Raise",
    primaryMuscleGroup: "Calves",
    equipment: "Machine",
    aliases: ["Leg Press Calf Raise"],
    instructions:
      "Place the balls of your feet on the platform edge. Rise up onto your toes, then lower your heels back down with control.",
  }),
  builtInExercise({
    slug: "seated-calf-raise-machine",
    name: "Seated Calf Raise Machine",
    primaryMuscleGroup: "Calves",
    equipment: "Machine",
    instructions:
      "Sit with the pad resting on your lower thighs and the balls of your feet on the platform. Rise up onto your toes, then lower your heels back down.",
  }),
  builtInExercise({
    slug: "standing-calf-raise-machine",
    name: "Standing Calf Raise Machine",
    primaryMuscleGroup: "Calves",
    equipment: "Machine",
    instructions:
      "Stand with your shoulders under the pads and the balls of your feet on the platform. Rise up onto your toes, then lower your heels back down.",
  }),

  // Core
  builtInExercise({
    slug: "cable-crunch",
    name: "Cable Crunch",
    primaryMuscleGroup: "Core",
    equipment: "Cable Machine",
    aliases: ["Kneeling Cable Crunch"],
    instructions:
      "Kneel below a high pulley holding a rope behind your head. Crunch your torso down toward your knees, then rise back up with control.",
  }),
  builtInExercise({
    slug: "ab-crunch-machine",
    name: "Ab Crunch Machine",
    primaryMuscleGroup: "Core",
    equipment: "Machine",
    aliases: ["Abdominal Machine"],
    instructions:
      "Sit with your chest against the pad and feet hooked under the rollers. Crunch forward, then return to the upright start position with control.",
  }),
  builtInExercise({
    slug: "cable-woodchopper",
    name: "Cable Woodchopper",
    primaryMuscleGroup: "Core",
    equipment: "Cable Machine",
    aliases: ["Cable Chop"],
    instructions:
      "Set a pulley high and grip the handle with both hands. Pull it diagonally across your body down to the opposite hip, rotating your torso, then return with control.",
  }),
  builtInExercise({
    slug: "knee-raise",
    name: "Knee Raise",
    primaryMuscleGroup: "Core",
    equipment: "Bodyweight",
    trackingType: "reps",
    aliases: ["Hanging Knee Raise", "Captain's Chair Knee Raise"],
    instructions:
      "Support yourself on a captain's chair or hang from a bar. Raise your knees up toward your chest, then lower back down with control.",
  }),
  builtInExercise({
    slug: "plank",
    name: "Plank",
    primaryMuscleGroup: "Core",
    equipment: "Bodyweight",
    trackingType: "duration",
    aliases: ["Front Plank"],
    instructions:
      "Rest on your forearms and toes with your body in a straight line. Hold the position while keeping your hips level and core braced.",
  }),
] satisfies ExerciseDefinition[];

export const builtInExercises: Readonly<Record<string, ExerciseDefinition>> =
  Object.fromEntries(catalog.map((exercise) => [exercise.id, exercise]));
