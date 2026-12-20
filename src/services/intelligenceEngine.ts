import { PolicyData, MedicalDocument, IntelligenceFinding, ClaimReadinessSummary, EngineStatus } from '../types';
import { summarizePolicyCondition, explainUnclearEntry, AIExplanationResult } from './llmService';

/**
 * Human-readable description of the room-rent rule used in findings.
 */
function roomRentLimitText(policy: PolicyData): string {
  return policy.roomRentLimit
    ? `Room rent limit as per policy: ${policy.roomRentLimit}`
    : 'Room rent limit clause as stated in the policy schedule.';
}

/**
 * Parses common Indian date formats into a comparable timestamp, or null.
 * Supports: 15-Oct-2024, 15/10/2024, 15-10-2024, 2024-10-15.
 */
function parseFlexibleDate(raw: string): number | null {
  const s = raw.trim();
  const monthNames: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  };
  let m = s.match(/^(\d{1,2})[-\/]([A-Za-z]{3,4})[-\/](\d{2,4})$/);
  if (m) {
    const mon = monthNames[m[2].slice(0, 3).toLowerCase()];
    if (mon === undefined) return null;
    const year = m[3].length === 2 ? 2000 + parseInt(m[3], 10) : parseInt(m[3], 10);
    return new Date(year, mon, parseInt(m[1], 10)).getTime();
  }
  m = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{2,4})$/);
  if (m) {
    const year = m[3].length === 2 ? 2000 + parseInt(m[3], 10) : parseInt(m[3], 10);
    return new Date(year, parseInt(m[2], 10) - 1, parseInt(m[1], 10)).getTime();
  }
  m = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/);
  if (m) {
    return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10)).getTime();
  }
  return null;
}

/**
 * The Evidence-to-Policy Intelligence Engine
 * Cross-checks extracted policy clauses against uploaded medical documents.
 * Generates transparent, source-referenced, explainable findings.
 */
export function runIntelligenceEngine(
  policy: PolicyData,
  documents: MedicalDocument[]
): ClaimReadinessSummary {
  const findings: IntelligenceFinding[] = [];
  const nextSteps: string[] = [];

  // Helper documents by classification
  const dischargeDocs = documents.filter(d => d.classifiedType === 'DISCHARGE_SUMMARY');
  const billDocs = documents.filter(d => d.classifiedType === 'HOSPITAL_BILL');
  const receiptDocs = documents.filter(d => d.classifiedType === 'PAYMENT_RECEIPT');
  const rxDocs = documents.filter(d => d.classifiedType === 'PRESCRIPTION');
  const labDocs = documents.filter(d => d.classifiedType === 'DIAGNOSTIC_REPORT');

  // Primary documents
  const primaryDischarge = dischargeDocs[0];
  const primaryBill = billDocs[0];
  const primaryReceipt = receiptDocs[0];
  const primaryRx = rxDocs[0];

  const patientName = primaryDischarge?.patientName || primaryBill?.patientName || 'Insured Dependent';
  const hospitalName = primaryDischarge?.hospitalName || primaryBill?.hospitalName || 'Network / Treating Hospital';

  // -------------------------------------------------------------
  // Finding 1: Patient & Policyholder Identity Verification
  // -------------------------------------------------------------
  if (primaryDischarge && primaryDischarge.patientName) {
    const pName = primaryDischarge.patientName.toLowerCase();
    const holder = policy.policyholderName.toLowerCase();
    const policyRaw = policy.rawText.toLowerCase();

    const isMatch = policyRaw.includes(pName) || pName.includes(holder) || holder.includes(pName);

    if (isMatch) {
      findings.push({
        id: 'find-identity',
        category: 'IDENTITY',
        requirement: 'Patient & Policyholder Identity Verification',
        policyCondition: 'Claimant must be an active insured beneficiary listed in the policy schedule.',
        supportingEvidence: `Discharge summary records patient as '${primaryDischarge.patientName}'. Policy schedule records primary policyholder '${policy.policyholderName}' and family members.`,
        documentName: primaryDischarge.fileName,
        pageOrExcerpt: primaryDischarge.sourceExcerpts['patientName']?.textSnippet || `Patient Name: ${primaryDischarge.patientName}`,
        status: 'EVIDENCE_FOUND',
        explanation: 'Patient name matches the insured records in the uploaded policy schedule.',
        recommendedAction: 'Attach identity proof (Aadhaar / Voter ID of patient and policyholder) for TPA verification.',
        severity: 'success',
      });
    } else {
      findings.push({
        id: 'find-identity',
        category: 'IDENTITY',
        requirement: 'Patient & Policyholder Identity Verification',
        policyCondition: 'Claimant must be an active insured beneficiary listed in the policy schedule.',
        supportingEvidence: `Patient on discharge summary is '${primaryDischarge.patientName}', but policyholder is listed as '${policy.policyholderName}'.`,
        documentName: primaryDischarge.fileName,
        pageOrExcerpt: primaryDischarge.sourceExcerpts['patientName']?.textSnippet || primaryDischarge.patientName,
        status: 'UNCLEAR',
        explanation: 'Patient name does not immediately match the primary policyholder. Ensure dependent/family relationship documentation is attached.',
        recommendedAction: 'Attach proof of relationship (e.g. Ration Card, Birth Certificate, or Endorsement Schedule showing dependent coverage).',
        severity: 'warning',
      });
      nextSteps.push(`Verify relationship proof for patient ${primaryDischarge.patientName} under policyholder ${policy.policyholderName}.`);
    }
  } else {
    findings.push({
      id: 'find-identity',
      category: 'IDENTITY',
      requirement: 'Patient & Policyholder Identity Verification',
      policyCondition: 'Claimant must be verified against policy records.',
      supportingEvidence: 'No readable patient name found in reviewed documents.',
      documentName: documents.length > 0 ? documents[0].fileName : 'None',
      pageOrExcerpt: 'Patient name field could not be extracted.',
      status: 'NOT_FOUND',
      explanation: 'Discharge summary with clear patient name was not found.',
      recommendedAction: 'Upload a certified discharge summary with patient full name and age clearly visible.',
      severity: 'danger',
    });
    nextSteps.push('Upload a certified discharge summary with legible patient name.');
  }

  // -------------------------------------------------------------
  // Finding 2: Inpatient Stay / Hospitalization Minimum Duration
  // -------------------------------------------------------------
  if (primaryDischarge && primaryDischarge.admissionDate && primaryDischarge.dischargeDate) {
    findings.push({
      id: 'find-hosp-duration',
      category: 'HOSPITALIZATION',
      requirement: 'Inpatient Hospitalization Duration',
      policyCondition: 'Policy requires in-patient hospitalization with bedside care, or an approved daycare surgery list.',
      supportingEvidence: `Admission Date: ${primaryDischarge.admissionDate} | Discharge Date: ${primaryDischarge.dischargeDate}.`,
      documentName: primaryDischarge.fileName,
      pageOrExcerpt: `${primaryDischarge.sourceExcerpts['admissionDate']?.textSnippet || primaryDischarge.admissionDate} to ${primaryDischarge.sourceExcerpts['dischargeDate']?.textSnippet || primaryDischarge.dischargeDate}`,
      status: 'EVIDENCE_FOUND',
      explanation: 'Inpatient admission and discharge timestamps verified from discharge summary.',
      recommendedAction: 'Ensure hospital stamp and doctor signature are clear on the discharge summary.',
      severity: 'success',
    });
  } else {
    findings.push({
      id: 'find-hosp-duration',
      category: 'HOSPITALIZATION',
      requirement: 'Inpatient Hospitalization Duration',
      policyCondition: 'Admission and discharge dates must be proven by hospital records.',
      supportingEvidence: 'Admission or discharge dates could not be verified from documents.',
      documentName: primaryDischarge?.fileName || 'Medical Records',
      pageOrExcerpt: 'Admission / Discharge timestamps missing.',
      status: 'NOT_FOUND',
      explanation: 'Could not extract valid admission and discharge dates.',
      recommendedAction: 'Provide an inpatient discharge card clearly stating admission date and discharge date.',
      severity: 'danger',
    });
    nextSteps.push('Ensure admission and discharge dates are legibly printed on the discharge summary.');
  }

  // -------------------------------------------------------------
  // Finding 3: Financial Reconciliation (Hospital Bill vs Payments)
  // -------------------------------------------------------------
  const totalBilled = billDocs.reduce((acc, b) => acc + (b.billAmount || 0), 0);
  const totalPaid = receiptDocs.reduce((acc, r) => acc + (r.paymentAmount || 0), 0);

  if (totalBilled > 0 && totalPaid > 0) {
    if (totalPaid >= totalBilled) {
      findings.push({
        id: 'find-fin-reconcile',
        category: 'FINANCIAL',
        requirement: 'Hospital Bill & Payment Proof Alignment',
        policyCondition: 'Total reimbursement claim must be backed by original tax invoice and stamped payment receipts.',
        supportingEvidence: `Itemized Hospital Bill totals INR ${totalBilled.toLocaleString('en-IN')}. Payment Receipts total INR ${totalPaid.toLocaleString('en-IN')}.`,
        documentName: `${primaryBill.fileName} & ${primaryReceipt.fileName}`,
        pageOrExcerpt: `Billed: INR ${totalBilled.toLocaleString('en-IN')} | Paid: INR ${totalPaid.toLocaleString('en-IN')}`,
        status: 'EVIDENCE_FOUND',
        explanation: 'All billed amounts are supported by matching payment receipts.',
        recommendedAction: 'Include both online UPI / bank transaction reference numbers and hospital stamped receipts.',
        severity: 'success',
      });
    } else {
      const unpaid = totalBilled - totalPaid;
      findings.push({
        id: 'find-fin-reconcile',
        category: 'FINANCIAL',
        requirement: 'Hospital Bill & Payment Proof Alignment',
        policyCondition: 'All claimed hospital expenses must be backed by full payment receipts.',
        supportingEvidence: `Itemized Bill totals INR ${totalBilled.toLocaleString('en-IN')}, but payment receipts only total INR ${totalPaid.toLocaleString('en-IN')}.`,
        documentName: `${primaryBill.fileName} & ${primaryReceipt.fileName}`,
        pageOrExcerpt: `Difference: INR ${unpaid.toLocaleString('en-IN')} unverified`,
        status: 'CONFLICT',
        explanation: `Payment receipts fall short of the final hospital invoice by INR ${unpaid.toLocaleString('en-IN')}. TPA will deduct unpaid balance.`,
        recommendedAction: `Collect final balance settlement receipt of INR ${unpaid.toLocaleString('en-IN')} from the hospital billing counter.`,
        differenceAmount: unpaid,
        severity: 'warning',
      });
      nextSteps.push(`Collect missing payment receipt of INR ${unpaid.toLocaleString('en-IN')} from hospital cashier.`);
    }
  } else if (totalBilled > 0 && totalPaid === 0) {
    findings.push({
      id: 'find-fin-reconcile',
      category: 'FINANCIAL',
      requirement: 'Hospital Bill & Payment Proof Alignment',
      policyCondition: 'Reimbursement requires proof of out-of-pocket payment.',
      supportingEvidence: `Hospital invoice shows INR ${totalBilled.toLocaleString('en-IN')}, but no payment receipts were uploaded.`,
      documentName: primaryBill.fileName,
      pageOrExcerpt: `Billed: INR ${totalBilled.toLocaleString('en-IN')} | Receipts: None uploaded`,
      status: 'NOT_FOUND',
      explanation: 'Payment receipts / bank clearance slips were not found among reviewed documents.',
      recommendedAction: 'Upload advance receipts and final bill settlement receipt with hospital seal.',
      severity: 'danger',
    });
    nextSteps.push('Upload stamped payment receipts matching the final hospital bill.');
  }

  // -------------------------------------------------------------
  // Finding 4: Room Rent Capping & Sub-limit Verification
  // -------------------------------------------------------------
  if (primaryBill) {
    const rawBill = primaryBill.rawText;
    const roomRentMatch = rawBill.match(/Room(?:\s*&|\s*and)?\s*Nursing[^\n0-9]*([0-9]{1,2})\s*Days?\s*@\s*(?:INR|Rs\.?)?\s*([0-9,]+)/i);
    
    // Check if room rate is found in bill text
    if (roomRentMatch) {
      const days = parseInt(roomRentMatch[1], 10) || 1;
      const rate = parseInt(roomRentMatch[2].replace(/,/g, ''), 10);

      if (!policy.sumInsured || policy.sumInsured <= 0) {
        findings.push({
          id: 'find-room-rent',
          category: 'POLICY_LIMITS',
          requirement: 'Room Rent & Boarding Sub-Limit Compliance',
          policyCondition: roomRentLimitText(policy),
          supportingEvidence: `Hospital bill charges ${days} days at INR ${rate.toLocaleString('en-IN')}/day, but the policy sum insured could not be read, so the daily cap cannot be computed.`,
          documentName: primaryBill.fileName,
          pageOrExcerpt: roomRentMatch[0],
          status: 'UNCLEAR',
          explanation: 'Room rent is itemized in the bill, but the policy sum insured was not extracted, so the applicable per-day cap is unknown. Please correct the sum insured field before relying on this check.',
          recommendedAction: 'Verify and correct the Sum Insured value in the extracted policy fields, then re-run the engine.',
          severity: 'info',
        });
      } else {
        const allowedDaily = Math.round(policy.sumInsured * 0.01); // 1% of Sum Insured

        if (rate > allowedDaily) {
          const excessPerDay = rate - allowedDaily;
          const totalExcess = excessPerDay * days;
          findings.push({
            id: 'find-room-rent',
            category: 'POLICY_LIMITS',
            requirement: 'Room Rent & Boarding Sub-Limit Compliance',
            policyCondition: `Room rent capped at 1.0% of Sum Insured (INR ${allowedDaily.toLocaleString('en-IN')}/day). Higher rooms may incur proportionate deduction.`,
            supportingEvidence: `Hospital bill charges ${days} days at INR ${rate.toLocaleString('en-IN')}/day. Policy cap computes to INR ${allowedDaily.toLocaleString('en-IN')}/day.`,
            documentName: primaryBill.fileName,
            pageOrExcerpt: roomRentMatch[0],
            status: 'CONFLICT',
            explanation: `Room rent charged (INR ${rate.toLocaleString('en-IN')}/day) exceeds the policy sub-limit (INR ${allowedDaily.toLocaleString('en-IN')}/day) by INR ${excessPerDay.toLocaleString('en-IN')}/day. The insurer may deduct at least INR ${totalExcess.toLocaleString('en-IN')} and apply proportionate reductions on associated charges.`,
            recommendedAction: `Prepare for a possible room rent deduction of ~INR ${totalExcess.toLocaleString('en-IN')}. Clarify with the hospital whether a lower-category room was unavailable during admission.`,
            differenceAmount: totalExcess,
            severity: 'warning',
          });
          nextSteps.push(`Note possible deduction of ~INR ${totalExcess.toLocaleString('en-IN')} due to room rent sub-limit capping.`);
        } else {
          findings.push({
            id: 'find-room-rent',
            category: 'POLICY_LIMITS',
            requirement: 'Room Rent & Boarding Sub-Limit Compliance',
            policyCondition: `Room rent capped at INR ${allowedDaily.toLocaleString('en-IN')}/day (1% of Sum Insured).`,
            supportingEvidence: `Room charged at INR ${rate.toLocaleString('en-IN')}/day is within the computed policy limit.`,
            documentName: primaryBill.fileName,
            pageOrExcerpt: roomRentMatch[0],
            status: 'EVIDENCE_FOUND',
            explanation: 'Room rent is within policy terms. No proportionate deduction is expected for this category.',
            recommendedAction: 'No action needed for room rent category.',
            severity: 'success',
          });
        }
      }
    } else {
      findings.push({
        id: 'find-room-rent',
        category: 'POLICY_LIMITS',
        requirement: 'Room Rent & Boarding Sub-Limit Compliance',
        policyCondition: 'Clause 3.1(a): Room rent capped at 1% of Sum Insured.',
        supportingEvidence: 'Itemized room rent breakdown not separated clearly in bill text.',
        documentName: primaryBill.fileName,
        pageOrExcerpt: 'Room tariff line item not explicitly extracted.',
        status: 'UNCLEAR',
        explanation: 'Itemized per-day room tariff was not explicitly identified in the bill text.',
        recommendedAction: 'Check that hospital provides day-by-day room charge breakdown.',
        severity: 'info',
      });
    }
  }

  // -------------------------------------------------------------
  // Finding 5: Road Ambulance Coverage Sub-limit
  // -------------------------------------------------------------
  if (primaryBill && /Ambulance/i.test(primaryBill.rawText)) {
    const ambMatch = primaryBill.rawText.match(/Ambulance[^\n0-9]*([0-9,]{3,6})/i);
    const ambCap = 1000;

    if (!ambMatch) {
      findings.push({
        id: 'find-ambulance',
        category: 'POLICY_LIMITS',
        requirement: 'Road Ambulance Expense Limit Compliance',
        policyCondition: 'Clause 3.1(f): Road Ambulance covered up to actual expenses, capped at INR 1,000 per hospitalization.',
        supportingEvidence: 'An ambulance charge line appears in the bill, but its amount could not be read reliably from the text.',
        documentName: primaryBill.fileName,
        pageOrExcerpt: 'Ambulance charge line item present; amount not extracted.',
        status: 'UNCLEAR',
        explanation: 'Ambulance charges are mentioned in the bill, but the charged amount could not be extracted with confidence, so the limit check cannot be completed.',
        recommendedAction: 'Check the printed ambulance amount on the itemized bill and keep the ambulance receipt with the claim packet.',
        severity: 'info',
      });
    } else {
      const ambAmount = parseInt(ambMatch[1].replace(/,/g, ''), 10);

      if (ambAmount > ambCap) {
        const ambDiff = ambAmount - ambCap;
        findings.push({
          id: 'find-ambulance',
          category: 'POLICY_LIMITS',
          requirement: 'Road Ambulance Expense Limit Compliance',
          policyCondition: 'Clause 3.1(f): Road Ambulance covered up to actual expenses, capped at INR 1,000 per hospitalization.',
          supportingEvidence: `Hospital bill includes Road Ambulance charges of INR ${ambAmount.toLocaleString('en-IN')}.`,
          documentName: primaryBill.fileName,
          pageOrExcerpt: ambMatch[0],
          status: 'CONFLICT',
          explanation: `Ambulance charge of INR ${ambAmount.toLocaleString('en-IN')} exceeds the policy ceiling of INR 1,000 by INR ${ambDiff.toLocaleString('en-IN')}. The insurer may cap reimbursement at INR 1,000.`,
          recommendedAction: 'Ensure ambulance driver trip sheet or hospital dispatch log is attached with the bill.',
          differenceAmount: ambDiff,
          severity: 'warning',
        });
      } else {
        findings.push({
          id: 'find-ambulance',
          category: 'POLICY_LIMITS',
          requirement: 'Road Ambulance Expense Limit Compliance',
          policyCondition: 'Clause 3.1(f): Covered up to INR 1,000.',
          supportingEvidence: `Ambulance charges INR ${ambAmount.toLocaleString('en-IN')} are within limit.`,
          documentName: primaryBill.fileName,
          pageOrExcerpt: ambMatch[0],
          status: 'EVIDENCE_FOUND',
          explanation: 'Ambulance expenses are within policy limits.',
          recommendedAction: 'Attach ambulance receipt to claim packet.',
          severity: 'success',
        });
      }
    }
  }

  // -------------------------------------------------------------
  // Finding 6: Chronological Consistency (Discharge vs Receipt Date)
  // -------------------------------------------------------------
  if (primaryDischarge?.dischargeDate && primaryReceipt) {
    const disDate = primaryDischarge.dischargeDate;
    const receiptRaw = primaryReceipt.rawText;

    const receiptDateMatch = receiptRaw.match(/(?:Date|Dated)\s*[:\-]?\s*([0-9]{1,2}[-\/][A-Za-z0-9]{2,4}[-\/][0-9]{2,4})/i);
    const receiptDate = receiptDateMatch ? receiptDateMatch[1] : undefined;

    const disTs = parseFlexibleDate(disDate);
    const recTs = receiptDate ? parseFlexibleDate(receiptDate) : null;
    const dayMs = 24 * 60 * 60 * 1000;
    const receiptAfterDischarge = disTs !== null && recTs !== null && recTs > disTs && recTs - disTs >= dayMs;

    if (receiptAfterDischarge && receiptDate) {
      findings.push({
        id: 'find-date-consistency',
        category: 'HOSPITALIZATION',
        requirement: 'Discharge Date vs Final Payment Receipt Date Inconsistency',
        policyCondition: 'All billing documents and payment receipts should align chronologically with inpatient stay.',
        supportingEvidence: `Discharge Summary records discharge on ${disDate}. Final settlement receipt is dated ${receiptDate}.`,
        documentName: `${primaryDischarge.fileName} & ${primaryReceipt.fileName}`,
        pageOrExcerpt: `Discharge: ${disDate} vs Final Payment Receipt: ${receiptDate}`,
        status: 'CONFLICT',
        explanation: `The payment receipt date (${receiptDate}) is later than the recorded discharge date (${disDate}). This can occur when discharge happens in the evening and the cashier settles accounts the next morning, but insurers may question charges for the intervening night.`,
        recommendedAction: 'Request a one-line clarification note from the hospital billing counter confirming the actual discharge time and the settlement time of the final bill.',
        severity: 'warning',
      });
      nextSteps.push(`Obtain billing clarification letter for the date difference (discharge ${disDate} vs receipt ${receiptDate}).`);
    } else {
      findings.push({
        id: 'find-date-consistency',
        category: 'HOSPITALIZATION',
        requirement: 'Chronological Timeline Consistency',
        policyCondition: 'Dates on discharge summary, bill, and receipts must follow a consistent timeline.',
        supportingEvidence: `Admission: ${primaryDischarge.admissionDate ?? 'not recorded'} | Discharge: ${disDate}. No later-dated settlement receipt contradicting the discharge date was found.`,
        documentName: primaryDischarge.fileName,
        pageOrExcerpt: `Admission: ${primaryDischarge.admissionDate ?? 'N/A'} to Discharge: ${disDate}`,
        status: 'EVIDENCE_FOUND',
        explanation: 'Timeline across documents is chronologically coherent.',
        recommendedAction: 'Proceed with documented dates.',
        severity: 'success',
      });
    }
  }

  // -------------------------------------------------------------
  // Finding 7: Waiting Period vs Emergency Surgery Justification
  // -------------------------------------------------------------
  const diagText = (primaryDischarge?.diagnosis || primaryDischarge?.rawText || '').toLowerCase();
  const isCholecystitisOrCalculus = diagText.includes('cholecyst') || diagText.includes('calculus') || diagText.includes('gallbladder');

  if (isCholecystitisOrCalculus) {
    const isEmergency = diagText.includes('emergency') || diagText.includes('acute') || diagText.includes('sepsis');

    if (isEmergency) {
      findings.push({
        id: 'find-waiting-period',
        category: 'MEDICAL_NECESSITY',
        requirement: '24-Month Waiting Period vs Acute Emergency Exception',
        policyCondition: 'Clause 4.2 excludes calculus diseases / cholecystectomy for 24 months unless certified by treating surgeon as an acute life-threatening emergency.',
        supportingEvidence: `Policy schedule lists a waiting-period rule for the diagnosed condition. Discharge summary diagnosis on record: '${primaryDischarge.diagnosis || 'diagnosis recorded in discharge summary'}'.`,
        documentName: primaryDischarge?.fileName || 'Discharge Summary',
        pageOrExcerpt: primaryDischarge?.sourceExcerpts['diagnosis']?.textSnippet || primaryDischarge?.diagnosis || 'Diagnosis recorded in discharge summary',
        status: 'UNCLEAR',
        explanation: 'The waiting-period clause for this condition may not have fully elapsed, or an acute-emergency waiver may apply. The engine cannot decide this from the documents alone, so the insurer may raise a query requiring the treating surgeon\u2019s justification.',
        recommendedAction: 'Collect an Emergency Medical Certificate signed by the operating surgeon detailing the acute onset and why the surgery could not be postponed, to support any waiting-period waiver.',
        severity: 'warning',
      });
      nextSteps.push('Obtain Emergency Justification Certificate from treating surgeon for waiting period waiver.');
    } else {
      findings.push({
        id: 'find-waiting-period',
        category: 'MEDICAL_NECESSITY',
        requirement: '24-Month Waiting Period Compliance',
        policyCondition: 'Clause 4.2: 24-month waiting period for calculus disease surgeries.',
        supportingEvidence: 'Calculus disease diagnosed before 24 months of continuous policy coverage.',
        documentName: primaryDischarge?.fileName || 'Discharge Summary',
        pageOrExcerpt: 'Cholecystectomy / Calculus surgery recorded.',
        status: 'CONFLICT',
        explanation: 'Clause 4.2 waiting period of 24 months may not have elapsed.',
        recommendedAction: 'Review inception date with insurance advisor or verify if acute emergency applies.',
        severity: 'danger',
      });
    }
  }

  // -------------------------------------------------------------
  // Finding 8: Prescription Legibility & Medication Clarity
  // -------------------------------------------------------------
  if (primaryRx) {
    if (primaryRx.manualReviewFlag || primaryRx.isHandwritten) {
      findings.push({
        id: 'find-prescription-clarity',
        category: 'DOCUMENTATION',
        requirement: 'Doctor Prescription Legibility & Itemization',
        policyCondition: 'All claimed pharmacy bills and medications must have a clear prescription and matching tax invoice.',
        supportingEvidence: 'Prescription contains handwritten or low-confidence medicine entries (e.g. illegible pain medication line).',
        documentName: primaryRx.fileName,
        pageOrExcerpt: primaryRx.sourceExcerpts['medication_unclear']?.textSnippet || 'Prescription Line 3: Handwritten unreadable medication',
        status: 'UNCLEAR',
        explanation: 'Portions of doctor prescription are handwritten and cannot be reliably extracted. TPA auditors may reject pharmacy reimbursement corresponding to unreadable medicines.',
        recommendedAction: 'Ask treating hospital to provide a typed discharge medication list or a clearly rewritten prescription with doctor stamp.',
        severity: 'warning',
      });
      nextSteps.push('Request typed discharge medication slip from doctor to replace handwritten prescription.');
    } else {
      findings.push({
        id: 'find-prescription-clarity',
        category: 'DOCUMENTATION',
        requirement: 'Doctor Prescription Legibility & Itemization',
        policyCondition: 'Medications must be clearly prescribed.',
        supportingEvidence: `Prescription contains ${primaryRx.medicines?.length || 2} clearly readable medicine items.`,
        documentName: primaryRx.fileName,
        pageOrExcerpt: primaryRx.rawText.slice(0, 80),
        status: 'EVIDENCE_FOUND',
        explanation: 'Prescription details are legible and extractable.',
        recommendedAction: 'Attach pharmacy bill with batch numbers.',
        severity: 'success',
      });
    }
  } else {
    findings.push({
      id: 'find-prescription-clarity',
      category: 'DOCUMENTATION',
      requirement: 'Doctor Prescription Legibility & Itemization',
      policyCondition: 'All claimed medicines require signed prescription.',
      supportingEvidence: 'No prescription document uploaded in current claim batch.',
      documentName: 'Prescription',
      pageOrExcerpt: 'No prescription file reviewed.',
      status: 'NOT_FOUND',
      explanation: 'Prescription copy is missing from uploaded documents.',
      recommendedAction: 'Upload the discharge prescription slip issued by the treating doctor.',
      severity: 'danger',
    });
    nextSteps.push('Upload signed prescription slip from treating doctor.');
  }

  // -------------------------------------------------------------
  // Finding 9: Diagnostic Test Reports (Radiology / Ultrasound / Blood)
  // -------------------------------------------------------------
  const mentionsUltrasound = /ultrasound|usg|radiology/i.test(primaryDischarge?.rawText || '');
  if (mentionsUltrasound && labDocs.length === 0) {
    findings.push({
      id: 'find-diagnostic-reports',
      category: 'DOCUMENTATION',
      requirement: 'Pre-Operative Diagnostic Investigation Reports (Imaging)',
      policyCondition: 'Inpatient surgical claims must be accompanied by diagnostic reports and imaging films confirming diagnosis.',
      supportingEvidence: `The discharge summary refers to an imaging/diagnostic investigation, but no standalone report was found among the uploaded documents.`,
      documentName: primaryDischarge?.fileName || 'Discharge Summary',
      pageOrExcerpt: 'Discharge summary mentions an imaging investigation; the standalone signed report is missing.',
      status: 'NOT_FOUND',
      explanation: 'Diagnostic reports support medical necessity for surgical claims. While the investigation is mentioned in the summary, the actual signed report was not found in the reviewed documents.',
      recommendedAction: 'Collect the original signed diagnostic report and films from the hospital radiology department before submitting to the insurer or TPA.',
      severity: 'danger',
    });
    nextSteps.push('Collect the signed diagnostic investigation report and films from the hospital radiology department.');
  } else if (labDocs.length > 0) {
    findings.push({
      id: 'find-diagnostic-reports',
      category: 'DOCUMENTATION',
      requirement: 'Pre-Operative Diagnostic Investigation Reports',
      policyCondition: 'Diagnostic reports supporting surgical necessity.',
      supportingEvidence: `Diagnostic report uploaded: ${labDocs[0].fileName}.`,
      documentName: labDocs[0].fileName,
      pageOrExcerpt: labDocs[0].rawText.slice(0, 80),
      status: 'EVIDENCE_FOUND',
      explanation: 'Diagnostic investigation report is present and attached.',
      recommendedAction: 'Include report in submission folder.',
      severity: 'success',
    });
  }

  // Calculate Status Counts
  const evidenceFoundCount = findings.filter(f => f.status === 'EVIDENCE_FOUND').length;
  const notFoundCount = findings.filter(f => f.status === 'NOT_FOUND').length;
  const unclearCount = findings.filter(f => f.status === 'UNCLEAR').length;
  const conflictCount = findings.filter(f => f.status === 'CONFLICT').length;

  // Calculate Deterministic Readiness Score (0 to 100)
  // Total weight: 100 base
  let score = 100;
  score -= notFoundCount * 15;
  score -= conflictCount * 6;
  score -= unclearCount * 4;
  if (score < 10) score = 10;
  if (score > 100) score = 100;

  let overallReadiness: 'READY_TO_SUBMIT' | 'REVIEW_RECOMMENDED' | 'CRITICAL_GAPS' = 'REVIEW_RECOMMENDED';
  if (score >= 85 && notFoundCount === 0 && conflictCount === 0) {
    overallReadiness = 'READY_TO_SUBMIT';
  } else if (score < 55 || notFoundCount >= 2) {
    overallReadiness = 'CRITICAL_GAPS';
  }

  const claimReference = `CR-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

  return {
    claimReference,
    preparedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    policyNumber: policy.policyNumber,
    policyholderName: policy.policyholderName,
    patientName,
    hospitalName,
    totalDocuments: documents.length,
    evidenceFoundCount,
    notFoundCount,
    unclearCount,
    conflictCount,
    overallReadiness,
    readinessScore: score,
    totalClaimedAmount: totalBilled,
    totalReceiptsAmount: totalPaid,
    findings,
    nextSteps: nextSteps.length > 0 ? nextSteps : [
      'Assemble all verified original bills and receipts in chronological order.',
      'Affix hospital seals and doctor signatures on all claims forms.',
      'Submit complete claim dossier to your TPA or insurer within 30 days of discharge.'
    ],
  };
}


/**
 * Enhances an individual Intelligence Finding using the server-proxied LLM.
 * Summarizes the policy condition and, for unclear/conflicting entries, generates
 * structured root-cause explanations and actionable remedy steps.
 */
export async function enhanceFindingWithAI(
  finding: IntelligenceFinding
): Promise<IntelligenceFinding> {
  const needsExplanation =
    finding.status === 'UNCLEAR' ||
    finding.status === 'CONFLICT' ||
    finding.status === 'NOT_FOUND';

  const [summaryResult, explainResult] = await Promise.all([
    summarizePolicyCondition(finding.policyCondition, finding.category),
    needsExplanation
      ? explainUnclearEntry(finding, finding.pageOrExcerpt)
      : Promise.resolve<AIExplanationResult | null>(null),
  ]);

  return {
    ...finding,
    aiConditionSummary: summaryResult.text,
    aiExplanation: explainResult ? explainResult.text : undefined,
    aiSource:
      summaryResult.source === 'ai-proxy' || explainResult?.source === 'ai-proxy'
        ? 'ai-proxy'
        : 'offline-fallback',
  };
}

/**
 * Batch-enhances all findings via the same proxied AI path.
 */
export async function enrichFindingsWithAI(
  findings: IntelligenceFinding[]
): Promise<IntelligenceFinding[]> {
  return Promise.all(findings.map((f) => enhanceFindingWithAI(f)));
}
