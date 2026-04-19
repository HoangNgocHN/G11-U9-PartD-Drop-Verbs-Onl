/**
 * DATA.JS - Verb Stage 3D
 * =========================================
 * Unit 9 - Social Issues | Verbs (14 từ)
 *
 * Mỗi câu hỏi gồm:
 *   - verb:       verb target (key để lookup animation)
 *   - animKey:    key trong VerbAnimations registry (animations.js)
 *   - sentence:   câu với blank (_____)
 *   - correct:    text đáp án đúng (hiện trên chip)
 *   - wrongs:     3 đáp án sai (chip distractors)
 *   - meaning:    giải nghĩa tiếng Anh (dùng trong annotation)
 */

const QUESTIONS = [
  {
    animKey: 'imagines',
    sentence: 'She _____ about living on the moon.',
    correct: 'imagines',
    wrongs: ['accepts', 'hides', 'posts'],
    meaning: 'forms a picture of something in your mind'
  },
  {
    animKey: 'grew_up',
    sentence: 'He _____ and now works in an office.',
    correct: 'grew up',
    wrongs: ['came across', 'became successful', 'imagined'],
    meaning: 'became an adult / developed from child to adult'
  },
  {
    animKey: 'provides',
    sentence: 'The school _____ free food for students.',
    correct: 'provides',
    wrongs: ['accepts', 'connects', 'hides'],
    meaning: 'gives something that is needed or useful'
  },
  {
    animKey: 'connects',
    sentence: 'She _____ her phone to the Wi-Fi.',
    correct: 'connects',
    wrongs: ['posts', 'hides', 'provides'],
    meaning: 'links one thing to another'
  },
  {
    animKey: 'harm',
    sentence: 'The sharp knife can _____ your hand.',
    correct: 'harm',
    wrongs: ['protect', 'hide', 'connect'],
    meaning: 'cause injury or damage'
  },
  {
    animKey: 'hides',
    sentence: 'The boy _____ under the bed quietly.',
    correct: 'hides',
    wrongs: ['posts', 'accepts', 'connects'],
    meaning: 'goes to a place where others cannot see you'
  },
  {
    animKey: 'posts',
    sentence: 'She _____ a photo on social media.',
    correct: 'posts',
    wrongs: ['connects', 'accepts', 'harms'],
    meaning: 'shares something online for others to see'
  },
  {
    animKey: 'accepts',
    sentence: 'She _____ the gift and says thank you.',
    correct: 'accepts',
    wrongs: ['provides', 'hides', 'harms'],
    meaning: 'takes something that is given to you'
  },
  {
    animKey: 'becomes_successful',
    sentence: 'He works hard and _____ in life.',
    correct: 'becomes successful',
    wrongs: ['grows up', 'comes across', 'stays safe online'],
    meaning: 'achieves goals / does very well'
  },
  {
    animKey: 'came_across',
    sentence: 'I _____ an old photo in my bag.',
    correct: 'came across',
    wrongs: ['grew up', 'became successful', 'imagined'],
    meaning: 'found something by chance / unexpectedly'
  },
  {
    animKey: 'ban',
    sentence: 'The school will _____ phones in class.',
    correct: 'ban',
    wrongs: ['protect', 'provide', 'accept'],
    meaning: 'officially forbid / not allow'
  },
  {
    animKey: 'stay_safe_online',
    sentence: 'He does not share passwords to _____.',
    correct: 'stay safe online',
    wrongs: ['become successful', 'play an essential role', 'come across'],
    meaning: 'protect yourself from internet dangers'
  },
  {
    animKey: 'play_essential_role',
    sentence: 'Teachers _____ in helping students learn.',
    correct: 'play an essential role',
    wrongs: ['stay safe online', 'come across', 'become successful'],
    meaning: 'are very important for something to work'
  },
  {
    animKey: 'protect',
    sentence: 'He wears a helmet to _____ his head.',
    correct: 'protect',
    wrongs: ['harm', 'ban', 'hide'],
    meaning: 'keep something safe from harm'
  }
];
