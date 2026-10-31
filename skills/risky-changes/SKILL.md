---
name: risky-changes
description: Use when a proposed change affects APIs, external provider data, billing, pricing, quotas, defaults, or another behavior whose real-world assumptions cannot be proven by unit tests alone; do not use for routine internal changes.
---

# Risky changes

Passing tests do not validate an unproven product or data assumption.

## 1. Identify assumptions

List every material assumption behind the change.
Mark each as supported, contradicted, or unverified, and cite the evidence.

## 2. Research before implementation

Use reliable primary sources where possible and separate distinct questions.
Investigate:

- How comparable products handle the decision.
- The frequency, shape, and edge cases in realistic data.
- What users or calling agents actually need.

If evidence contradicts an assumption, revisit the design before coding.
If evidence is unavailable, report the gap rather than calling the assumption verified.

## 3. Measure realistic behavior

Run at least 10 to 20 representative cases against the closest safe real endpoint, provider, or read-only dataset when authorization and credentials permit.

- Vary topics, parameters, languages, account states, and edge conditions.
- Define speed, quality, accuracy, cost, and occurrence benchmarks before judging results.
- Compare before and after when both are available.
- Use blind criteria for subjective quality.
- Preserve inputs, outputs, environment, date, and conclusions in the project's evaluation area.

Unit tests remain necessary, but they do not replace this measurement.

## 4. Obtain the product decision

Present every user-visible, billing, quota, pricing, or default change with its research and measurements.
Get explicit product-owner approval for the actual behavior before delivery.
Do not hide a product decision inside a code default or implementation plan.

## 5. Verify after deployment

Deployment requires separate authorization.
When deployment is authorized, define the read-only production check and rollback signal before release.
Measure the real result promptly and report any material difference from expectations.

## Finished

This skill is finished when assumptions are classified, realistic evidence is recorded, product decisions are explicit, and any unresolved risk is visible rather than implied away.
