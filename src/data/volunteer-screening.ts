export type ScreeningQuestion = {
  id: string;
  type: "mcq" | "essay" | "blank";
  prompt: string;
  options?: string[];
  minWords?: number;
  helper?: string;
};

export const MIN_WHY_WORDS = 50;

export const SCREENING_QUESTIONS: ScreeningQuestion[] = [
  {
    id: "why-volunteer",
    type: "essay",
    prompt: "Why do you want to volunteer with Sahaja Yoga?",
    helper: "Please write at least 50 words.",
    minWords: MIN_WHY_WORDS,
  },
  {
    id: "other-yoga-practice",
    type: "mcq",
    prompt: "A seeker tells you they are practicing some other form of yoga. How would you respond?",
    options: [
      "Explain politely why Sahaja Yoga is complete and suggest pausing other practices first",
      "Change the conversation gently to avoid any debate about different meditation paths",
      "Warmly invite them to try Sahaja Yoga too and experience it for themselves",
      "Remind them clearly that mixing different yoga methods slows down inner spiritual progress",
    ],
  },
  {
    id: "money-question",
    type: "mcq",
    prompt: "A seeker asks, \"Why are you doing all this — do you get money out of it?\" How would you answer?",
    options: [
      "Mention that senior coordinators receive a modest stipend to cover weekly travel expenses",
      "Share that we freely pass on the inner peace we received from Sahaja Yoga",
      "Smile politely, change the subject, and redirect attention back to the meditation hall",
      "Tell them our personal motivation is private and ask them to focus on meditation",
    ],
  },
  {
    id: "how-much-to-share",
    type: "mcq",
    prompt: "How much should you share with a new seeker during their first interaction?",
    options: [
      "Walk through every chakra, nadi, and subtle channel diagram right from the start",
      "Describe your own deep spiritual experiences in detail to inspire their quick trust",
      "Offer a short introduction and guide them into direct meditation, online or in person",
      "Discuss ancient scriptures and spiritual philosophy thoroughly before beginning the guided session",
    ],
  },
  {
    id: "one-on-one-request",
    type: "mcq",
    prompt: "A new seeker asks for a 1:1 guided meditation session. How would you handle it?",
    options: [
      "Arrange a private one-on-one guided meditation session at a convenient local cafe",
      "Encourage joining a collective session, online or offline, as Sahaja Yoga thrives together",
      "Decline the request politely since individual guidance falls outside standard center procedures",
      "Offer an individual introductory session only if they register for a weekend retreat",
    ],
  },
  {
    id: "seeker-ownership",
    type: "mcq",
    prompt: "A seeker specifically requests that only you continue guiding them. What would you do?",
    options: [
      "Keep their contact assigned solely to yourself so they always feel comfortable reaching out",
      "Assure them of support, then update and release their record back to the collective",
      "Continue calling them privately outside the system so nobody else interrupts their comfort",
      "Let them know collective rules prohibit speaking with the same volunteer more than once",
    ],
  },
  {
    id: "nearest-center",
    type: "mcq",
    prompt: "A seeker wants to attend the nearest Sahaja Yoga center. How would you guide them?",
    options: [
      "Ask their locality, check sycenters.org, share the nearest center details, and stay helpful",
      "Ask them to search online maps for Sahaja Yoga centers near their neighborhood",
      "Suggest visiting any nearby meditation hall in the evening to ask around locally",
      "Tell them to wait patiently until the local city coordinator reaches out to them",
    ],
  },
  {
    id: "bandhan-blank",
    type: "blank",
    prompt: "Before stepping out of the home we take ______.",
    helper: "Fill in the blank with the phrase you have learned in Sahaja Yoga.",
  },
];
