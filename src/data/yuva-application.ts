export const YUVA_PRINCIPLE_TEXT =
  "Everyone who is willing to learn and grow is a Yuva — there is no age limit to being proactive for Sahaja work and becoming a better instrument.";

export const YUVA_MIN_ANSWER_CHARS = 15;
export const YUVA_MAX_ANSWER_CHARS = 600;

export type YuvaQuestion = {
  id: string;
  label: string;
  prompt: string;
  placeholder: string;
};

export const YUVA_APPLICATION_QUESTIONS: YuvaQuestion[] = [
  {
    id: "journey",
    label: "1. Your Sahaja Yoga Journey",
    prompt: "How long have you been practicing Sahaja Yoga, and how do you stay connected with daily meditation and collective programs?",
    placeholder: "Share briefly how long you've practiced and your connection with a center or collective...",
  },
  {
    id: "proactive_work",
    label: "2. Proactive Sahaja Work",
    prompt: "Describe an example where you proactively helped in Sahaja work, center arrangements, music, or public programs.",
    placeholder: "What initiative did you take, and how did it support the collective?",
  },
  {
    id: "curiosity",
    label: "3. Curiosity & Instrument Growth",
    prompt: "What areas—spiritual or practical (like music, coordination, design, tech, communication)—are you most curious to learn or share?",
    placeholder: "What do you want to learn, and how can you guide fellow Yuva Shaktis?",
  },
  {
    id: "collective_harmony",
    label: "4. Collective Harmony",
    prompt: "When differences or challenges come up while organizing something together, how do you handle them?",
    placeholder: "Describe how you keep teamwork peaceful, humble, and constructive...",
  },
  {
    id: "instrument_meaning",
    label: "5. Being a Better Instrument",
    prompt: "In your own words, what does being a proactive Yuva Shakti and an instrument of Shri Mataji mean to you?",
    placeholder: "Write in your own words...",
  },
];
