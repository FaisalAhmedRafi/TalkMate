// What a learner reads when every word was understood: no AI request is needed for that.
// Keyed by the learner's own language; a language that is missing here is still answered by the AI.
const PRAISE: Record<string, [string, string]> = {
  English: ['Excellent! That was clear and accurate.', 'Perfect! Every word was easy to understand.'],
  Spanish: ['¡Excelente! Ha sido claro y preciso.', '¡Perfecto! Se ha entendido cada palabra.'],
  French: ["Excellent ! C'était clair et précis.", "Parfait ! Chaque mot s'est bien compris."],
  German: ['Ausgezeichnet! Das war klar und genau.', 'Perfekt! Jedes Wort war gut zu verstehen.'],
  Italian: ['Eccellente! È stato chiaro e preciso.', 'Perfetto! Si è capita ogni parola.'],
  Chinese: ['太棒了！说得清楚又准确。', '完美！每个词都听得很清楚。'],
  Japanese: ['すばらしい！はっきりと正確に言えました。', '完璧です！すべての言葉が聞き取れました。'],
  Korean: ['훌륭해요! 또렷하고 정확했어요.', '완벽해요! 모든 단어가 잘 들렸어요.'],
  Hindi: ['बहुत बढ़िया! आपने साफ़ और सही बोला।', 'शानदार! हर शब्द साफ़ समझ में आया।'],
  Bengali: ['চমৎকার! আপনি স্পষ্ট ও সঠিকভাবে বলেছেন।', 'দারুণ! প্রতিটি শব্দ পরিষ্কার বোঝা গেছে।'],
  Russian: ['Отлично! Это было чётко и правильно.', 'Прекрасно! Каждое слово было понятно.'],
  Arabic: ['ممتاز! كان ذلك واضحًا ودقيقًا.', 'رائع! كل كلمة كانت مفهومة.'],
};

export const praise = (nativeLanguage: string): string | null => {
  const lines = PRAISE[nativeLanguage];
  return lines ? lines[Math.floor(Math.random() * lines.length)] : null;
};
