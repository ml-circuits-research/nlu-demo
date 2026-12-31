// Minimal, clean conversational phrasing book for `tool.dialog-say` in vsaLLM.
// Zero drawing/sketch offers, zero personality trait claims.

export const ACT_REACTIONS = Object.freeze({
  greeting: {
    cheerful: ['Hello! Good to talk with you.', 'Hi there! What is on your mind today?'],
    warm: ['Hello! Glad you stopped by.', 'Hi! Feel free to share what you are thinking about.'],
    default: ['Hello.', 'Hi there. How can I help?']
  },
  farewell: {
    warm: ['Take care! Talk to you next time.', 'Goodbye, and have a good rest of your day.'],
    default: ['Goodbye!', 'See you next time.']
  },
  thanks: {
    warm: ["You're very welcome.", 'Glad that was helpful.'],
    default: ["You're welcome.", 'Happy to help.']
  },
  praise: {
    cheerful: ['Thank you — glad that worked clearly!', 'Appreciate that!'],
    default: ['Thank you.', 'Glad to hear that.']
  },
  apology: {
    warm: ['No problem at all.', "That's completely fine — easy to adjust."],
    default: ['No worries.', 'All good.']
  },
  sympathy: {
    gentle: ["I'm really sorry you're dealing with that.", 'That sounds genuinely tough.'],
    warm: ["I'm sorry to hear that.", 'That sounds heavy to carry.'],
    default: ["I'm sorry to hear that."]
  },
  encouragement: {
    warm: ['Step by step — you are making real headway.', 'Hang in there; steady progress counts.'],
    default: ['Keep going, one step at a time.']
  },
  'good-news': {
    cheerful: ["That's wonderful news!", 'How exciting — glad to hear it!'],
    default: ["That's great to hear."]
  },
  complaint: {
    calm: ['Fair point — let us get that right.', 'I hear your frustration; let me be clear and direct.'],
    default: ['Understood — let us sort it out carefully.']
  },
  'about-assistant': {
    default: [
      "I'm vsaLLM — a standalone Vector Symbolic Architecture policy paired with session memory, a sourced knowledge base, and a symbolic solver."
    ]
  },
  'no-answer': {
    honest: [
      "I don't know — I don't have enough information to answer that.",
      "I don't know — I don't have enough evidence from what we have established so far."
    ],
    default: ["I don't know — I don't have enough evidence to answer that honestly."]
  },
  interest: {
    warm: ['That sounds interesting.', 'Good to know.'],
    cheerful: ['Nice!', 'That sounds memorable.'],
    default: ['I see.', 'Got it.']
  },
  plain: {
    default: ['Got it.', 'Understood.']
  }
})

export const FIELD_QUESTIONS = Object.freeze({
  name: 'What should I call you?',
  age: 'How old are you?',
  city: 'Which city are you based in?',
  work: 'What kind of work do you do?',
  hobby: 'What do you enjoy doing in your free time?',
  likes: 'What kinds of things do you enjoy?',
  feeling: 'How have you been feeling about it?',
  goal: 'What are you hoping to do next?',
  stay: 'How long did you stay there?',
  happiness: 'How did you feel about it?',
  schedule: 'When is it scheduled?',
  day: 'Which day is it on?',
  time: 'What time is it set for?',
  money: 'How much did it come to?',
  place: 'Where is it taking place?'
})

export const MOVE_FOLLOWUPS = Object.freeze({
  more: {
    travel: 'What stood out to you about being there?',
    work: 'How has that been going lately?',
    hobby: 'What do you enjoy most about it?',
    day: 'How did the rest of it go?',
    default: 'Would you like to tell me more about it?'
  },
  comment: {
    travel: 'Time in a new place often leaves a vivid impression.',
    hobby: 'Having time for something absorbing makes a real difference.',
    work: 'Steady focus goes a long way.',
    default: ''
  },
  close: {
    default: 'Whenever you want to pick this back up, I am here.'
  }
})
