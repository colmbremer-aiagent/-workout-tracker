// Exercise library, colours and starter templates.
export const MUSCLE_GROUPS = ["Back","Biceps","Triceps","Shoulders","Chest","Legs","Core","Cardio","Warmup","Other"];
export const GROUP_COLORS = {
  Back:"#C8F5A0", Biceps:"#A0D4F5", Triceps:"#F5A0D4", Shoulders:"#F5C8A0", Chest:"#F5A0A0",
  Legs:"#D4A0F5", Core:"#F5F0A0", Cardio:"#A0F5D4", Warmup:"#E0E0E0", Other:"#C8C8C8",
};

// ── Exercise Library ───────────────────────────────────────────────────
export const EXERCISE_LIBRARY = {
  Back: ["Pull-ups","Chin-ups","Barbell row","Dumbbell row","Seated cable row","Cable pulldown","Lat pulldown","Straight arm lat pulldowns","T-bar row","Pendlay row","Single arm row","Meadows row","Rack pull","Deadlift","Romanian deadlift","Good mornings","Hyperextension","Reverse hyperextension","Face pull","Cable row"],
  Biceps: ["Barbell bicep curl","Dumbbell bicep curl","Hammer curl","Preacher curl","Concentration curl","Incline dumbbell curl","Cable curl","EZ bar curl","Spider curl","Reverse curl","Zottman curl","Machine curl"],
  Triceps: ["Tricep pushdown","Overhead tricep extension","Skull crusher","Close grip bench press","Dips","Diamond push-ups","Tricep kickback","Cable overhead extension","JM press","Tate press"],
  Shoulders: ["Shoulder press","Dumbbell shoulder press","Arnold press","Lateral raise","Front raise","Reverse fly","Upright row","Face pull","Cable lateral raise","Machine shoulder press","Shrugs","Behind neck press"],
  Chest: ["Bench press","Incline bench press","Decline bench press","Dumbbell bench press","Incline dumbbell press","Dumbbell fly","Cable fly","Pec deck","Push-ups","Dips","Landmine press","Machine chest press"],
  Legs: ["Squat","Back squat","Front squat","Leg press","Romanian deadlift","Bulgarian split squat","Lunge","Walking lunge","Leg extension","Leg curl","Prone leg curl","Hip thrust","Glute bridge","Calf raise","Seated calf raise","Hack squat","Step-up","Sumo squat","Goblet squat","Hip adductors","Hip abductors","Leg press calf raise"],
  Core: ["Plank","Side plank","Crunch","Sit-up","Reverse crunch","Leg raise","Hanging leg raise","Russian twist","Cable crunch","Ab wheel rollout","Deadbug","Bird dog","Hollow hold","Pallof press","V-up","Toe touch","Flutter kicks","Mountain climbers"],
  Cardio: ["Outdoor walk","Outdoor run","Treadmill run","Treadmill walk","Stationary bike","Rowing machine","Elliptical","Stair climber","Jump rope","Box jumps","Burpees","Jumping jacks"],
  Warmup: ["Push-ups","Band pull-apart","Shoulder circles","Hip circles","Leg swings","Cat-cow","World's greatest stretch","Inchworm","Jumping jacks","Light jog"],
  Other: [],
};

// ── Pre-built Workout Templates ────────────────────────────────────────
export const WORKOUT_TEMPLATES = [
  { key:"push", label:"Push Day", icon:"💪", color:"#F5A0A0", exercises:[
    {name:"Bench press",group:"Chest",sets:4,reps:8,weight:""},
    {name:"Incline dumbbell press",group:"Chest",sets:3,reps:10,weight:""},
    {name:"Shoulder press",group:"Shoulders",sets:3,reps:10,weight:""},
    {name:"Lateral raise",group:"Shoulders",sets:3,reps:12,weight:""},
    {name:"Tricep pushdown",group:"Triceps",sets:3,reps:12,weight:""},
    {name:"Overhead tricep extension",group:"Triceps",sets:3,reps:12,weight:""},
  ]},
  { key:"pull", label:"Pull Day", icon:"🏋️", color:"#C8F5A0", exercises:[
    {name:"Deadlift",group:"Back",sets:4,reps:5,weight:""},
    {name:"Pull-ups",group:"Back",sets:3,reps:8,weight:""},
    {name:"Seated cable row",group:"Back",sets:3,reps:10,weight:""},
    {name:"Lat pulldown",group:"Back",sets:3,reps:12,weight:""},
    {name:"Barbell bicep curl",group:"Biceps",sets:3,reps:10,weight:""},
    {name:"Hammer curl",group:"Biceps",sets:3,reps:12,weight:""},
  ]},
  { key:"legs", label:"Leg Day", icon:"🦵", color:"#D4A0F5", exercises:[
    {name:"Squat",group:"Legs",sets:4,reps:6,weight:""},
    {name:"Romanian deadlift",group:"Legs",sets:3,reps:10,weight:""},
    {name:"Leg press",group:"Legs",sets:3,reps:12,weight:""},
    {name:"Bulgarian split squat",group:"Legs",sets:3,reps:10,weight:""},
    {name:"Leg curl",group:"Legs",sets:3,reps:12,weight:""},
    {name:"Calf raise",group:"Legs",sets:4,reps:15,weight:""},
  ]},
  { key:"upper", label:"Upper Body", icon:"⬆️", color:"#F5C8A0", exercises:[
    {name:"Bench press",group:"Chest",sets:3,reps:8,weight:""},
    {name:"Barbell row",group:"Back",sets:3,reps:8,weight:""},
    {name:"Shoulder press",group:"Shoulders",sets:3,reps:10,weight:""},
    {name:"Pull-ups",group:"Back",sets:3,reps:8,weight:""},
    {name:"Barbell bicep curl",group:"Biceps",sets:3,reps:10,weight:""},
    {name:"Tricep pushdown",group:"Triceps",sets:3,reps:12,weight:""},
  ]},
  { key:"fullbody", label:"Full Body", icon:"⚡", color:"#F5F0A0", exercises:[
    {name:"Squat",group:"Legs",sets:3,reps:8,weight:""},
    {name:"Bench press",group:"Chest",sets:3,reps:8,weight:""},
    {name:"Deadlift",group:"Back",sets:3,reps:6,weight:""},
    {name:"Shoulder press",group:"Shoulders",sets:3,reps:10,weight:""},
    {name:"Pull-ups",group:"Back",sets:3,reps:8,weight:""},
    {name:"Plank",group:"Core",sets:3,reps:1,weight:""},
  ]},
  { key:"core", label:"Core & Abs", icon:"🎯", color:"#F5F0A0", exercises:[
    {name:"Plank",group:"Core",sets:3,reps:1,weight:""},
    {name:"Deadbug",group:"Core",sets:3,reps:10,weight:""},
    {name:"Hanging leg raise",group:"Core",sets:3,reps:12,weight:""},
    {name:"Russian twist",group:"Core",sets:3,reps:20,weight:""},
    {name:"Ab wheel rollout",group:"Core",sets:3,reps:10,weight:""},
    {name:"Pallof press",group:"Core",sets:3,reps:12,weight:""},
  ]},
];

