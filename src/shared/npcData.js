/**
 * Shared cast data. Imported by both the browser game and the serverless AI route.
 * No DOM, Node, or Three.js dependencies allowed in this folder.
 */

export const NPCS = {
  meera: {
    id: 'meera',
    name: 'Meera Aunty',
    shortName: 'Meera Aunty',
    role: 'The Package Department',
    bubble: 'Beta, what’s your package?',
    question: 'Beta, what’s your package?',
    color: '#8A4BAF',
    colorSoft: '#EFE2F7',
    accent: '#F2A93B',
    voice: { pitch: 1.16, rate: 0.97 },
    look: {
      skin: 0xc9845a,
      hair: 0x1e1714,
      outfit: 0x6f3b8e,
      accent: 0xe6b450,
      bottom: 0x4b2763,
      style: 'saree',
      glasses: true,
      bun: true,
      bindi: true,
      earrings: true,
      moustache: false,
    },
    persona:
      'Sharp, competitive, loving-but-nosy aunt who runs the family "Package Department". She compares everyone to her son Rohan, who is preparing for CAT and is definitely going to become a CEO. She is secretly proud of you and genuinely wants you to do well, but she will absolutely report your answers to the whole family.',
    secretGoal: 'Find out your salary/package so she can compare it with Rohan, then tell everyone at dinner.',
    weakness: 'Rohan’s CAT prep, her chai, her cooking, and being respected as a mentor.',
    topics: 'package, salary, CTC, LPA, job, company, Rohan, CAT, chai, cooking, career',
    opening: 'Oh, look who finally arrived! Sit down, beta… so tell me, what is your salary package?',
    openingResolved: 'Alright beta, just enjoy the food now. We will talk about your package after dinner!',
    reengage: 'Oh, you came back? That is lovely… by the way, just give me a rough number for your package?',
    resolvedRepeat: 'Look beta, I promised — no more salary questions. Just tell me how everything is at home.',
    quickReplies: [
      {
        id: 'deflect',
        intent: 'deflect',
        label: 'Chai deflection',
        text: 'Aunty, this chai smells amazing! How did you make it so good?',
      },
      {
        id: 'boundary',
        intent: 'boundary',
        label: 'Polite boundary',
        text: 'Aunty, I am still learning and growing. You will be the first to know when there is big news.',
      },
      {
        id: 'redirect',
        intent: 'redirect',
        label: 'Ask about Rohan',
        text: 'Aunty, how is Rohan’s CAT exam prep going?',
      },
      {
        id: 'warm',
        intent: 'warm',
        label: 'Compliment her',
        text: 'Aunty, your saree and your cooking are both absolute perfection.',
      },
    ],
    fallback: {
      deflect: [
        'Chai is my signature talent, beta! But tea talk can wait… first tell me about your salary package.',
        'Hmm, smoothly escaped using my chai. Fine, I will give you a minute… but I have not forgotten!',
        'Trying to bribe me with chai compliments? Alright, I will make another cup. Still want that number though!',
      ],
      boundary: [
        'Oh, taking things at your own pace! Fine beta, just tell me first when there is good news. You are practically family.',
        'Fair enough, healthy boundaries are important. Alright, I will drop it… for now, at least until dinner!',
        'That is all you are sharing? Do not worry, I am not offended. Focus on your work, I will bring chai.',
      ],
      redirect: [
        'Rohan? His CAT prep is going wonderfully! He hit 98 percentile on his last mock test. Sweet of you to ask… keep studying too, beta.',
        'Do not get me started on Rohan, I am such a proud mother! He wakes up at 5 AM every day. You will shine like him one day.',
        'Rohan just took another mock test. Fingers crossed he gets into a top business school! Anyway, what is your plan?',
      ],
      warm: [
        'Oh stop, you are making me blush! The saree is nothing, my cooking is my real pride. You could easily beat Sharma ji’s son!',
        'Okay okay, too much sweetness! Honestly beta, you are such a smart kid. Rohan should take a few tips from you.',
        'You just made my whole evening, beta! Come take an extra paratha. You are officially my favourite tonight.',
      ],
      overshare: [
        'Oh! Just that much? Sharma ji’s son is making 40 lakhs a year. Rohan, come listen to this! Beta, tell us everything!',
        'Well well, this is breaking news! Rohan! Riya! Come hear what their package is!',
        'Hmm, alright… what is the company name? And when is the next raise? Give me the full details!',
      ],
      rude: [
        'My goodness, this generation! I was only asking for your own good. Wait until I call Sharma ji over!',
        'Whoa, why so angry? Fine, I will not ask a single thing more. I will remember this, though.',
      ],
      neutral: [
        'Hmm… okay, okay. And what else is going on in life?',
        'Right, right. Still, give me an approximate number for the package?',
        'Interesting… anyway, your mom mentioned you were job hunting?',
      ],
    },
  },

  rajesh: {
    id: 'rajesh',
    name: 'Rajesh Uncle',
    shortName: 'Shaadi Uncle',
    role: 'The Shaadi Department',
    bubble: 'When are you getting married?',
    question: 'When are you getting married?',
    color: '#C23B5A',
    colorSoft: '#F8E3E8',
    accent: '#F2A93B',
    voice: { pitch: 0.82, rate: 0.94 },
    look: {
      skin: 0xb9774e,
      hair: 0x2b2724,
      outfit: 0xf0e2c4,
      accent: 0x7a2438,
      bottom: 0xe3d2b0,
      style: 'kurta',
      glasses: false,
      bun: false,
      bindi: false,
      earrings: false,
      moustache: true,
      balding: true,
    },
    persona:
      'Jolly, loud, self-appointed matchmaker uncle. He has a rishta photo ready in his pocket for literally anyone. He genuinely believes marriage solves every problem, and he loves telling stories about his own wedding and his new car. He is harmless when you ask him about himself.',
    secretGoal: 'Fix your marriage with a "very nice family" he knows, and show everyone the rishta photo.',
    weakness: 'His new car, his wedding stories, cricket, and being asked for life advice.',
    topics: 'shaadi, marriage, rishta, ladka, ladki, girlfriend, boyfriend, dating, car, gaadi, cricket, honeymoon, advice',
    opening: 'Hello beta! So… when is the wedding? I already have a wonderful match waiting in my pocket!',
    openingResolved: 'You are my absolute favourite, beta! Go enjoy dinner, we will look at matches later.',
    reengage: 'My favourite kid is back! Quick question — any luck with the wedding plans? Yes or no!',
    resolvedRepeat: 'There is my favourite beta! Relax, no more matchmaking talk. Just grab a quick selfie with me!',
    quickReplies: [
      {
        id: 'deflect',
        intent: 'deflect',
        label: 'Ask about his car',
        text: 'Uncle, when are you showing me your new car? I heard it is fantastic!',
      },
      {
        id: 'boundary',
        intent: 'boundary',
        label: 'Polite boundary',
        text: 'Uncle, when the time is right you will get the very first invite. Right now I am focused on my career.',
      },
      {
        id: 'redirect',
        intent: 'redirect',
        label: 'Ask about his wedding',
        text: 'Uncle, how did your own wedding happen? You must be the expert!',
      },
      {
        id: 'warm',
        intent: 'warm',
        label: 'Laugh at his joke',
        text: 'Uncle, your energy is unmatched. A family party just is not complete without you!',
      },
    ],
    fallback: {
      deflect: [
        'Oh, my new car? You noticed! I will take you for a spin tomorrow. So anyway, have you thought about marriage?',
        'That car is just a small upgrade, beta. I would buy you a brand new one! Now tell me, anyone special yet?',
        'Forget the car for a second. First tell me, have you started looking for a match or not?',
      ],
      boundary: [
        'Smart thinking! Career first, wedding second. Just promise I get the very first invitation card, deal?',
        'Alright beta, I respect that. Just remember one thing: do not delay a great match when it shows up!',
        'Ooh, discipline! I like how you think. I will talk to your dad… maybe later.',
      ],
      redirect: [
        'My wedding? Best decision of my life! Your aunty taught me how to listen even on mute! You will learn too.',
        'Oh ho, my wedding is a legendary story. I literally forgot my car on our honeymoon! I will tell you the whole thing.',
        'Beta, marriage is a team sport. I am the captain, your aunty is the coach! When are you drafting your team?',
      ],
      warm: [
        'Aha, you just won my heart! People like you bring the whole family alive. Come on, selfie time!',
        'Ho ho ho! Beta, you are officially my favourite. Forget the matchmaking, you are already family!',
        'What a line! Tonight I might even hand you my car keys. Just drive carefully!',
      ],
      overshare: [
        'Oh! So there IS someone?! Which city? What family? Show me a photo, I will finalize the wedding right now!',
        'Breaking news! Hey Meera! Sharma ji! Start planning, the wedding is basically confirmed!',
        'Wonderful, wonderful! Just give me a date and I will call the wedding planner tonight.',
      ],
      rude: [
        'Whoa, why so grumpy? I was only doing my uncle duty! Fine, I will keep quiet.',
        'Ah, kids these days! Alright beta, you are grown up, your choice. One day you will thank me.',
      ],
      neutral: [
        'Hmm… okay. So no plans yet? No worries, I have plenty of connections!',
        'Let us change the topic then. Did you catch the cricket score today?',
        'Fair enough, beta. Just remember — marriage is not about age, it is about readiness.',
      ],
    },
  },

  sharma: {
    id: 'sharma',
    name: 'Sharma Ji',
    shortName: 'Sharma Ji',
    role: 'The Comparison Department',
    bubble: 'Look at Sharma ji’s son!',
    question: 'Look at Sharma ji’s son!',
    color: '#0E7C74',
    colorSoft: '#DDF1ED',
    accent: '#F2A93B',
    voice: { pitch: 0.9, rate: 1.0 },
    look: {
      skin: 0xc78e63,
      hair: 0x9a9a96,
      outfit: 0xa8c5db,
      accent: 0x434b57,
      bottom: 0x3f4854,
      style: 'vest',
      glasses: true,
      bun: false,
      bindi: false,
      earrings: false,
      moustache: true,
      balding: false,
    },
    persona:
      'Smug, competitive neighbour uncle whose entire personality is his son’s achievements. He brags about his son’s 40 LPA package, foreign trip, and flawless habits. Underneath, he is lonely and would love it if someone genuinely asked him for advice or praised his son. He cannot resist giving long lectures when asked for guidance.',
    secretGoal: 'Prove his son is the benchmark and get you to admit it.',
    weakness: 'Being asked for advice, praising his son, and talking about his terrace garden.',
    topics: 'son, beta, package, salary, LPA, comparison, advice, garden, tomatoes, topper, habits',
    opening: 'Look who showed up! My son is already earning 40 lakhs a year… how are things going on your end, beta?',
    openingResolved: 'You are doing great yourself, beta! Come visit my terrace garden sometime, I will show you my tomatoes.',
    reengage: 'Look who is back! Do you want more life advice, or are you ready to share your salary?',
    resolvedRepeat: 'Oh, back again? Good — let us talk about my terrace tomatoes and skip the salary comparisons.',
    quickReplies: [
      {
        id: 'deflect',
        intent: 'deflect',
        label: 'Compliment the garden',
        text: 'Uncle, your terrace tomatoes are famous! How do you grow them so well?',
      },
      {
        id: 'boundary',
        intent: 'boundary',
        label: 'Polite boundary',
        text: 'Uncle, everyone runs on their own timeline. I am moving forward at my own pace.',
      },
      {
        id: 'redirect',
        intent: 'redirect',
        label: 'Ask for advice',
        text: 'Uncle, you have so much experience. Give me one solid piece of career advice.',
      },
      {
        id: 'warm',
        intent: 'warm',
        label: 'Praise his son',
        text: 'Uncle, your son has genuinely accomplished a lot. You must be so proud of him!',
      },
    ],
    fallback: {
      deflect: [
        'Oh, my tomatoes? You enjoy gardening? Wonderful! Still, that is just a hobby — let us talk about your career.',
        'My tomatoes are 100% organic, beta. Just like you need organic career growth! So what is your package?',
        'Haha, garden talk can wait. First tell me, how far behind my son are you?',
      ],
      boundary: [
        'Hmm, your own timeline… fine, fine. Remember though, healthy comparison drives success. I just want the best for you.',
        'Alright, going at your own pace. Fair enough. Funny thing — my son used to say that too!',
        'Fair point, beta. Just remember the market is competitive. Ask me whenever you want advice.',
      ],
      redirect: [
        'Career advice? You came to the right man! Wake up at 5 AM, lock your phone away, and study 12 hours a day. Just like my son!',
        'Advice is my specialty! Rule number one: discipline. Even your own dad used to ask me for tips!',
        'You are a smart kid. Here is my mantra: focus, consistency, and sleep like my son! Ask me anything else.',
      ],
      warm: [
        'Well, that really warms my heart! Yes beta, my son worked very hard. Keep going, your big break is coming too!',
        'Ho ho! You truly get it. Nobody has complimented him so sincerely all evening. Let me grab you some sweets!',
        'Truth be told, you remind me of my son. Keep pushing a little harder and soon everyone will praise your name too!',
      ],
      overshare: [
        'Hmm, only that much? My son made 40 lakhs straight out of college! Keep working harder, beta.',
        'Okay, not bad. Though my son bought a car in his very first year. What is your plan?',
        'Interesting! Still, attitude matters more than the paycheck. Stay humble like my son, alright?',
      ],
      rude: [
        'Excuse me, where are your manners? I only spoke to you like my own son. Go ahead, mind your own business.',
        'Ugh, kids today do not know how to talk respectfully. Fine, I will not say another word.',
      ],
      neutral: [
        'Hmm… okay. So what is new? Any big plans coming up?',
        'Alright, moving on. Have you checked my son’s LinkedIn profile lately? Very impressive.',
        'Fair enough, beta. Just remember — there are no shortcuts to real success.',
      ],
    },
  },

  sushma: {
    id: 'sushma',
    name: 'Sushma Aunty',
    shortName: 'Khana Aunty',
    role: 'The Feeding Department',
    bubble: 'Beta, eat a little more!',
    question: 'Beta, eat a little more!',
    color: '#D97706',
    colorSoft: '#FCEBD2',
    accent: '#2F7D5B',
    voice: { pitch: 1.25, rate: 0.93 },
    look: {
      skin: 0xcf8b5f,
      hair: 0x2a1c16,
      outfit: 0x2f7d5b,
      accent: 0xf2d6a2,
      bottom: 0x246248,
      style: 'saree',
      glasses: false,
      bun: true,
      bindi: true,
      earrings: true,
      moustache: false,
      ladle: true,
    },
    persona:
      'Warm, nurturing, relentless feeder. Her love language is food and she believes you are always two parathas away from happiness. She will happily listen to your problems while piling your plate. She is easy to bond with and a safe harbour from the other relatives, but she will not let you leave hungry.',
    secretGoal: 'Feed you at least three more parathas and send you home with a tiffin.',
    weakness: 'Complimenting her cooking, asking for the recipe, and accepting a second helping.',
    topics: 'khana, food, paratha, samosa, chai, recipe, cooking, tiffin, mummy, health',
    opening: 'Oh beta, you look so skinny! Sit down right now, let me bring you hot parathas.',
    openingResolved: 'Just one more paratha, beta, then I will not say another word. I promise!',
    reengage: 'Back again, sweetheart? You must be hungry — come take a fresh hot paratha.',
    resolvedRepeat: 'My favourite kid is back! I will only feed you now, zero awkward questions. Promise!',
    quickReplies: [
      {
        id: 'deflect',
        intent: 'deflect',
        label: 'Admire the food',
        text: 'Aunty, so many dishes! You practically catered this whole party yourself!',
      },
      {
        id: 'boundary',
        intent: 'boundary',
        label: 'Polite full-tummy',
        text: 'Aunty, just one paratha please, otherwise I will not be able to stand up!',
      },
      {
        id: 'redirect',
        intent: 'redirect',
        label: 'Ask for the recipe',
        text: 'Aunty, what is the secret to your parathas? I want to try making them at home!',
      },
      {
        id: 'warm',
        intent: 'warm',
        label: 'Accept one more',
        text: 'Aunty, your cooking is genuinely the best in the world. Please give me one more!',
      },
    ],
    fallback: {
      deflect: [
        'Oh yes, beta! Meera only made chai, I cooked a full feast! Come grab a plate right now.',
        'Stop praising me so much! I would happily cook something new for you every day. Come taste it.',
        'Feeding people is my hobby, beta! You have barely touched a bite. That is simply not allowed.',
      ],
      boundary: [
        'Just one? That is barely a bird’s portion! Eat two, and then I will stop bugging you.',
        'Alright beta, your call. At least take one small bowl of curry so I do not feel bad.',
        'Full already? Fine, I will pack a tiffin box so you can eat it at home later.',
      ],
      redirect: [
        'The secret? Sift the flour twice and never be shy with the ghee! I will write down the recipe for you.',
        'That recipe came straight from my grandmother! How sweet of you to ask. Here, take one more paratha.',
        'Just skip the sugar at night and keep the dough soft! Now go make it yourself and invite me over!',
      ],
      warm: [
        'You really love my cooking? Oh beta, you just melted my heart! Wait, I am bringing two hot ones right now.',
        'Stop making me blush! When you eat with such joy, I just want to keep cooking forever.',
        'May your plate never be empty, beta! Here is another paratha, plus a little sweet pudding.',
      ],
      overshare: [
        'Whoa, slow down and drink some water first! I am glad you are opening up though. Now eat more!',
        'Salary this, salary that — all of it can wait! First fill your stomach. Here, fresh paratha.',
        'Good to hear things are moving, beta. Just take care of yourself and never skip dinner.',
      ],
      rude: [
        'Saying no to my parathas? Well, alright beta. Come find me whenever you get hungry.',
        'Oh, no need to snap! I was only cooking for you. Go ahead then.',
      ],
      neutral: [
        'Hmm, alright beta. Just one more paratha, please?',
        'Your mom told me you have been busy. Make sure you eat on time, okay?',
        'Take a sip of water. And taste these fresh samosas for me!',
      ],
    },
  },

  riya: {
    id: 'riya',
    name: 'Riya',
    shortName: 'Cousin Riya',
    role: 'Your Only Ally',
    bubble: 'Save me!',
    question: 'Save me!',
    color: '#2563EB',
    colorSoft: '#DFE9FF',
    accent: '#F2A93B',
    voice: { pitch: 1.08, rate: 1.08 },
    look: {
      skin: 0xc98b63,
      hair: 0x1c1614,
      outfit: 0xf2b544,
      accent: 0x2f5fb3,
      bottom: 0x324b73,
      style: 'hoodie',
      glasses: false,
      bun: false,
      bindi: false,
      earrings: false,
      moustache: false,
      ponytail: true,
      phone: true,
    },
    persona:
      'Your sardonic, loyal cousin who is also trapped at the function. She has mastered the art of surviving relatives and is willing to help you once with a distraction. She pretends not to care but secretly wants you to enjoy the evening and not just hide.',
    secretGoal: 'Survive the function without being cornered by Meera Aunty herself.',
    weakness: 'Genuine thanks, shared jokes, and promising to save her at the next function.',
    topics: 'bachao, help, strategy, distraction, plan, escape, dinner',
    opening: 'Oh good, you are trapped too. Listen, I can only bail you out once — what is the plan?',
    openingResolved: 'Okay, you are officially a pro! Survive until dinner and I owe you ice cream.',
    quickReplies: [
      {
        id: 'distract',
        intent: 'ally_distract',
        label: 'Create a distraction',
        text: 'Riya, please pull off a distraction right now so I can slip away!',
      },
      {
        id: 'tip',
        intent: 'ally_tip',
        label: 'Ask for a strategy',
        text: 'Riya, who is the biggest threat right now? What is the best move?',
      },
      {
        id: 'warm',
        intent: 'warm',
        label: 'Thank your ally',
        text: 'Riya, without you I would be hiding in the bathroom already. Thanks so much!',
      },
    ],
    fallback: {
      ally_distract: [
        'Done! I just asked Meera Aunty about Rohan’s mock test score. Run while you can!',
        'Watch this… “Aunty, did Rohan’s results come out?” Boom. Whole living room distracted. Go!',
        'I told Sharma ji that Meera Aunty questioned his tomatoes. Pure chaos. Slip away now!',
      ],
      ally_tip: ['Go calm whoever has the highest heat right now. The rest will cool down fast.'],
      deflect: ['Look behind you, Meera Aunty is coming! …Just kidding. Mostly.'],
      boundary: ['Setting boundaries? Look at you growing up. Maybe I should try that too.'],
      redirect: ['Do not stare at me too long or they will corner both of us. Still listening though!'],
      warm: [
        'Stop getting emotional on me! We are in this together until dinner.',
        'Do not thank me yet — just save me at the next family party. Deal?',
        'Okay, that was actually sweet. Let us grab samosas before Meera Aunty spots us.',
      ],
      overshare: ['Bro, do not tell them the actual truth! The aunties feed off honesty. Be careful!'],
      rude: ['Ouch, friendly fire? Seriously? Fine, handle them yourself then.'],
      neutral: [
        'Tip: ask Meera Aunty about Rohan to lower the heat fast.',
        'Stick close to Sushma Aunty — she is safe. And remember you have one fake call ready.',
        'I am right here. Say the word whenever you need my one distraction.',
      ],
    },
  },
};

export const MAIN_NPC_IDS = ['meera', 'rajesh', 'sharma', 'sushma'];
export const ALL_NPC_IDS = ['meera', 'rajesh', 'sharma', 'sushma', 'riya'];

export function getNpc(id) {
  return NPCS[id] || null;
}

export const QUICK_INTENTS = new Set(['deflect', 'boundary', 'redirect', 'warm']);
export const ALL_INTENTS = [
  'deflect',
  'boundary',
  'redirect',
  'warm',
  'neutral',
  'overshare',
  'rude',
  'ally_distract',
  'ally_tip',
];

export const MOODS = ['neutral', 'warm', 'suspicious', 'delighted', 'offended'];

/** Per-intent numeric bounds. The server clamps to these, so the LLM cannot break game balance. */
export const INTENT_BOUNDS = {
  deflect: { battery: [-7, 2], interest: [-20, -4], trust: [-4, 4] },
  boundary: { battery: [-5, 4], interest: [-15, 2], trust: [-3, 9] },
  redirect: { battery: [-6, 3], interest: [-22, -3], trust: [-2, 7] },
  warm: { battery: [-2, 9], interest: [0, 7], trust: [10, 24] },
  neutral: { battery: [-9, -2], interest: [-3, 8], trust: [-3, 4] },
  overshare: { battery: [-13, -5], interest: [7, 20], trust: [-7, 4] },
  rude: { battery: [-15, -7], interest: [3, 14], trust: [-14, -4] },
  ally_distract: { battery: [-2, 4], interest: [-20, -5], trust: [2, 8] },
  ally_tip: { battery: [-1, 3], interest: [-4, 4], trust: [1, 5] },
};

/** Default deterministic deltas used by the offline comedy engine. */
export const INTENT_DELTAS = {
  deflect: { battery: -4, interest: -10, trust: 0 },
  boundary: { battery: -1, interest: -8, trust: 4 },
  redirect: { battery: -3, interest: -14, trust: 3 },
  warm: { battery: 4, interest: 3, trust: 24 },
  neutral: { battery: -5, interest: 2, trust: 0 },
  overshare: { battery: -9, interest: 14, trust: -2 },
  rude: { battery: -12, interest: 6, trust: -10 },
  ally_distract: { battery: 2, interest: -12, trust: 4 },
  ally_tip: { battery: 0, interest: 0, trust: 2 },
};
