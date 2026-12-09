# Mortgage Credit Risk Analysis (Freddie Mac 2019 sample)

Loan-level analysis of 50,000 US mortgages: who falls behind on payments, how borrowers group together, how well a model predicts it, and how the portfolio behaves under stress.

**Tools:** Python (pandas, scikit-learn, matplotlib), SQL (SQLite), JavaScript (Chart.js dashboard).

## Data
Freddie Mac Single-Family Loan-Level Dataset, 2019 sample (public, free registration). 31 origination fields and 35 monthly performance fields per loan. The raw files are not included here because of Freddie Mac's terms; download them from Freddie Mac Clarity.

## What I did
1. **Load and clean (SQL):** `step2_load.py` loads origination and performance files into SQLite, treats "not available" codes as missing, and builds a loan-level outcome table.
2. **Profile and segment:** `step3_segment.py` groups borrowers into five segments with k-means.
3. **Model:** `step4_model.py` compares logistic regression with a small neural network on a 70/30 split.
4. **Stress test:** `step5_scenario.py` builds the monthly delinquency time series and re-scores loans under three shocks.
5. **Dashboard:** `site/index.html` (open it, or publish the `site` folder with GitHub Pages).

## Key results
- 5.6% of loans were ever 90+ days late. Only 51 loans (0.1%) ended in a true credit loss, so delinquency here is mostly COVID forbearance in 2020.
- Credit score under 680: 14.1% delinquent. 780 and above: 1.9%.
- Riskiest segment: high loan-to-value buyers (10.9%). Safest: strong-credit buyers (3.1%).
- Logistic regression AUC 0.730 vs neural network 0.621. The neural network overfit.
- Riskiest tenth of loans had 15.8% delinquency, the safest tenth 0.7%.
- Combined stress (DTI +5 points, LTV +10 points, credit score -30) roughly doubles predicted delinquency (5.6% to 11.3%).

## Limits
- "Serious delinquency" is not the same as loss. The COVID period dominates the outcome.
- Five segments were chosen for clear business meaning. Silhouette scores were slightly higher for three or four.
- Scenario shock sizes are illustrative assumptions, not forecasts.
- One vintage year only. Results may differ for other years.

## Run it
```
pip install pandas scikit-learn matplotlib
python3 step2_load.py sample_orig_2019.txt sample_perf_2019.txt
python3 step3_segment.py
python3 step4_model.py
python3 step5_scenario.py
```
