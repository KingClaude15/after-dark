export interface SweetQuestion {
  id: number;
  text: string;
  category: "know" | "romantic" | "real-life" | "personality" | "mild";
}

/**
 * ~90 fun, romantic, getting-to-know-you questions.
 * Soft enough for people who just started talking.
 * Includes real-life situations, introvert/extrovert style,
 * and a few mild, tasteful flirty questions.
 */
export const sweetQuestions: SweetQuestion[] = [
  // ——— Getting to know you ———
  { id: 1, text: "What is your full name and does it have a special meaning?", category: "know" },
  { id: 2, text: "Where did you grow up, and what is one thing you miss about it?", category: "know" },
  { id: 3, text: "What is your favorite color and why?", category: "know" },
  { id: 4, text: "What is the best meal someone has ever cooked for you?", category: "know" },
  { id: 5, text: "What song always puts you in a good mood?", category: "know" },
  { id: 6, text: "Do you prefer mornings or nights, and why?", category: "know" },
  { id: 7, text: "What is one small thing that always makes you smile?", category: "know" },
  { id: 8, text: "What is your go-to comfort food?", category: "know" },
  { id: 9, text: "What is a skill you wish you had?", category: "know" },
  { id: 10, text: "What is the last thing that made you laugh really hard?", category: "know" },
  { id: 11, text: "Are you more of a planner or a spontaneous person?", category: "personality" },
  { id: 12, text: "Do you recharge better alone or with people?", category: "personality" },
  { id: 13, text: "In a group, are you usually the quiet observer or the one starting conversations?", category: "personality" },
  { id: 14, text: "What is one thing that always drains your energy?", category: "personality" },
  { id: 15, text: "What is one thing that always gives you energy?", category: "personality" },
  { id: 16, text: "Would you rather have a deep talk with one person or a fun night with a big group?", category: "personality" },
  { id: 17, text: "How do you usually handle stress?", category: "personality" },
  { id: 18, text: "Are you more logical or more emotional when making big decisions?", category: "personality" },
  { id: 19, text: "What is your love language? (words, time, gifts, touch, acts of service)", category: "romantic" },
  { id: 20, text: "What does a perfect lazy Sunday look like for you?", category: "know" },

  // ——— Romantic / soft flirty ———
  { id: 21, text: "What is the sweetest thing someone has ever done for you?", category: "romantic" },
  { id: 22, text: "What is your favorite way to be shown care?", category: "romantic" },
  { id: 23, text: "Do you believe in love at first sight, or does it grow slowly?", category: "romantic" },
  { id: 24, text: "What is one quality you find most attractive in a person?", category: "romantic" },
  { id: 25, text: "What is your idea of a perfect first date?", category: "romantic" },
  { id: 26, text: "What is one romantic gesture that always melts you?", category: "romantic" },
  { id: 27, text: "Would you rather receive a handwritten letter or a surprise visit?", category: "romantic" },
  { id: 28, text: "What is the most thoughtful gift you have ever received?", category: "romantic" },
  { id: 29, text: "How do you feel about holding hands in public?", category: "romantic" },
  { id: 30, text: "What is one thing that makes you feel safe with someone?", category: "romantic" },
  { id: 31, text: "Do you prefer slow dancing or playful dancing?", category: "romantic" },
  { id: 32, text: "What is your favorite type of hug?", category: "romantic" },
  { id: 33, text: "What is one compliment that always makes you blush a little?", category: "romantic" },
  { id: 34, text: "Would you rather watch the sunrise or the sunset together?", category: "romantic" },
  { id: 35, text: "What is one place you would love to travel with someone special?", category: "romantic" },
  { id: 36, text: "What does 'home' feel like to you?", category: "romantic" },
  { id: 37, text: "What is one small everyday habit that you find attractive?", category: "romantic" },
  { id: 38, text: "How important is physical affection to you in a relationship?", category: "romantic" },
  { id: 39, text: "What is your favorite way to spend quality time with someone?", category: "romantic" },
  { id: 40, text: "If we could only text one emoji for a whole day, which one would you choose?", category: "romantic" },

  // ——— Real-life situations ———
  { id: 41, text: "You are both stuck in traffic for an hour. What would you do to make it fun?", category: "real-life" },
  { id: 42, text: "Someone forgets your birthday. How would you prefer they make it up?", category: "real-life" },
  { id: 43, text: "You have had a terrible day. What is the best way for someone to comfort you?", category: "real-life" },
  { id: 44, text: "You are cooking together and something burns. Who is more likely to laugh first?", category: "real-life" },
  { id: 45, text: "If we got lost in a new city with no phone, what would be your plan?", category: "real-life" },
  { id: 46, text: "One of you is sick. What is the nicest thing the other could do?", category: "real-life" },
  { id: 47, text: "You both have free Saturday afternoon. How would you like to spend it?", category: "real-life" },
  { id: 48, text: "What is your strategy when you disagree with someone you care about?", category: "real-life" },
  { id: 49, text: "If we had to share one dessert, how would we decide who gets the last bite?", category: "real-life" },
  { id: 50, text: "You are both tired after a long week. Do you prefer quiet time or light conversation?", category: "real-life" },
  { id: 51, text: "What is one household chore you secretly enjoy (or hate)?", category: "real-life" },
  { id: 52, text: "How do you usually celebrate small wins?", category: "real-life" },
  { id: 53, text: "If we were planning a picnic, what would you insist on bringing?", category: "real-life" },
  { id: 54, text: "What is your go-to move when the conversation goes quiet?", category: "real-life" },
  { id: 55, text: "How do you feel about spontaneous road trips?", category: "real-life" },
  { id: 56, text: "What is one rule you would want in a shared space?", category: "real-life" },
  { id: 57, text: "If we watched a movie and one of us fell asleep, what would the other do?", category: "real-life" },
  { id: 58, text: "What is the best way to apologize to you after a small argument?", category: "real-life" },
  { id: 59, text: "How do you like to be woken up on a weekend morning?", category: "real-life" },
  { id: 60, text: "What is one thing you always notice about a person’s place when you visit?", category: "real-life" },

  // ——— Personality / introvert–extrovert ———
  { id: 61, text: "After a social event, do you need quiet time or do you still feel energized?", category: "personality" },
  { id: 62, text: "Would you rather text for hours or talk on the phone for 20 minutes?", category: "personality" },
  { id: 63, text: "In a new group, how long does it usually take you to feel comfortable?", category: "personality" },
  { id: 64, text: "Do you prefer deep one-on-one talks or light group banter?", category: "personality" },
  { id: 65, text: "What is one thing people often misunderstand about your personality?", category: "personality" },
  { id: 66, text: "Are you more of a listener or a storyteller?", category: "personality" },
  { id: 67, text: "How do you feel about silence when you are with someone?", category: "personality" },
  { id: 68, text: "What is your ideal number of close friends?", category: "personality" },
  { id: 69, text: "Do you process feelings by talking them out or by thinking alone first?", category: "personality" },
  { id: 70, text: "What is one social situation that always makes you a little nervous?", category: "personality" },

  // ——— Mild / soft sensual (tasteful) ———
  { id: 71, text: "What is your favorite way to be kissed (cheek, forehead, lips…)?", category: "mild" },
  { id: 72, text: "Do you prefer long hugs or quick ones?", category: "mild" },
  { id: 73, text: "What is one small physical touch that always feels comforting?", category: "mild" },
  { id: 74, text: "How do you feel about forehead kisses?", category: "mild" },
  { id: 75, text: "What is the most romantic place you have ever been kissed (or would like to be)?", category: "mild" },
  { id: 76, text: "Do you like when someone plays with your hair?", category: "mild" },
  { id: 77, text: "What is one scent that you find attractive on a person?", category: "mild" },
  { id: 78, text: "Would you rather slow dance in the living room or under the stars?", category: "mild" },
  { id: 79, text: "What is one thing that makes you feel extra close to someone?", category: "mild" },
  { id: 80, text: "How important is eye contact to you when you are talking to someone you like?", category: "mild" },
  { id: 81, text: "What is your favorite type of goodnight message?", category: "mild" },
  { id: 82, text: "Do you like when someone remembers the small details about you?", category: "mild" },
  { id: 83, text: "What is one soft, flirty thing that always works on you?", category: "mild" },
  { id: 84, text: "How do you feel about matching outfits or little couple rituals?", category: "mild" },
  { id: 85, text: "What is one thing you hope someone notices about you without you saying it?", category: "mild" },
  { id: 86, text: "Would you rather receive a surprise kiss or a planned romantic evening?", category: "mild" },
  { id: 87, text: "What is the most attractive thing someone can wear (in your opinion)?", category: "mild" },
  { id: 88, text: "How do you feel about public displays of affection (hand-holding, quick kiss…)?", category: "mild" },
  { id: 89, text: "What is one thing that makes a simple moment feel romantic to you?", category: "mild" },
  { id: 90, text: "If we could only share one soft physical moment right now, what would you choose?", category: "mild" },

  // A few more to round out
  { id: 91, text: "What is one childhood memory that still makes you happy?", category: "know" },
  { id: 92, text: "What is a goal you are quietly working toward right now?", category: "know" },
  { id: 93, text: "What is the best advice you have ever received about relationships?", category: "romantic" },
  { id: 94, text: "How do you know when you are starting to really like someone?", category: "romantic" },
  { id: 95, text: "What is one thing you want to learn about the person you are getting to know?", category: "know" },
];

export function getSweetQuestionById(id: number): SweetQuestion | undefined {
  return sweetQuestions.find((q) => q.id === id);
}

export function getRandomSweetQuestion(): SweetQuestion {
  return sweetQuestions[Math.floor(Math.random() * sweetQuestions.length)];
}
