"""Step 2: load Freddie Mac sample files into SQLite and build the default flag.
Usage: python3 step2_load.py sample_orig_2019.txt sample_perf_2019.txt
"""
import sys, sqlite3, pandas as pd

ORIG = ["credit_score","first_pay_date","first_time_buyer","maturity_date","msa","mi_pct","units",
 "occupancy","cltv","dti","orig_upb","ltv","int_rate","channel","prepay_penalty","amort_type","state",
 "prop_type","zip3","loan_id","loan_purpose","orig_term","n_borrowers","seller","super_conforming",
 "pre_harp_id","special_program","harp_flag","valuation_method","io_flag","vantage_score"]
PERF = ["loan_id","period","cur_upb","delinq_status","loan_age","months_to_maturity","defect_date",
 "mod_flag","zero_bal_code","zero_bal_date","cur_int_rate","cur_nonint_upb","ddlpi","mi_recoveries",
 "net_sale_proceeds","non_mi_recoveries","total_expenses","legal_costs","maint_costs","taxes_ins",
 "misc_expenses","actual_loss","cum_mod_cost","step_flag","payment_deferral","eltv","zb_removal_upb",
 "delinq_accrued_int","disaster_flag","assist_plan","cur_period_mod_cost","cur_int_bearing_upb",
 "mi_cancel","servicer","cramdown_costs"]

orig_path, perf_path = sys.argv[1], sys.argv[2]
for path, cols, name in [(orig_path, ORIG, "origination"), (perf_path, PERF, "performance")]:
    with open(path) as f:
        n = len(f.readline().rstrip("\n").split("|"))
    print(f"{name}: file has {n} columns, expected {len(cols)}")
    if n != len(cols):
        sys.exit(f"Column count mismatch in {name}. Send me the first 2 lines of the file.")

con = sqlite3.connect("credit.db")
orig = pd.read_csv(orig_path, sep="|", header=None, names=ORIG, dtype=str)
for c in ["credit_score","mi_pct","units","cltv","dti","orig_upb","ltv","int_rate","orig_term","n_borrowers","vantage_score"]:
    orig[c] = pd.to_numeric(orig[c], errors="coerce")
# 'Not Available' codes become missing
orig.loc[orig.credit_score > 850, "credit_score"] = None
orig.loc[orig.cltv > 998, "cltv"] = None
orig.loc[orig.ltv > 998, "ltv"] = None
orig.loc[orig.dti > 65, "dti"] = None
orig.to_sql("orig", con, if_exists="replace", index=False)

first = True
for chunk in pd.read_csv(perf_path, sep="|", header=None, names=PERF, dtype=str, chunksize=500000,
                         usecols=["loan_id","period","cur_upb","delinq_status","loan_age","zero_bal_code","actual_loss"]):
    chunk.to_sql("perf", con, if_exists="replace" if first else "append", index=False)
    first = False

con.executescript("""
DROP TABLE IF EXISTS loan_outcome;
CREATE TABLE loan_outcome AS
SELECT loan_id,
       MAX(CASE WHEN delinq_status GLOB '[0-9]*' AND CAST(delinq_status AS INTEGER) >= 3 THEN 1
                WHEN delinq_status = 'RA' THEN 1
                WHEN zero_bal_code IN ('02','03','09','15') THEN 1 ELSE 0 END) AS default_flag,
       MAX(CAST(loan_age AS INTEGER)) AS months_observed
FROM perf GROUP BY loan_id;
DROP TABLE IF EXISTS loans;
CREATE TABLE loans AS
SELECT o.*, l.default_flag, l.months_observed
FROM orig o JOIN loan_outcome l USING (loan_id);
""")
print(pd.read_sql("SELECT COUNT(*) AS loans, ROUND(AVG(default_flag)*100,2) AS default_rate_pct FROM loans", con))
print(pd.read_sql("SELECT substr(first_pay_date,1,4) AS year, COUNT(*) AS loans, ROUND(AVG(default_flag)*100,2) AS default_pct FROM loans GROUP BY 1 ORDER BY 1", con))
