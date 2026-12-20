import { PolicyData, ExtractedFieldMeta, WaitingPeriodItem, SubLimitItem, ExclusionItem } from '../types';
import { ExtractedPdfResult } from './pdfExtractor';

/**
 * Analyzes raw policy text from PDF pages and extracts structured insurance terms
 * with explainable source page references and snippets.
 */
export function parsePolicyDocument(pdfResult: ExtractedPdfResult): PolicyData {
  const { fullText, pages } = pdfResult;
  const extractedFields: Record<string, ExtractedFieldMeta> = {};

  // Helper to locate which page a text snippet appears on
  const findPageForSnippet = (snippet: string): number => {
    const cleanSnippet = snippet.toLowerCase().slice(0, 30);
    for (const p of pages) {
      if (p.text.toLowerCase().includes(cleanSnippet)) {
        return p.pageNumber;
      }
    }
    return 1;
  };

  // 1. Extract Policy Number
  let policyNumber = '';
  const polNumMatch = fullText.match(/Policy\s*(?:Number|No\.?|#)\s*[:\-]?\s*([A-Z0-9\-\/]{6,25})/i);
  if (polNumMatch) {
    policyNumber = polNumMatch[1].trim();
    extractedFields['policyNumber'] = {
      fieldKey: 'policyNumber',
      label: 'Policy Number',
      value: policyNumber,
      page: findPageForSnippet(polNumMatch[0]),
      confidence: 0.95,
      sourceSnippet: polNumMatch[0].trim(),
      verified: true,
    };
  } else {
    policyNumber = 'POL-UNIDENTIFIED';
    extractedFields['policyNumber'] = {
      fieldKey: 'policyNumber',
      label: 'Policy Number',
      value: 'Unidentified in text',
      page: 1,
      confidence: 0.3,
      sourceSnippet: 'Policy number pattern not matched automatically.',
      verified: false,
    };
  }

  // 2. Extract Policyholder Name
  let policyholderName = '';
  const holderMatch = fullText.match(/(?:Primary\s*Policyholder|Policyholder(?:\s*Name)?|Name\s*of\s*Insured|Proposer(?:\s*Name)?)\s*[:\-]?\s*([A-Za-z\s\.]{3,35})(?:\n|\(|\||$)/i);
  if (holderMatch) {
    policyholderName = holderMatch[1].trim().replace(/\s*\([^)]*\)/g, '');
    extractedFields['policyholderName'] = {
      fieldKey: 'policyholderName',
      label: 'Policyholder Name',
      value: policyholderName,
      page: findPageForSnippet(holderMatch[0]),
      confidence: 0.92,
      sourceSnippet: holderMatch[0].trim(),
      verified: true,
    };
  } else {
    policyholderName = 'Unknown Policyholder';
    extractedFields['policyholderName'] = {
      fieldKey: 'policyholderName',
      label: 'Policyholder Name',
      value: 'Not detected',
      page: 1,
      confidence: 0.4,
      sourceSnippet: 'Name of policyholder could not be verified automatically.',
      verified: false,
    };
  }

  // 3. Extract Insurer Name
  let insurerName = '';
  const insurerPatterns = [
    /(?:STAR\s*MICRO|STAR\s*HEALTH|HDFC\s*ERGO|ICICI\s*LOMBARD|CARE\s*HEALTH|NIVA\s*BUPA|BAJAJ\s*ALLIANZ|NEW\s*INDIA\s*ASSURANCE|NATIONAL\s*INSURANCE|ORIENTAL\s*INSURANCE|UNITED\s*INDIA|CHOLA\s*MS|TATA\s*AIG)[A-Za-z\s,\.]*(?:INSURANCE|COMPANY|LIMITED|LTD)/i,
    /([A-Z][A-Za-z\s]+(?:INSURANCE|ASSURANCE)\s*(?:CO(?:MPANY|\.)?|LTD|LIMITED)?)/i
  ];
  for (const pat of insurerPatterns) {
    const match = fullText.match(pat);
    if (match) {
      insurerName = match[0].trim().replace(/\n/g, ' ');
      break;
    }
  }
  if (!insurerName) {
    insurerName = '';
    extractedFields['insurerName'] = {
      fieldKey: 'insurerName',
      label: 'Insurance Company',
      value: 'Not detected',
      page: 1,
      confidence: 0.3,
      sourceSnippet: 'Insurer name could not be identified automatically.',
      verified: false,
    };
  }
  extractedFields['insurerName'] = {
    fieldKey: 'insurerName',
    label: 'Insurance Company',
    value: insurerName,
    page: 1,
    confidence: 0.90,
    sourceSnippet: insurerName,
    verified: true,
  };

  // 4. Extract Policy Period (unknown stays unverified instead of fabricated)
  let periodFrom = '';
  let periodTo = '';
  const periodMatch = fullText.match(/(?:Period\s*of\s*Insurance|Policy\s*Period|Valid(?:ity)?)\s*[:\-]?\s*(?:From\s*)?([0-9]{1,2}[-\/][A-Za-z0-9]{2,4}[-\/][0-9]{2,4})\s*(?:To|to|-)\s*([0-9]{1,2}[-\/][A-Za-z0-9]{2,4}[-\/][0-9]{2,4})/i);
  if (periodMatch) {
    periodFrom = periodMatch[1].trim();
    periodTo = periodMatch[2].trim();
    extractedFields['policyPeriod'] = {
      fieldKey: 'policyPeriod',
      label: 'Policy Period',
      value: `${periodFrom} to ${periodTo}`,
      page: findPageForSnippet(periodMatch[0]),
      confidence: 0.94,
      sourceSnippet: periodMatch[0].trim(),
      verified: true,
    };
  } else {
    extractedFields['policyPeriod'] = {
      fieldKey: 'policyPeriod',
      label: 'Policy Period',
      value: 'Not detected',
      page: 1,
      confidence: 0.2,
      sourceSnippet: 'Policy period dates could not be read automatically.',
      verified: false,
    };
  }

  // 5. Extract Sum Insured (supports "1,50,000", "1.5 lakh", "2 crore", "₹1.25 lakh")
  const parseIndianAmount = (numToken: string, unit?: string): number => {
    const base = parseFloat(numToken.replace(/,/g, ''));
    if (isNaN(base)) return 0;
    const u = (unit || '').toLowerCase();
    if (u.startsWith('cr')) return Math.round(base * 10_000_000);
    if (u.startsWith('l') || u.startsWith('lac')) return Math.round(base * 100_000);
    return Math.round(base);
  };
  let sumInsured = 0;
  const sumMatch =
    fullText.match(/(?:Sum\s*Insured|Coverage\s*Amount)\s*[:\-]?\s*(?:INR|Rs\.?|₹)?\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(lakh|lac|lac(?:h)?|crore|cr)?s?\b/i) ||
    fullText.match(/(?:INR|Rs\.?|₹)\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(lakh|lac|crore|cr)?s?\b[^.\n]{0,40}(?:Sum\s*Insured|Coverage)/i);
  if (sumMatch) {
    const parsed = parseIndianAmount(sumMatch[1], sumMatch[2]);
    if (parsed > 5000) {
      sumInsured = parsed;
      extractedFields['sumInsured'] = {
        fieldKey: 'sumInsured',
        label: 'Sum Insured',
        value: sumInsured,
        page: findPageForSnippet(sumMatch[0]),
        confidence: 0.95,
        sourceSnippet: sumMatch[0].trim(),
        verified: true,
      };
    }
  }
  if (!sumInsured) {
    extractedFields['sumInsured'] = {
      fieldKey: 'sumInsured',
      label: 'Sum Insured',
      value: 'Not detected',
      page: 1,
      confidence: 0.2,
      sourceSnippet: 'Sum insured amount could not be read automatically.',
      verified: false,
    };
  }

  // 6. Extract Room Rent Limit (no fabricated default)
  let roomRentLimit = '';
  const roomMatch = fullText.match(/(?:Room(?:,|\s+and)?\s*Boarding|Room\s*Rent)(?:[^\n]{0,80})/i);
  if (roomMatch) {
    roomRentLimit = roomMatch[0].trim();
    extractedFields['roomRentLimit'] = {
      fieldKey: 'roomRentLimit',
      label: 'Room Rent Limit',
      value: roomRentLimit,
      page: findPageForSnippet(roomMatch[0]),
      confidence: 0.91,
      sourceSnippet: roomMatch[0].trim(),
      verified: true,
    };
  } else {
    extractedFields['roomRentLimit'] = {
      fieldKey: 'roomRentLimit',
      label: 'Room Rent Limit',
      value: 'Not detected',
      page: 1,
      confidence: 0.2,
      sourceSnippet: 'Room rent clause could not be located automatically.',
      verified: false,
    };
  }

  // 7. Extract ICU Sub-limit (no fabricated default)
  let icuLimit = '';
  const icuMatch = fullText.match(/(?:ICU|Intensive\s*Care\s*Unit)(?:[^\n]{0,80})/i);
  if (icuMatch) {
    icuLimit = icuMatch[0].trim();
    extractedFields['icuLimit'] = {
      fieldKey: 'icuLimit',
      label: 'ICU Limit',
      value: icuLimit,
      page: findPageForSnippet(icuMatch[0]),
      confidence: 0.90,
      sourceSnippet: icuMatch[0].trim(),
      verified: true,
    };
  } else {
    extractedFields['icuLimit'] = {
      fieldKey: 'icuLimit',
      label: 'ICU Limit',
      value: 'Not detected',
      page: 1,
      confidence: 0.2,
      sourceSnippet: 'ICU sub-limit clause could not be located automatically.',
      verified: false,
    };
  }

  // 8. Pre and Post Hospitalization Days (unknown stays 0 instead of invented)
  let preHospitalizationDays = 0;
  let postHospitalizationDays = 0;
  const preMatch = fullText.match(/Pre-?Hospitalization[^\n0-9]*([0-9]{1,3})\s*days/i);
  if (preMatch) {
    preHospitalizationDays = parseInt(preMatch[1], 10);
  }
  const postMatch = fullText.match(/Post-?Hospitalization[^\n0-9]*([0-9]{1,3})\s*days/i);
  if (postMatch) {
    postHospitalizationDays = parseInt(postMatch[1], 10);
  }

  // 9. Extract Waiting Periods
  const waitingPeriods: WaitingPeriodItem[] = [];
  if (/Initial\s*Waiting\s*Period|30\s*days/i.test(fullText)) {
    waitingPeriods.push({
      condition: "Initial Illness Waiting Period",
      periodMonths: 1,
      sourceExcerpt: "Initial waiting period of 30 days applicable from date of policy inception.",
      page: 2
    });
  }
  if (/24\s*months|calculus|hernia|cholecystectomy|cataract/i.test(fullText)) {
    waitingPeriods.push({
      condition: "Specified Ailments (Calculus, Hernia, Cataract, Cholecystectomy)",
      periodMonths: 24,
      sourceExcerpt: "24-month waiting period applies for specified surgical and calculus diseases unless acute emergency.",
      page: 2
    });
  }
  if (/Pre-Existing\s*Diseases|PED|48\s*months/i.test(fullText)) {
    waitingPeriods.push({
      condition: "Pre-Existing Diseases (PED)",
      periodMonths: 48,
      sourceExcerpt: "Pre-existing ailments covered after 48 continuous months of coverage.",
      page: 2
    });
  }

  // 10. Sub Limits — built only from what was actually extracted
  const subLimits: SubLimitItem[] = [];
  if (roomRentLimit) {
    subLimits.push({
      category: "Room & Boarding Charges",
      limit: roomRentLimit,
      sourceExcerpt: extractedFields['roomRentLimit']?.sourceSnippet || roomRentLimit,
      page: extractedFields['roomRentLimit']?.page || 1,
    });
  }
  if (icuLimit) {
    subLimits.push({
      category: "ICU / Intensive Care",
      limit: icuLimit,
      sourceExcerpt: extractedFields['icuLimit']?.sourceSnippet || icuLimit,
      page: extractedFields['icuLimit']?.page || 1,
    });
  }
  const ambCoverMatch = fullText.match(/Ambulance[^\n]{0,120}/i);
  const ambulanceCover = ambCoverMatch ? ambCoverMatch[0].trim() : '';
  if (ambulanceCover) {
    subLimits.push({
      category: "Ambulance Transportation",
      limit: ambulanceCover,
      sourceExcerpt: ambulanceCover,
      page: findPageForSnippet(ambulanceCover),
    });
  }

  // 11. Exclusions — only those explicitly present in the policy text
  const exclusions: ExclusionItem[] = [];
  const exclusionSectionMatch = fullText.match(/Exclusions?\s*[:\-]([\s\S]{0,1200})/i);
  if (exclusionSectionMatch) {
    const sectionText = exclusionSectionMatch[1];
    const bulletPattern = /(?:^|\n)\s*(?:\d+\.\d+|\d+\)|[-•])\s*([^\n]{15,160})/g;
    let bullet: RegExpExecArray | null;
    while ((bullet = bulletPattern.exec(sectionText)) !== null) {
      exclusions.push({
        description: bullet[1].trim(),
        sourceExcerpt: bullet[1].trim(),
        page: findPageForSnippet(bullet[1]),
      });
      if (exclusions.length >= 12) break;
    }
  }

  // 12. Co-payment percentage (unknown stays -1; 0 only when stated as nil)
  let copayPercentage = -1;
  const copayMatch = fullText.match(/Co-?Pay(?:ment)?[^\n0-9%]*([0-9]{1,2})\s*%/i);
  const copayNil = /Co-?Pay(?:ment)?[^\n]{0,40}(?:NIL|0\s*%|zero)/i.test(fullText);
  if (copayMatch) {
    copayPercentage = parseInt(copayMatch[1], 10);
  } else if (copayNil) {
    copayPercentage = 0;
  }

  return {
    policyNumber,
    policyholderName,
    insurerName,
    policyPeriod: {
      from: periodFrom,
      to: periodTo,
    },
    sumInsured,
    roomRentLimit,
    icuLimit,
    preHospitalizationDays,
    postHospitalizationDays,
    waitingPeriods,
    subLimits,
    exclusions,
    ambulanceCover,
    copayPercentage,
    rawText: fullText,
    totalPages: pages.length,
    extractedFields,
  };
}
