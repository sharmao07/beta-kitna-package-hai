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
    bubble: 'Beta, kitna package hai?',
    question: 'Beta, kitna package hai?',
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
    opening: 'Arre, aa gaye! Beta, baitho na… toh batao, kitna package hai?',
    openingResolved: 'Arre beta, ab toh bas khana khaao. Package ki baat dinner ke baad!',
    reengage: 'Arre, tum phir aa gaye? Achha hai… waise ek baat batao, package ka number toh bata do na?',
    resolvedRepeat: 'Dekho beta, maine kaha tha na — ab main package nahi poochungi. Bas thoda ghar ka haal-chaal suna do.',
    quickReplies: [
      {
        id: 'deflect',
        intent: 'deflect',
        label: 'Chai deflection',
        text: 'Aunty, chai ki khushbu toh kamaal hai! Aapne ye kaise banayi?',
      },
      {
        id: 'boundary',
        intent: 'boundary',
        label: 'Polite boundary',
        text: 'Aunty, main abhi seekh raha hoon. Jab news ho, aapko sabse pehle bataunga.',
      },
      {
        id: 'redirect',
        intent: 'redirect',
        label: 'Ask about Rohan',
        text: 'Aunty, Rohan ka CAT prep kaisa chal raha hai?',
      },
      {
        id: 'warm',
        intent: 'warm',
        label: 'Compliment her',
        text: 'Aunty, aapki saree aur aapki cooking, dono hi top-class hain.',
      },
    ],
    fallback: {
      deflect: [
        'Chai toh meri shaan hai, beta! Par chai pe charcha baad mein… pehle package ki baat karo na.',
        'Hmm, chai ki baat mein smartly nikal gaye. Theek hai, thoda time deti hoon… par main bhooli nahi hoon!',
        'Aunty ko chai se bahlaoge? Chalo, ek cup aur banaungi. Phir bhi package toh batana padega!',
      ],
      boundary: [
        'Acha, acha… apni speed se, wah! Theek hai beta, jab news ho toh sabse pehle mujhe batana. Main toh apni beti jaisi hi hoon.',
        'Hmm, boundary set karna bhi zaroori hai. Theek hai, main nahi pooch rahi… par dinner tak yaad rakhna!',
        'Bas itna hi? Achha, mujhe bura nahi laga. Tum apne kaam se kaam rakho, main chai laati hoon.',
      ],
      redirect: [
        'Rohan? Uska CAT prep toh zabardast chal raha hai! Mock tests mein 98 percentile aata hai. Tumne poocha toh achha laga… tum bhi apni padhai mein dhyan do na.',
        'Arre, Rohan ki baat mat karo, mujhe proud feel hota hai! Woh subah 5 baje uthta hai. Tum bhi ek din mere Rohan jaisa banoge.',
        'Rohan ne abhi ek aur mock test diya hai. Bhagwan kare is baar IIM mein ho jaye. Achha, tumhara scene kya hai?',
      ],
      warm: [
        'Arre, sharminda mat karo! Saree toh kuch bhi nahi, meri cooking hi meri pehchaan hai. Tum toh pura Sharma ji ke bete ko bhi peeche chhod doge!',
        'Bas bas, itna pyaar mat do! Achha beta, tum toh sach mein samajhdaar ho. Rohan ko bhi tumse thodi tips leni chahiye.',
        'Dil khush kar diya, beta! Aao, ek extra paratha lo. Aaj toh main tumhe apna favourite maan chuki hoon.',
      ],
      overshare: [
        'Ohho! Sirf itna? Sharma ji ka beta toh 40 LPA mein hai. Rohan, idhar aao! Beta, isse bhi zyada batana!',
        'Achha, achha! Ye toh breaking news hai. Rohan! Riya! Suno, inka package kitna hai!',
        'Hmm, theek hai… par company ka naam kya hai? Aur increment kab hai? Detail mein batao na!',
      ],
      rude: [
        'Haw! Yeh generation! Main toh tumhare bhale ke liye pooch rahi thi. Chalo, Sharma ji ko bulati hoon!',
        'Uff, itna gussa? Theek hai, main kuch nahi poochti. Par ye baat main bhoolungi nahi.',
      ],
      neutral: [
        'Hmm… achha, achha. Aur? Baaki kya chal raha hai life mein?',
        'Theek hai, theek hai. Par package ka number toh bata do na, sirf approximate?',
        'Interesting… chalo, chhodo. Tumhari mummy ne bataya tha tum kaam dhoond rahe ho?',
      ],
    },
  },

  rajesh: {
    id: 'rajesh',
    name: 'Rajesh Uncle',
    shortName: 'Shaadi Uncle',
    role: 'The Shaadi Department',
    bubble: 'Beta, shaadi kab karoge?',
    question: 'Beta, shaadi kab karoge?',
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
    opening: 'Beta, namaste! Toh… shaadi kab karoge? Ladka ho ya ladki, rishta toh pakka hai!',
    openingResolved: 'Arre beta, tum toh mere favourite ho! Chalo, khana khaao, rishta baad mein dekhenge.',
    reengage: 'Arre beta, tum toh mere favourite ho! Waise… rishta dekh liya kya? Sirf haan ya na!',
    resolvedRepeat: 'Arey, mera favourite beta! Ab main rishta nahi poochunga. Bas ek selfie le lete hain!',
    quickReplies: [
      {
        id: 'deflect',
        intent: 'deflect',
        label: 'Ask about his car',
        text: 'Uncle, aapki nayi car kab dikha rahe ho? Suna hai bahut badhiya hai!',
      },
      {
        id: 'boundary',
        intent: 'boundary',
        label: 'Polite boundary',
        text: 'Uncle, jab time aayega tab zaroor aapko pehla card milega. Abhi focus career pe hai.',
      },
      {
        id: 'redirect',
        intent: 'redirect',
        label: 'Ask about his wedding',
        text: 'Uncle, aapki shaadi kaise hui thi? Aapne hi toh sab sikhaya hoga!',
      },
      {
        id: 'warm',
        intent: 'warm',
        label: 'Laugh at his joke',
        text: 'Uncle, aapki energy toh kamaal ki hai. Aapke bina function adhoora lagta hai!',
      },
    ],
    fallback: {
      deflect: [
        'Arre car?! Beta, tumhe meri car pasand aayi? Chalo, kal drive pe le jaunga! Par haan, shaadi ke baare mein socha kya?',
        'Car toh bas ek chhoti si hai, beta. Par tumhare liye toh main nayi le aata! Ab batao, ladki ka scene kya hai?',
        'Ho ho, car ki baat chhodo. Pehle ye batao, rishta dekhna shuru kiya ya nahi?',
      ],
      boundary: [
        'Acha, acha! Pehle career, phir shaadi — bilkul sahi socha. Par card mujhe hi pehla milna chahiye, promise?',
        'Theek hai beta, main samajhta hoon. Par ek baat yaad rakhna: sahi waqt pe rishta mat talna!',
        'Arre wah, discipline! Chalo, tumhari baat mein dum hai. Main tumhare papa se baat karta hoon… baad mein.',
      ],
      redirect: [
        'Arre, meri shaadi?! Best decision tha! Tumhari aunty ne mujhe mute karke bhi sunna sikhaya! Ek din tum bhi samjhoge.',
        'Ho ho, meri shaadi ka kissa toh lamba hai. Honeymoon pe main apni car bhool gaya tha! Tum bhi aaoge tab sunaunga.',
        'Beta, shaadi ek team sport hai. Main captain, tumhari aunty coach! Ab tumhara team kab banega?',
      ],
      warm: [
        'Arre, tumne toh dil jeet liya! Aise hi log family function ki jaan hote hain. Chalo, ek selfie lete hain!',
        'Ho ho ho! Beta, tum toh mere favourite ho. Rishta bhool jao, tum toh already hamara parivaar ho!',
        'Kya baat hai! Aaj toh main tumhe apni car ki keys bhi de dunga. Bas dhyaan se chalana!',
      ],
      overshare: [
        'Ohho! Toh koi hai?! Kis gaon ka hai? Family kaisi hai? Photo dikhao, main rishta pakka karta hoon!',
        'Breaking news! Sabko batata hoon! Arre Meera! Sharma ji! Inka rishta tay ho gaya samjho!',
        'Haan haan, ab toh baat pakki! Beta, shaadi ki date bhi bata do, main pandit ji ko call karta hoon.',
      ],
      rude: [
        'Arre, itna gussa? Main toh apna farz nibha raha tha! Chalo, main chup hi rehta hoon.',
        'Uff, aaj kal ke bachche! Theek hai beta, tum bade ho, tumhari marzi. Par ek din zaroor samjhoge.',
      ],
      neutral: [
        'Hmm… achha. Toh matlab abhi tak koi plan nahi? Koi baat nahi, main hoon na!',
        'Chalo chalo, baat badalte hain. Tumhe cricket dekha kya aaj?',
        'Theek hai beta. Par ek baat suno — shaadi ke liye umar nahi, samajh chahiye.',
      ],
    },
  },

  sharma: {
    id: 'sharma',
    name: 'Sharma Ji',
    shortName: 'Sharma Ji',
    role: 'The Comparison Department',
    bubble: 'Sharma ji ka beta dekho!',
    question: 'Sharma ji ka beta dekho!',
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
    opening: 'Dekho kaun aaya hai! Sharma ji ka beta toh ab 40 LPA mein hai… tumhara kya scene hai, beta?',
    openingResolved: 'Arre beta, tum bhi kam nahi ho! Chalo, kabhi mere terrace garden pe aana, tomato ke paudhe dikhaunga.',
    reengage: 'Dekho kaun wapas aaya! Beta, thoda aur advice chahiye ya apna package ka scene bataoge?',
    resolvedRepeat: 'Arre beta, phir aa gaye? Chalo, achha kiya — mere tamatar dekh lo, package baad mein.',
    quickReplies: [
      {
        id: 'deflect',
        intent: 'deflect',
        label: 'Compliment the garden',
        text: 'Sharma uncle, aapke terrace ke tamatar toh famous hain! Kaise ugate ho?',
      },
      {
        id: 'boundary',
        intent: 'boundary',
        label: 'Polite boundary',
        text: 'Uncle, sabki apni speed hoti hai. Main apne pace se aage badh raha hoon.',
      },
      {
        id: 'redirect',
        intent: 'redirect',
        label: 'Ask for advice',
        text: 'Uncle, aap toh experienced hain. Mujhe ek achhi advice dijiye na career ke liye.',
      },
      {
        id: 'warm',
        intent: 'warm',
        label: 'Praise his son',
        text: 'Uncle, aapke bete ne toh kamaal kar diya. Aapko toh proud hona chahiye!',
      },
    ],
    fallback: {
      deflect: [
        'Arre, tamatar?! Beta, tumhe gardening ka shauk hai? Wah! Par woh toh timepass hai, asli baat career ki hai…',
        'Mere tamatar toh organic hain, beta. Tum bhi socho, life mein organic growth chahiye! Package kitna hai, waise?',
        'Ho ho, garden ki baat baad mein. Pehle batao, Sharma ji ke bete se kitna peeche ho?',
      ],
      boundary: [
        'Hmm, apni speed… theek hai, theek hai. Par beta, comparison hi progress ka pehla step hai. Main toh tumhara bhala chahta hoon.',
        'Achha, toh tum apne pace pe ho. Chal, maan liya. Par Sharma ji ke bete ne bhi ek din yahi kaha tha!',
        'Sahi baat hai, beta. Par yaad rakhna, market mein competition bahut hai. Advice chahiye toh batana.',
      ],
      redirect: [
        'Arre, advice?! Beta, tumne sahi jagah poocha! Suno — subah 5 baje utho, phone door rakho, aur roz 12 ghante padho. Mere bete ne yahi kiya!',
        'Ho ho, advice toh meri dictionary mein hai! Sabse pehli baat: discipline. Tumhare papa ne bhi mujhse hi poocha tha!',
        'Beta, tum samajhdaar ho. Main tumhe ek mantra deta hoon: focus, consistency, aur mere bete jaisi neend! Chalo, aur poocho.',
      ],
      warm: [
        'Arre, tumne toh dil khush kar diya! Haan beta, mere bete ne mehnat ki hai. Tum bhi karo, tumhara bhi time aayega!',
        'Ho ho ho! Beta, tum toh samajhte ho. Aaj tak kisi ne itni dil se tareef nahi ki. Chalo, mithai laata hoon!',
        'Sach kahoon toh, tum bhi mere bete jaise ho. Thodi si mehnat aur karo, phir dekho kaise log tumhara naam lete hain!',
      ],
      overshare: [
        'Hmm, sirf itna? Mere bete ka toh 40 LPA hai, aur woh bhi fresher ke roop mein! Beta, aur mehnat karo.',
        'Achha, achha, theek hai. Par Sharma ji ke bete ne pehle hi saal mein gaadi le li thi. Tumhara plan kya hai?',
        'Interesting! Par package se zyada attitude matter karta hai. Mere bete ki tarah humble raho, samjhe?',
      ],
      rude: [
        'Haw, yeh kya tameez hai? Main toh tumhe apne bete jaisa samajhta tha. Chalo, jaao, apne kaam se kaam rakho.',
        'Uff! Aaj kal ke bachche baat karna nahi jaante. Theek hai, main kuch nahi bolunga.',
      ],
      neutral: [
        'Hmm… achha. Toh, aur kya chal raha hai? Kuch naya plan?',
        'Chalo, chhodo. Waise tumne Sharma ji ke bete ka LinkedIn dekha hai? Bohot impressive hai.',
        'Theek hai beta. Par ek baat yaad rakhna — success ka koi shortcut nahi hota.',
      ],
    },
  },

  sushma: {
    id: 'sushma',
    name: 'Sushma Aunty',
    shortName: 'Khana Aunty',
    role: 'The Feeding Department',
    bubble: 'Beta, thoda aur khao!',
    question: 'Beta, thoda aur khao!',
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
    opening: 'Arre beta, kitna kamzor ho gaya hai! Baitho, main abhi garam parathe laati hoon.',
    openingResolved: 'Beta, bas ek aur paratha kha lo, phir main kuch nahi bolungi. Promise!',
    reengage: 'Arre beta, phir aa gaye? Chalo achha hai — bhookh lagi hogi, ek garam paratha kha lo.',
    resolvedRepeat: 'Mera beta phir aa gaya! Ab main sirf khilaaungi, kuch nahi poochungi. Pakka!',
    quickReplies: [
      {
        id: 'deflect',
        intent: 'deflect',
        label: 'Admire the food',
        text: 'Aunty, itni saari dishes! Aapne toh poora function cater kar diya!',
      },
      {
        id: 'boundary',
        intent: 'boundary',
        label: 'Polite full-tummy',
        text: 'Aunty, bas ek hi paratha, warna main yahan se hil nahi paunga!',
      },
      {
        id: 'redirect',
        intent: 'redirect',
        label: 'Ask for the recipe',
        text: 'Aunty, aapke parathe ka secret kya hai? Main bhi ghar pe try karunga!',
      },
      {
        id: 'warm',
        intent: 'warm',
        label: 'Accept one more',
        text: 'Aunty, aapke haath ka khana duniya mein best hai. Ek aur paratha de dijiye!',
      },
    ],
    fallback: {
      deflect: [
        'Arre haan, beta! Meera ne toh sirf chai banayi hai, maine toh poora bhoj lagaya hai! Ab baitho, ek plate lo.',
        'Bas bas, itni tareef mat karo! Tumhare liye toh main roz nayi dish banau. Chalo, thoda taste karo na.',
        'Catering toh meri hobby hai, beta! Par tumne kuch khaya hi nahi. Yeh toh galat baat hai.',
      ],
      boundary: [
        'Bas ek?! Arre, ek paratha toh chidiya ka khaana hai! Chalo, do kha lo, phir main kuch nahi bolungi.',
        'Theek hai beta, tumhari marzi. Par ek katori dal aur le lo, warna main bura maanungi.',
        'Achha, pet bhar gaya? Chalo, tiffin mein pack kar deti hoon. Ghar pe kha lena.',
      ],
      redirect: [
        'Arre, recipe?! Beta, secret toh yeh hai ki atta chhaan ke lagao aur makkhan mein ghee zyada daalo! Tumhare liye main likhkar de dungi.',
        'Recipe toh meri amma se aayi hai, beta. Par tum bhi kamaal ho, poochne ki himmat ki! Chalo, ek paratha aur lo.',
        'Raat ko bas chini mat daalna, beta! Baaki sab simple hai. Ab chalo, khud bhi banao aur mujhe bhi khilana!',
      ],
      warm: [
        'Arre, mere haath ka khana?! Beta, tum toh dil jeet loge! Ruko, abhi garam garam do aur laati hoon.',
        'Bas bas, sharminda mat karo! Tum itne pyaar se khaate ho toh mujhe aur banane ka mann karta hai.',
        'Bhagwan kare tumhara pet kabhi khali na ho! Chalo, ek aur paratha, aur thodi si kheer bhi.',
      ],
      overshare: [
        'Arre, itna khaana chhodo, pehle thoda paani piyo! Par haan, tumhari baat sunkar achha laga. Aur khao!',
        'Beta, package-vaackage sab baad mein. Pehle pet toh bharo! Ye lo, garam paratha.',
        'Hmm, achha beta. Toh kaam achha chal raha hai? Bas apna khayal rakhna, khaana time pe khaana.',
      ],
      rude: [
        'Arre, mere parathe ko mana kar rahe ho? Chalo koi baat nahi, beta. Bhookh lage toh yaad karna.',
        'Haw, itna rudely mat bolo! Main toh tumhare liye hi bana rahi thi. Theek hai, jaao.',
      ],
      neutral: [
        'Hmm, achha beta. Aur ek paratha lo na, sirf ek?',
        'Tumhari mummy ne bataya tha ki tum kaam mein busy ho. Par khana toh time pe khao, beta.',
        'Chalo, thoda paani piyo. Aur haan, yeh samose taste karke batao!',
      ],
    },
  },

  riya: {
    id: 'riya',
    name: 'Riya',
    shortName: 'Cousin Riya',
    role: 'Your Only Ally',
    bubble: 'Bachao, bhai!',
    question: 'Bachao, bhai!',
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
    opening: 'Oh good, tu bhi phas gaya. Sun, main ek hi baar bacha sakti hoon — bata, kya plan hai?',
    openingResolved: 'Tu toh pro nikla! Chalo, dinner tak zinda rahe toh baad mein ice cream.',
    quickReplies: [
      {
        id: 'distract',
        intent: 'ally_distract',
        label: 'Create a distraction',
        text: 'Riya, please ek distraction bana de! Main tab tak nikal jaunga.',
      },
      {
        id: 'tip',
        intent: 'ally_tip',
        label: 'Ask for a strategy',
        text: 'Riya, abhi sabse khatarnak kaun hai? Kya strategy batau?',
      },
      {
        id: 'warm',
        intent: 'warm',
        label: 'Thank your ally',
        text: 'Riya, tu na hoti toh main bathroom mein chhup chuka hota. Thanks yaar!',
      },
    ],
    fallback: {
      ally_distract: [
        'Done! Meera Aunty ko maine “Rohan ka mock test” ke chakkar mein bhej diya. Nikal jaa ab, jaldi!',
        'Ek minute… “Aunty, Rohan ka result aa gaya kya?” Boom. Poora khandaan idhar mud gaya. Tu nikal!',
        'Main Sharma ji ko bolke aayi ki Meera Aunty unke tamatar ke baare mein kuch keh rahi thi. Chaos, baby. Jaa!',
      ],
      ally_tip: ['Sun, jiski heat sabse zyada hai usse pehle sambhal. Baaki apne aap thande pad jaayenge.'],
      deflect: ['Peeche dekh, Meera Aunty aa rahi hai! …Just kidding. Thoda sa.'],
      boundary: ['Boundary? Wah, beta grow up ho rahe ho. Chalo, main bhi try karti hoon.'],
      redirect: ['Mujhse baat mat kar, warna dono pakde jaayenge. Par haan, sun rahi hoon.'],
      warm: [
        'Arre, itna emotional mat ho. Main toh bas apna bachpan wapas la rahi thi. Chalo, dinner tak saath hain.',
        'Thanks mat bol, yaar. Bas next function mein tu mujhe bacha lena. Deal?',
        'Aww, sharminda kar diya. Chal, ek plate samose lete hain, phir Meera Aunty se bachna hai.',
      ],
      overshare: ['Bro, itna sach mat bol. Aunty log isi ke liye baithe hain. Chalo, ab sambhal ke.'],
      rude: ['Ouch, mujh par hi? Sach mein? Chalo, apna kaam khud dekhna phir.'],
      neutral: [
        'Hmm… interesting. Par yaad rakhna, Meera Aunty ko Rohan ki baat karke deflect karna.',
        'Sun, Khana Aunty safe hai. Baaki sab se boundary ke saath baat karna. Aur fake call ka option hai na?',
        'Main yahan hoon na. Ek distraction ready hai, jab zaroorat ho tab bolna.',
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
