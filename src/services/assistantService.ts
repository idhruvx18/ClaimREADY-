import { PolicyData, MedicalDocument, IntelligenceFinding, AssistantMessage, Language } from '../types';
import { getTranslation } from '../translations';

/**
 * Multilingual Grounded Claim Assistant Service.
 *
 * Every answer is composed from the ACTUAL extracted policy values and the
 * engine's structured findings for the current claim. Nothing about a specific
 * hospital, doctor, date, or amount is ever hardcoded — if the data is missing,
 * the assistant says so and suggests what to upload or ask for.
 */

/** Shape of a grounded citation attached to an answer. */
interface GroundedSource {
  documentName: string;
  pageOrExcerpt: string;
}

function suggestedFor(lang: Language): string[] {
  const t = getTranslation(lang);
  return [t.assistant.chip1, t.assistant.chip2, t.assistant.chip3, t.assistant.chip4, t.assistant.chip5];
}

function baseMsg(id: string, timestamp: string): Pick<AssistantMessage, 'id' | 'sender' | 'timestamp'> {
  return { id, sender: 'assistant', timestamp };
}

/** Finds the first finding whose id contains the given token, else null. */
function findingByToken(findings: IntelligenceFinding[], token: string): IntelligenceFinding | null {
  return findings.find((f) => f.id.includes(token)) ?? null;
}

/** Finds findings by status. */
function findingsByStatus(findings: IntelligenceFinding[], status: IntelligenceFinding['status']): IntelligenceFinding[] {
  return findings.filter((f) => f.status === status);
}

export function answerUserQuestion(
  question: string,
  policy: PolicyData | null,
  documents: MedicalDocument[],
  findings: IntelligenceFinding[],
  lang: Language = 'en'
): AssistantMessage {
  const q = question.toLowerCase();
  const id = `msg-${Date.now()}`;
  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const suggestions = suggestedFor(lang);

  // 0. No documents loaded — be honest instead of answering from nothing.
  if (!policy) {
    const text =
      lang === 'hi'
        ? 'अभी कोई पॉलिसी या दस्तावेज़ अपलोड नहीं हुआ है। कृपया पहले अपनी पॉलिसी (और अस्पताल के कागज़) अपलोड करें — उसके बाद मैं आपके दस्तावेज़ों के आधार पर ही उत्तर दूंगा।'
        : lang === 'pa'
        ? 'ਹਾਲੇ ਕੋਈ ਪਾਲਿਸੀ ਜਾਂ ਦਸਤਾਵੇਜ਼ ਅਪਲੋਡ ਨਹੀਂ ਹੋਇਆ। ਪਹਿਲਾਂ ਆਪਣੀ ਪਾਲਿਸੀ (ਅਤੇ ਹਸਪਤਾਲ ਦੇ ਕਾਗਜ਼) ਅਪਲੋਡ ਕਰੋ — ਫਿਰ ਮੈਂ ਸਿਰਫ਼ ਤੁਹਾਡੇ ਦਸਤਾਵੇਜ਼ਾਂ ਦੇ ਆਧਾਰ ਤੇ ਜਵਾਬ ਦਾਂਗਾ।'
        : lang === 'bn'
        ? 'এখনও কোনো পলিসি বা নথি আপলোড হয়নি। অনুগ্রহ করে আগে আপনার পলিসি (এবং হাসপাতালের কাগজ) আপলোড করুন — তারপরই আমি আপনার নথির ভিত্তিতে উত্তর দেব।'
        : 'No policy or documents have been uploaded yet. Please upload your policy (and hospital papers) first — after that, I will answer strictly from your own documents.';
    return { ...baseMsg(id, timestamp), text, suggestedQuestions: suggestions };
  }

  // 1. Room rent / sub-limit queries — grounded in the room-rent finding + policy limit.
  if (q.includes('room') || q.includes('rent') || q.includes('कमरा') || q.includes('ਕਮਰਾ') || q.includes('ভাড়া')) {
    const roomFinding = findingByToken(findings, 'room');
    const limit = policy.roomRentLimit || '';
    const diff = roomFinding?.differenceAmount;

    let text: string;
    if (!limit && !roomFinding) {
      text =
        lang === 'hi' ? 'आपकी अपलोड की गई पॉलिसी में कमरे के किराए की शर्त नहीं मिली, और अस्पताल के बिल में कमरे का किराया भी नहीं पढ़ा जा सका। कृपया बिल का साफ़ अंश या पॉलिसी का संबंधित पेज दोबारा अपलोड करें।'
        : lang === 'pa' ? 'ਤੁਹਾਡੀ ਪਾਲਿਸੀ ਵਿੱਚ ਕਮਰੇ ਦੇ ਕਿਰਾਏ ਦੀ ਸ਼ਰਤ ਨਹੀਂ ਮਿਲੀ, ਅਤੇ ਬਿੱਲ ਵਿੱਚੋਂ ਕਮਰੇ ਦਾ ਕਿਰਾਇਆ ਵੀ ਨਹੀਂ ਪੜ੍ਹਿਆ ਜਾ ਸਕਿਆ। ਬਿੱਲ ਦਾ ਸਾਫ਼ ਅੰਸ਼ ਜਾਂ ਪਾਲਿਸੀ ਦਾ ਸਬੰਧਤ ਪੰਨਾ ਦੁਬਾਰਾ ਅਪਲੋਡ ਕਰੋ।'
        : lang === 'bn' ? 'আপনার পলিসিতে রুম ভাড়ার শর্ত পাওয়া যায়নি এবং বিলে রুম ভাড়াও পড়া যায়নি। অনুগ্রহ করে বিলের স্পষ্ট অংশ বা পলিসির প্রাসঙ্গিক পৃষ্ঠা আবার আপলোড করুন।'
        : 'The room-rent clause was not found in your uploaded policy, and a room-rent line could not be read from the hospital bill. Please re-upload a clearer excerpt of the bill or the relevant policy page.';
    } else if (diff) {
      const inr = diff.toLocaleString('en-IN');
      text =
        lang === 'hi' ? `बिल में कमरे का किराया पॉलिसी की दैनिक सीमा से अधिक है। इस नियम के तहत लगभग ₹${inr} तक की कटौती संभव है (सटीक राशि बीमा कंपनी तय करेगी)।`
        : lang === 'pa' ? `ਬਿੱਲ ਵਿੱਚ ਕਮਰੇ ਦਾ ਕਿਰਾਇਆ ਪਾਲਿਸੀ ਦੀ ਰੋਜ਼ਾਨਾ ਸੀਮਾ ਤੋਂ ਵੱਧ ਹੈ। ਇਸ ਨਿਯਮ ਅਧੀਨ ਲਗਭਗ ₹${inr} ਤੱਕ ਕਟੌਤੀ ਸੰਭਵ ਹੈ (ਸਹੀ ਰਕਮ ਬੀਮਾ ਕੰਪਨੀ ਤੈਅ ਕਰੇਗੀ)।`
        : lang === 'bn' ? `বিলে রুম ভাড়া পলিসির দৈনিক সীমার চেয়ে বেশি। এই নিয়মে প্রায় ₹${inr} পর্যন্ত কাটা হতে পারে (সঠিক পরিমাণ বীমা কোম্পানি নির্ধারণ করবে)।`
        : `The room rent in the bill exceeds the policy\u2019s daily limit. Under this rule, a deduction of roughly ₹${inr} is possible (the exact amount is decided by the insurer).`;
    } else if (roomFinding?.status === 'EVIDENCE_FOUND') {
      text =
        lang === 'hi' ? 'बिल में कमरे का किराया पॉलिसी की सीमा के भीतर पाया गया है। इस कारण से कोई कटौती अपेक्षित नहीं है।'
        : lang === 'pa' ? 'ਬਿੱਲ ਵਿੱਚ ਕਮਰੇ ਦਾ ਕਿਰਾਇਆ ਪਾਲਿਸੀ ਸੀਮਾ ਦੇ ਅੰਦਰ ਹੈ। ਇਸ ਕਾਰਨ ਕੋਈ ਕਟੌਤੀ ਉਮੀਦ ਨਹੀਂ।'
        : lang === 'bn' ? 'বিলে রুম ভাড়া পলিসির সীমার মধ্যে রয়েছে। এই কারণে কোনো কাটা প্রত্যাশিত নয়।'
        : 'The room rent in the bill was found to be within the policy limit. No deduction is expected for this reason.';
    } else {
      text =
        lang === 'hi' ? `पॉलिसी में दर्ज कमरे के किराए की शर्त यह है: “${limit || 'शर्त स्पष्ट नहीं है'}”। बिल में कमरे के किराए की पंक्ति स्पष्ट रूप से नहीं पढ़ी जा सकी, इसलिए अंतिम निष्कर्ष नहीं दिया जा सकता।`
        : lang === 'pa' ? `ਪਾਲਿਸੀ ਵਿੱਚ ਦਰਜ ਕਮਰੇ ਦੇ ਕਿਰਾਏ ਦੀ ਸ਼ਰਤ: “${limit || 'ਸ਼ਰਤ ਸਪੱਸ਼ਟ ਨਹੀਂ'}”। ਬਿੱਲ ਵਿੱਚੋਂ ਕਮਰੇ ਦੀ ਕਿਰਾਈ ਪੰਕਤੀ ਸਪੱਸ਼ਟ ਨਹੀਂ ਪੜ੍ਹੀ ਜਾ ਸਕੀ, ਇਸ ਲਈ ਅੰਤਿਮ ਸਿੱਟਾ ਨਹੀਂ ਦਿੱਤਾ ਜਾ ਸਕਦਾ।`
        : lang === 'bn' ? `পলিসিতে লেখা রুম ভাড়ার শর্ত: “${limit || 'শর্ত স্পষ্ট নয়'}”। বিলে রুম ভাড়ার লাইনটি স্পষ্টভাবে পড়া যায়নি, তাই চূড়ান্ত সিদ্ধান্ত দেওয়া সম্ভব নয়।`
        : `The room-rent clause recorded in your policy reads: \u201C${limit || 'clause not clearly extracted'}\u201D. The room-rent line in the bill could not be read clearly, so no final conclusion can be given.`;
    }

    const groundedSources: GroundedSource[] = [];
    if (limit) {
      groundedSources.push({
        documentName: policy.policyNumber ? `Policy #${policy.policyNumber}` : 'Policy Schedule',
        pageOrExcerpt: limit,
      });
    }
    if (roomFinding) {
      groundedSources.push({ documentName: roomFinding.documentName, pageOrExcerpt: roomFinding.pageOrExcerpt });
    }

    return { ...baseMsg(id, timestamp), text, groundedSources, suggestedQuestions: suggestions };
  }

  // 2. Date mismatch queries — grounded in the date-consistency finding.
  if (q.includes('date') || q.includes('mismatch') || q.includes('तारीख') || q.includes('ਮਿਤੀ') || q.includes('তারিখ')) {
    const dateFinding = findingByToken(findings, 'date-consistency');

    let text: string;
    if (dateFinding?.status === 'CONFLICT') {
      text =
        lang === 'hi' ? `आपके दस्तावेज़ों में तारीखों की विसंगति मिली है:\n\n${dateFinding.supportingEvidence}\n\nसलाह: ${dateFinding.recommendedAction}`
        : lang === 'pa' ? `ਤੁਹਾਡੇ ਦਸਤਾਵੇਜ਼ਾਂ ਵਿੱਚ ਮਿਤੀਆਂ ਦਾ ਅੰਤਰ ਮਿਲਿਆ ਹੈ:\n\n${dateFinding.supportingEvidence}\n\nਸਲਾਹ: ${dateFinding.recommendedAction}`
        : lang === 'bn' ? `আপনার নথিতে তারিখের অসঙ্গতি পাওয়া গেছে:\n\n${dateFinding.supportingEvidence}\n\nপরামর্শ: ${dateFinding.recommendedAction}`
        : `A date inconsistency was found across your documents:\n\n${dateFinding.supportingEvidence}\n\nRecommended action: ${dateFinding.recommendedAction}`;
    } else if (dateFinding) {
      text =
        lang === 'hi' ? `दस्तावेज़ों में दर्ज तारीखें संगत पाई गई हैं (${dateFinding.supportingEvidence})।`
        : lang === 'pa' ? `ਦਸਤਾਵੇਜ਼ਾਂ ਵਿੱਚ ਦਰਜ ਮਿਤੀਆਂ ਸੰਗਤ ਹਨ (${dateFinding.supportingEvidence})।`
        : lang === 'bn' ? `নথিতে লেখা তারিখগুলো সঙ্গতিপূর্ণ (${dateFinding.supportingEvidence})।`
        : `The dates recorded across your documents are consistent (${dateFinding.supportingEvidence}).`;
    } else {
      text =
        lang === 'hi' ? 'अभी तारीखों की तुलना के लिए पर्याप्त दस्तावेज़ नहीं हैं (डिस्चार्ज समरी और भुगतान रसीद दोनों जरूरी हैं)। कृपया ये अपलोड करें और इंजन दोबारा चलाएं।'
        : lang === 'pa' ? 'ਹਾਲੇ ਮਿਤੀਆਂ ਦੀ ਤੁਲਨਾ ਲਈ ਲੋੜੀਂਦੇ ਦਸਤਾਵੇਜ਼ ਨਹੀਂ (ਡਿਸਚਾਰਜ ਸਮਰੀ ਅਤੇ ਭੁਗਤਾਨ ਰਸੀਦ ਦੋਵੇਂ ਜ਼ਰੂਰੀ ਹਨ)। ਇਹ ਅਪਲੋਡ ਕਰੋ ਅਤੇ ਇੰਜਣ ਦੁਬਾਰਾ ਚਲਾਓ।'
        : lang === 'bn' ? 'তারিখ তুলনার জন্য প্রয়োজনীয় নথি এখনও নেই (ডিসচার্জ সামারি ও পেমেন্ট রসিদ দুটোই দরকার)। এগুলো আপলোড করে ইঞ্জিন আবার চালান।'
        : 'There are not enough documents yet to compare dates (both the discharge summary and the payment receipt are required). Please upload them and re-run the engine.';
    }

    return {
      ...baseMsg(id, timestamp),
      text,
      groundedSources: dateFinding ? [{ documentName: dateFinding.documentName, pageOrExcerpt: dateFinding.pageOrExcerpt }] : [],
      suggestedQuestions: suggestions,
    };
  }

  // 3. Missing documents queries — grounded in NOT_FOUND findings.
  if (q.includes('missing') || q.includes('not found') || q.includes('गायब') || q.includes('ਕਮੀ') || q.includes('অনুপস্থিত')) {
    const missing = findingsByStatus(findings, 'NOT_FOUND');

    let text: string;
    if (missing.length === 0) {
      text =
        lang === 'hi' ? 'इस समय किसी भी जांच में "नहीं मिला" चिह्नित दस्तावेज़ नहीं है। यह क्लेम की स्वीकृति की गारंटी नहीं है — बीमा कंपनी अपनी जांच करती है।'
        : lang === 'pa' ? 'ਇਸ ਸਮੇਂ ਕਿਸੇ ਵੀ ਜਾਂਚ ਵਿੱਚ "ਨਹੀਂ ਮਿਲਿਆ" ਨਿਸ਼ਾਨਬੱਧ ਦਸਤਾਵੇਜ਼ ਨਹੀਂ ਹੈ। ਇਹ ਕਲੇਮ ਮਨਜ਼ੂਰੀ ਦੀ ਗਰੰਟੀ ਨਹੀਂ — ਬੀਮਾ ਕੰਪਨੀ ਆਪਣੀ ਜਾਂਚ ਕਰਦੀ ਹੈ।'
        : lang === 'bn' ? 'এই মুহূর্তে কোনো যাচাইয়ে "পাওয়া যায়নি" চিহ্নিত নথি নেই। এটি দাবি অনুমোদনের নিশ্চয়তা নয় — বীমা কোম্পানি নিজেই যাচাই করে।'
        : 'No document is currently flagged as NOT FOUND in any check. This is not a guarantee of claim approval — the insurer performs its own assessment.';
    } else {
      const bullets = missing.map((m) => `• ${m.requirement} — ${m.recommendedAction}`).join('\n');
      text =
        lang === 'hi' ? `समीक्षा किए गए दस्तावेज़ों में ये बातें नहीं मिलीं:\n\n${bullets}`
        : lang === 'pa' ? `ਜਾਂਚੇ ਗਏ ਦਸਤਾਵੇਜ਼ਾਂ ਵਿੱਚ ਇਹ ਗੱਲਾਂ ਨਹੀਂ ਮਿਲੀਆਂ:\n\n${bullets}`
        : lang === 'bn' ? `পর্যালোচিত নথিতে এই বিষয়গুলো পাওয়া যায়নি:\n\n${bullets}`
        : `The following were NOT FOUND in the reviewed documents:\n\n${bullets}`;
    }

    return {
      ...baseMsg(id, timestamp),
      text,
      groundedSources: missing.map((m) => ({ documentName: m.documentName, pageOrExcerpt: m.pageOrExcerpt })),
      suggestedQuestions: suggestions,
    };
  }

  // 4. Ambulance coverage queries — grounded in the ambulance finding / policy clause.
  if (q.includes('ambulance') || q.includes('एम्बुलेंस') || q.includes('ਐਂਬੂਲੈਂਸ') || q.includes('অ্যাম্বুলেন্স')) {
    const ambFinding = findingByToken(findings, 'ambulance');
    const clause = policy.ambulanceCover || (ambFinding?.policyCondition ?? '');

    let text: string;
    if (!clause && !ambFinding) {
      text =
        lang === 'hi' ? 'आपकी पॉलिसी में एम्बुलेंस कवरेज की शर्त नहीं मिली। कृपया पॉलिसी का लाभ-अनुसूची पेज दोबारा अपलोड करें ताकि मैं यह जांच सकूँ।'
        : lang === 'pa' ? 'ਤੁਹਾਡੀ ਪਾਲਿਸੀ ਵਿੱਚ ਐਂਬੂਲੈਂਸ ਕਵਰੇਜ ਦੀ ਸ਼ਰਤ ਨਹੀਂ ਮਿਲੀ। ਪਾਲਿਸੀ ਦਾ ਲਾਭ-ਸੂਚੀ ਪੰਨਾ ਦੁਬਾਰਾ ਅਪਲੋਡ ਕਰੋ ਤਾਂ ਜੋ ਮੈਂ ਇਹ ਜਾਂਚ ਸਕਾਂ।'
        : lang === 'bn' ? 'আপনার পলিসিতে অ্যাম্বুলেন্স কভারেজের শর্ত পাওয়া যায়নি। পলিসির সুবিধা-তালিকার পৃষ্ঠা আবার আপলোড করুন যাতে আমি এটি যাচাই করতে পারি।'
        : 'No ambulance-cover clause was found in your policy. Please re-upload the benefit-schedule page of the policy so I can verify this.';
    } else if (ambFinding?.status === 'CONFLICT' && ambFinding.differenceAmount) {
      const inr = ambFinding.differenceAmount.toLocaleString('en-IN');
      text =
        lang === 'hi' ? `पॉलिसी अनुसार एम्बुलेंस खर्च सीमित है, और बिल में यह सीमा से ₹${inr} अधिक है। बीमा कंपनी सीमा तक ही भुगतान कर सकती है।`
        : lang === 'pa' ? `ਪਾਲਿਸੀ ਅਨੁਸਾਰ ਐਂਬੂਲੈਂਸ ਖਰਚ ਸੀਮਿਤ ਹੈ, ਅਤੇ ਬਿੱਲ ਵਿੱਚ ਇਹ ਸੀਮਾ ਤੋਂ ₹${inr} ਵੱਧ ਹੈ। ਬੀਮਾ ਕੰਪਨੀ ਸੀਮਾ ਤੱਕ ਹੀ ਭੁਗਤਾਨ ਕਰ ਸਕਦੀ ਹੈ।`
        : lang === 'bn' ? `পলিসি অনুযায়ী অ্যাম্বুলেন্স খরচ সীমিত, এবং বিলে এটি সীমার চেয়ে ₹${inr} বেশি। বীমা কোম্পানি সীমা পর্যন্তই পরিশোধ করতে পারে।`
        : `Per your policy, ambulance expenses are capped, and the bill exceeds that cap by ₹${inr}. The insurer may only pay up to the cap.`;
    } else {
      text =
        lang === 'hi' ? `पॉलिसी में दर्ज एम्बुलेंस शर्त: “${clause}”। बिल में इस शर्त के विरुद्ध कोई विसंगति नहीं पाई गई।`
        : lang === 'pa' ? `ਪਾਲਿਸੀ ਵਿੱਚ ਦਰਜ ਐਂਬੂਲੈਂਸ ਸ਼ਰਤ: “${clause}”। ਬਿੱਲ ਵਿੱਚ ਇਸ ਸ਼ਰਤ ਦੇ ਉਲਟ ਕੋਈ ਅੰਤਰ ਨਹੀਂ ਮਿਲਿਆ।`
        : lang === 'bn' ? `পলিসিতে লেখা অ্যাম্বুলেন্স শর্ত: “${clause}”। বিলে এই শর্তের বিরুদ্ধে কোনো অসঙ্গতি পাওয়া যায়নি।`
        : `The ambulance clause recorded in your policy: \u201C${clause}\u201D. No violation of this clause was found in the bill.`;
    }

    const groundedSources: GroundedSource[] = [];
    if (clause) {
      groundedSources.push({
        documentName: policy.policyNumber ? `Policy #${policy.policyNumber}` : 'Policy Terms',
        pageOrExcerpt: clause,
      });
    }
    if (ambFinding) {
      groundedSources.push({ documentName: ambFinding.documentName, pageOrExcerpt: ambFinding.pageOrExcerpt });
    }

    return { ...baseMsg(id, timestamp), text, groundedSources, suggestedQuestions: suggestions };
  }

  // 5. "What should I ask the hospital / what next" — grounded in UNCLEAR + CONFLICT + NOT_FOUND actions.
  if (q.includes('hospital') || q.includes('desk') || q.includes('ask') || q.includes('अस्पताल') || q.includes('ਹਸਪਤਾਲ') || q.includes('কাউন্টার')) {
    const actionable = findings.filter(
      (f) => f.status === 'UNCLEAR' || f.status === 'CONFLICT' || f.status === 'NOT_FOUND'
    );

    let text: string;
    if (actionable.length === 0) {
      text =
        lang === 'hi' ? `अभी किसी जांच में कोई अस्पष्ट या विसंगत बात चिन्हित नहीं है। सामान्य सावधानी के तौर पर: डिस्चार्ज समरी पर मुहर/हस्ताक्षर, पूरा बिल और सभी भुगतान रसीदें संभाल कर रखें। (${documents.length} दस्तावेज़ समीक्षित)`
        : lang === 'pa' ? `ਹਾਲੇ ਕਿਸੇ ਜਾਂਚ ਵਿੱਚ ਕੋਈ ਅਸਪਸ਼ਟ ਜਾਂ ਅਸੰਗਤ ਗੱਲ ਨਿਸ਼ਾਨਬੱਧ ਨਹੀਂ। ਆਮ ਸਾਵਧਾਨੀ ਵਜੋਂ: ਡਿਸਚਾਰਜ ਸਮਰੀ 'ਤੇ ਮੋਹਰ/ਦਸਤਖ਼ਤ, ਪੂਰਾ ਬਿੱਲ ਅਤੇ ਸਾਰੀਆਂ ਰਸੀਦਾਂ ਸੰਭਾਲ ਕੇ ਰੱਖੋ। (${documents.length} ਦਸਤਾਵੇਜ਼ ਸਮੀਖਿਤ)`
        : lang === 'bn' ? `এখনও কোনো যাচাইয়ে অস্পষ্ট বা অসঙ্গত বিষয় চিহ্নিত হয়নি। সাধারণ সতর্কতা হিসেবে: ডিসচার্জ সামারিতে সিল/স্বাক্ষর, সম্পূর্ণ বিল ও সব রসিদ সংরক্ষণ করুন। (${documents.length} নথি পর্যালোচিত)`
        : `No unclear or inconsistent item is currently flagged in any check. As general care: keep the stamped/signed discharge summary, the full itemized bill, and every payment receipt safe. (${documents.length} document(s) reviewed)`;
    } else {
      const bullets = actionable
        .slice(0, 6)
        .map((f) => `• ${f.requirement}: ${f.recommendedAction}`)
        .join('\n');
      text =
        lang === 'hi' ? `अस्पताल/बीमा डेस्क से आगे बढ़ने से पहले ये कदम उठाएं:\n\n${bullets}`
        : lang === 'pa' ? `ਹਸਪਤਾਲ/ਬੀਮਾ ਡੈਸਕ ਕੋਲ ਜਾਣ ਤੋਂ ਪਹਿਲਾਂ ਇਹ ਕਦਮ ਚੁੱਕੋ:\n\n${bullets}`
        : lang === 'bn' ? `হাসপাতাল/বীমা ডেস্কে যাওয়ার আগে এই পদক্ষেপগুলো নিন:\n\n${bullets}`
        : `Before going to the hospital or insurer desk, take these steps:\n\n${bullets}`;
    }

    return {
      ...baseMsg(id, timestamp),
      text,
      groundedSources: actionable.slice(0, 4).map((f) => ({ documentName: f.documentName, pageOrExcerpt: f.pageOrExcerpt })),
      suggestedQuestions: suggestions,
    };
  }

  // 6. Generic fallback — honestly state what cannot be verified.
  const fallbackText =
    lang === 'hi'
      ? 'यह प्रश्न आपकी अपलोड की गई पॉलिसी या मेडिकल फाइलों में स्पष्ट रूप से दर्ज नहीं है। मैं केवल आपके दस्तावेज़ों से निकाली गई जानकारी के आधार पर ही उत्तर देता हूँ। कृपया अपनी बीमा कंपनी के हेल्पलाइन या अस्पताल के बीमा काउंटर से सीधे पुष्टि करें।'
      : lang === 'pa'
      ? 'ਇਹ ਜਾਣਕਾਰੀ ਤੁਹਾਡੀ ਅਪਲੋਡ ਕੀਤੀ ਪਾਲਿਸੀ ਜਾਂ ਮੈਡੀਕਲ ਫਾਈਲਾਂ ਵਿੱਚ ਸਪੱਸ਼ਟ ਰੂਪ ਵਿੱਚ ਦਰਜ ਨਹੀਂ ਹੈ। ਮੈਂ ਸਿਰਫ਼ ਤੁਹਾਡੇ ਦਸਤਾਵੇਜ਼ਾਂ ਤੋਂ ਕੱਢੀ ਜਾਣਕਾਰੀ ਦੇ ਆਧਾਰ ਤੇ ਹੀ ਜਵਾਬ ਦਿੰਦਾ ਹਾਂ। ਆਪਣੀ ਬੀਮਾ ਕੰਪਨੀ ਦੀ ਹੈਲਪਲਾਈਨ ਜਾਂ ਹਸਪਤਾਲ ਦੇ ਬੀਮਾ ਕਾਊਂਟਰ ਤੋਂ ਸਿੱਧੀ ਪੁਸ਼ਟੀ ਕਰੋ।'
      : lang === 'bn'
      ? 'এই প্রশ্নের উত্তর আপনার আপলোড করা পলিসি বা মেডিকেল নথিতে স্পষ্টভাবে পাওয়া যায়নি। আমি শুধুমাত্র আপনার নথি থেকে নিষ্কাশিত তথ্যের ভিত্তিতে উত্তর দিই। অনুগ্রহ করে বীমা কোম্পানির হেল্পলাইন বা হাসপাতালের বীমা কাউন্টার থেকে সরাসরি নিশ্চিত হোন।'
      : 'This specific query cannot be verified from your uploaded policy schedule or reviewed medical records. I only answer from information extracted out of your documents. Please confirm directly with your insurer\u2019s helpline or the hospital insurance counter.';

  return { ...baseMsg(id, timestamp), text: fallbackText, suggestedQuestions: suggestions };
}
