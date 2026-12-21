export function detectLanguage(text) {
  if (/[\u0C00-\u0C7F]/.test(text)) return "te";
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  if (/[\u0600-\u06FF]/.test(text)) return "ur";
  if (/[\u0980-\u09FF]/.test(text)) return "bn";
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
  if (/[\u0C80-\u0CFF]/.test(text)) return "kn";
  if (/[\u0D00-\u0D7F]/.test(text)) return "ml";

  return "en";
}

export async function translateText(text, from = "en", to = "en") {
  if (!text?.trim() || from === to) return text;

  const languagePair = `${from}|${to}`;

  try {
    const url =
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}` +
      `&langpair=${languagePair}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Translation service unavailable");
    }

    const data = await response.json();

    const translated = data?.responseData?.translatedText;

    if (!translated || data?.responseStatus !== 200) {
      throw new Error("Translation unavailable");
    }

    return translated;
  } catch (error) {
    console.error("Translation error:", error);
    throw new Error("Translation is temporarily unavailable. Please try again.");
  }
}

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function similarityScore(query, faq) {
  const normalizedQuery = normalize(query);

  const question = normalize(faq.question);
  const keywords = (faq.keywords || []).map(normalize);

  if (!normalizedQuery) return 0;

  if (normalizedQuery === question) return 100;

  let score = 0;

  if (question.includes(normalizedQuery)) {
    score += 45;
  }

  const queryWords = normalizedQuery.split(" ");
  const questionWords = question.split(" ");

  const matchedWords = queryWords.filter((word) =>
    questionWords.includes(word)
  );

  score += matchedWords.length * 12;

  keywords.forEach((keyword) => {
    if (
      normalizedQuery.includes(keyword) ||
      keyword.includes(normalizedQuery)
    ) {
      score += 25;
    }

    const keywordWords = keyword.split(" ");

    keywordWords.forEach((word) => {
      if (queryWords.includes(word)) {
        score += 8;
      }
    });
  });

  return score;
}

export function findBestAnswer(query, faqs) {
  if (!Array.isArray(faqs) || !faqs.length) {
    return null;
  }

  const ranked = faqs
    .map((faq) => ({
      faq,
      score: similarityScore(query, faq)
    }))
    .sort((a, b) => b.score - a.score);

  if (!ranked.length || ranked[0].score < 15) {
    return null;
  }

  return ranked[0].faq;
}