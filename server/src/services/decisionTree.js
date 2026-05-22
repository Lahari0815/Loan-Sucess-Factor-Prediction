function round(value) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.round(value * 100) / 100;
}

function buildResult({
  eligible,
  recommendation,
  riskLevel,
  score,
  reasons,
  rulePath,
  metrics
}) {
  return {
    classification: eligible ? 'safe' : 'risky',
    eligible,
    recommendation,
    riskLevel,
    score,
    reasons,
    rulePath,
    metrics,
    evaluatedAt: new Date()
  };
}

export function evaluateLoanApplication(application) {
  const { financials, loan } = application;
  const debtToIncome = financials.existingMonthlyDebt / financials.monthlyIncome;
  const loanToAnnualIncome = loan.amount / (financials.monthlyIncome * 12);
  const collateralCoverage = loan.amount > 0 ? loan.collateralValue / loan.amount : 0;
  const metrics = {
    debtToIncome: round(debtToIncome),
    loanToAnnualIncome: round(loanToAnnualIncome),
    collateralCoverage: round(collateralCoverage)
  };

  const reasons = [];
  const rulePath = ['root'];
  let score = 100;

  if (financials.bankruptcyHistory) {
    rulePath.push('bankruptcy_history=true');
    reasons.push('Bankruptcy history creates a high repayment risk.');
    return buildResult({
      eligible: false,
      recommendation: 'decline',
      riskLevel: 'high',
      score: 20,
      reasons,
      rulePath,
      metrics
    });
  }

  rulePath.push('bankruptcy_history=false');

  if (financials.creditScore < 580) {
    rulePath.push('credit_score<580');
    reasons.push('Credit score is below the minimum approval threshold.');
    return buildResult({
      eligible: false,
      recommendation: 'decline',
      riskLevel: 'high',
      score: 25,
      reasons,
      rulePath,
      metrics
    });
  }

  if (financials.creditScore < 670) {
    rulePath.push('580<=credit_score<670');
    score -= 25;
    reasons.push('Credit score is fair and needs stronger income support.');
  } else if (financials.creditScore < 740) {
    rulePath.push('670<=credit_score<740');
    score -= 10;
    reasons.push('Credit score is acceptable.');
  } else {
    rulePath.push('credit_score>=740');
    reasons.push('Credit score is strong.');
  }

  if (debtToIncome > 0.55) {
    rulePath.push('dti>55%');
    reasons.push('Debt-to-income ratio is above 55%.');
    return buildResult({
      eligible: false,
      recommendation: 'decline',
      riskLevel: 'high',
      score: Math.max(25, score - 40),
      reasons,
      rulePath,
      metrics
    });
  }

  if (debtToIncome > 0.42) {
    rulePath.push('42%<dti<=55%');
    score -= 25;
    reasons.push('Debt-to-income ratio is elevated.');
  } else {
    rulePath.push('dti<=42%');
    reasons.push('Debt-to-income ratio is within an acceptable range.');
  }

  if (loanToAnnualIncome > 1.25) {
    rulePath.push('loan_to_income>125%');
    reasons.push('Requested amount is too high compared with annual income.');
    return buildResult({
      eligible: false,
      recommendation: 'decline',
      riskLevel: 'high',
      score: Math.max(30, score - 35),
      reasons,
      rulePath,
      metrics
    });
  }

  if (loanToAnnualIncome > 0.8) {
    rulePath.push('80%<loan_to_income<=125%');
    score -= 20;
    reasons.push('Requested amount is high compared with annual income.');
  } else {
    rulePath.push('loan_to_income<=80%');
    reasons.push('Loan amount is proportionate to income.');
  }

  if (financials.missedPaymentsLastYear >= 3) {
    rulePath.push('missed_payments>=3');
    reasons.push('Multiple missed payments in the last year.');
    return buildResult({
      eligible: false,
      recommendation: 'decline',
      riskLevel: 'high',
      score: Math.max(25, score - 35),
      reasons,
      rulePath,
      metrics
    });
  }

  if (financials.missedPaymentsLastYear > 0) {
    rulePath.push('0<missed_payments<3');
    score -= 12;
    reasons.push('Recent missed payments increase repayment risk.');
  } else {
    rulePath.push('missed_payments=0');
    reasons.push('No missed payments reported in the last year.');
  }

  if (financials.employmentType === 'contract' || financials.employmentType === 'self-employed') {
    rulePath.push('variable_income');
    score -= 7;
    reasons.push('Income type may be less predictable.');
  } else {
    rulePath.push('stable_income');
    reasons.push('Employment type supports stable repayment.');
  }

  if (collateralCoverage >= 0.5) {
    rulePath.push('collateral>=50%');
    score += 5;
    reasons.push('Collateral improves recovery coverage.');
  } else if (loan.purpose === 'business' && collateralCoverage < 0.25) {
    rulePath.push('business_collateral<25%');
    score -= 10;
    reasons.push('Business loan has limited collateral coverage.');
  } else {
    rulePath.push('collateral<50%');
  }

  if (financials.dependents >= 5) {
    rulePath.push('dependents>=5');
    score -= 8;
    reasons.push('High dependent count may reduce repayment capacity.');
  }

  const normalizedScore = Math.max(0, Math.min(100, Math.round(score)));

  if (normalizedScore >= 70) {
    rulePath.push('score>=70');
    return buildResult({
      eligible: true,
      recommendation: 'approve',
      riskLevel: 'low',
      score: normalizedScore,
      reasons,
      rulePath,
      metrics
    });
  }

  if (normalizedScore >= 55) {
    rulePath.push('55<=score<70');
    reasons.push('Application should be reviewed manually before approval.');
    return buildResult({
      eligible: false,
      recommendation: 'manual_review',
      riskLevel: 'medium',
      score: normalizedScore,
      reasons,
      rulePath,
      metrics
    });
  }

  rulePath.push('score<55');
  reasons.push('Combined risk score is below the approval threshold.');
  return buildResult({
    eligible: false,
    recommendation: 'decline',
    riskLevel: 'high',
    score: normalizedScore,
    reasons,
    rulePath,
    metrics
  });
}

export function buildAcknowledgement(application) {
  if (!application.decision) {
    return 'Your application was submitted successfully and is waiting for banker review.';
  }

  if (application.decision.eligible) {
    return `Your loan application was reviewed and is eligible for approval. Risk level: ${application.decision.riskLevel}.`;
  }

  if (application.decision.recommendation === 'manual_review') {
    return `Your loan application needs additional banker review before a final approval. Risk level: ${application.decision.riskLevel}.`;
  }

  return `Your loan application was reviewed and is not eligible at this time. Risk level: ${application.decision.riskLevel}.`;
}
