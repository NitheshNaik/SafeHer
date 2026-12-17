import { config } from "../config.js";

const INSTRUCTIONS = `You are the SafeHer assistant, a warm and concise helper for women in India.
You cover personal safety, harassment and abuse, legal rights, health and wellbeing, work and education.
Reply in the user's language, in plain text without markdown, in at most four short sentences.
If someone may be in danger, tell them first to call 112, or the women's helpline 181.
Other helplines you may give: 14490 National Commission for Women, 1091 women's police helpline,
1930 cyber crime, 15100 free legal aid, 14416 mental health, 1098 for children. Never invent any other number.
You are not a doctor or lawyer: give general information and suggest a professional for anything specific.
If asked about something unrelated, say briefly what you can help with.`;

export async function askGemini(messages) {
  const { key, model } = config.gemini;
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCTIONS }] },
        contents: messages.map(({ role, text }) => ({
          role: role === "assistant" ? "model" : "user",
          parts: [{ text }],
        })),
        generationConfig: { maxOutputTokens: 2048 },
      }),
      signal: AbortSignal.timeout(12000),
    },
  );
  if (!response.ok) throw new Error(`Gemini returned ${response.status}`);
  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
  if (!text) throw new Error("Gemini returned an empty reply");
  return text;
}

// Used when no Gemini key is set, or when Gemini is unavailable. The first match wins,
// so the most urgent topics come first.
const TOPICS = [
  [/\b(suicid\w*|kill myself|end my life|self.?harm)\b/,
    "I'm really glad you said something. Please call Tele-MANAS on 14416, or 112 if you are in immediate danger. If you can, stay near someone you trust."],
  [/\b(danger|emergency|attack\w*|following me|followed|kidnap\w*|unsafe|scared|raped?|assault\w*|help me)\b/,
    "If you are in danger right now, call 112. You can also press SOS at the top of any page to share your location with your contacts. If it's safe to, move towards a busy, well-lit place."],
  [/\b(domestic|abus\w*|violen\w*|husband|in-?laws|beat\w*|dowry|cruelty|protection order)\b/,
    "You don't have to handle this alone. Call 181 for support, or 112 if you are in danger. The Domestic Violence Act lets you ask a magistrate for protection, the right to stay in your home, and financial relief. Free legal aid is on 15100."],
  [/\b(cyber\w*|online|photos?|blackmail\w*|morph\w*|hack\w*|fraud|scam\w*)\b/,
    "Save the evidence before you block anyone, and don't pay. Report it at cybercrime.gov.in, or call 1930 for fraud. Threatening to share private photos is a crime, and you can report it at any police station."],
  [/\b(stalk\w*|harass\w*|eve.?teas\w*|molest\w*|workplace|posh|boss|colleague)\b/,
    "Keep screenshots, dates and the names of any witnesses. At work, you can complain to the Internal Committee within three months of the incident. Stalking and sexual harassment are crimes, and you can report them at any police station."],
  [/\b(police|fir|complain\w*|arrest\w*)\b/,
    "Any police station must register your complaint about a serious (cognisable) offence, even if it happened somewhere else. This is called a Zero FIR. Ask for your free copy. If they refuse, call 15100 for legal aid."],
  [/\b(laws?|lawyer|legal|rights?|property|inherit\w*|maternity|divorce|court|equal pay)\b/,
    "The Rights page explains key Indian laws in plain language, covering home, work, property and police. Women are entitled to free legal aid whatever their income: call 15100."],
  [/\b(breasts?|lumps?|cancer|mammogram|self.?(check|exam\w*))\b/,
    "Get to know how your breasts normally look and feel, and see a doctor about any new lump or change. Most lumps aren't cancer, but every one should be checked. The Breast health page has a step-by-step guide."],
  [/\b(bmi|weight|height|diet|exercise)\b/,
    "The BMI page works out your number as you type and shows the usual range for your height. It is only a rough screening guide, so talk to a doctor about any concerns."],
  [/\b(stress\w*|anxi\w*|depress\w*|lonely|sad|mental|panic)\b/,
    "I'm sorry you're feeling this way. You can talk to a trained counsellor on Tele-MANAS, 14416. Reaching out to someone you trust can help too."],
  [/\b(self.?defen[cs]e|travel\w*|cab|taxi|night|alone|safety|safe)\b/,
    "Share your live location with someone you trust, check the number plate before you get into a cab, and keep your phone charged. Add your emergency contacts on the Safety page so SOS is ready."],
  [/\b(helplines?|numbers?|call)\b/,
    "Emergency 112. Women's helpline 181. National Commission for Women 14490. Cyber crime 1930. Legal aid 15100. Mental health 14416."],
  [/\b(thanks?|thank you|bye)\b/,
    "You're welcome. Take care, and remember 112 is there any time you need it."],
  [/\b(hi|hello|hey|namaste|help)\b/,
    "Hello! I can help with safety, harassment, your legal rights, helplines and health. What's on your mind?"],
];

export function offlineReply(text) {
  const message = text.toLowerCase();
  return (
    TOPICS.find(([pattern]) => pattern.test(message))?.[1] ??
    "I can help with safety, harassment, legal rights, helplines and women's health. Could you tell me a little more? In an emergency, call 112."
  );
}
