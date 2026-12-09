import sqlite3, pandas as pd, numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

con = sqlite3.connect("credit.db")
# 1) time series: share of active loans 90+ days late each month
m = pd.read_sql("""SELECT period, COUNT(*) active,
 SUM(CASE WHEN delinq_status GLOB '[0-9]*' AND CAST(delinq_status AS INTEGER)>=3 THEN 1 ELSE 0 END) d90
 FROM perf WHERE period>=201904 GROUP BY period ORDER BY period""", con)
m["rate"] = m.d90/m.active*100
m["date"] = pd.to_datetime(m.period.astype(str), format="%Y%m")
m.to_csv("monthly_delinquency.csv", index=False)

# 2) scenario analysis with the logistic model
d = pd.read_sql("SELECT * FROM loans", con)
for c in ["credit_score","ltv","dti","orig_upb","int_rate","n_borrowers"]: d[c] = pd.to_numeric(d[c], errors="coerce")
d = d.dropna(subset=["credit_score","ltv","dti","orig_upb","int_rate"]).copy()
d["log_upb"]=np.log(d.orig_upb); d["purchase"]=(d.loan_purpose=="P").astype(int); d["cashout"]=(d.loan_purpose=="C").astype(int)
d["investor"]=(d.occupancy=="I").astype(int); d["first_time"]=(d.first_time_buyer=="Y").astype(int); d["two_borrowers"]=(d.n_borrowers>=2).astype(int)
feats=["credit_score","ltv","dti","int_rate","log_upb","purchase","cashout","investor","first_time","two_borrowers"]
sc=StandardScaler().fit(d[feats]); lr=LogisticRegression(max_iter=1000).fit(sc.transform(d[feats]), d.default_flag)
def rate(df): return lr.predict_proba(sc.transform(df[feats]))[:,1].mean()*100
base = rate(d)
scen = {"Baseline":{}, "Job-loss stress: DTI +5 pts":{"dti":5}, "Home price drop: LTV +10 pts":{"ltv":10},
        "Credit tightening: score -30":{"credit_score":-30}, "Combined stress":{"dti":5,"ltv":10,"credit_score":-30}}
rows=[]
for name,sh in scen.items():
    x=d.copy()
    for k,v in sh.items(): x[k]=x[k]+v
    r=rate(x); rows.append((name, round(r,2), round(r-base,2), round((r/base-1)*100,0)))
out=pd.DataFrame(rows,columns=["scenario","predicted_delinquency_pct","change_pts","change_pct"])
print(out.to_string(index=False)); out.to_csv("scenarios.csv", index=False)

fig,ax=plt.subplots(1,2,figsize=(12,4.5))
ax[0].plot(m.date,m.rate,color="#1F3864"); ax[0].axvline(pd.Timestamp("2020-03-01"),ls="--",color="grey")
ax[0].text(pd.Timestamp("2020-04-01"),m.rate.max()*0.9,"COVID-19\nforbearance",fontsize=8)
ax[0].set_title("Share of active loans 90+ days late, by month"); ax[0].set_ylabel("%")
ax[1].barh(out.scenario[::-1], out.predicted_delinquency_pct[::-1], color="#1F3864"); ax[1].set_title("Predicted delinquency under stress scenarios"); ax[1].set_xlabel("% of loans")
plt.tight_layout(); plt.savefig("step5_scenario.png",dpi=150)
