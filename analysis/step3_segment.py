import sqlite3, pandas as pd, numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

con = sqlite3.connect("credit.db")
d = pd.read_sql("SELECT * FROM loans", con)
for c in ["credit_score","ltv","dti","orig_upb","int_rate"]:
    d[c] = pd.to_numeric(d[c], errors="coerce")
d = d.dropna(subset=["credit_score","ltv","dti","orig_upb","int_rate"]).copy()
d["purchase"] = (d.loan_purpose=="P").astype(int)
d["cashout"] = (d.loan_purpose=="C").astype(int)
d["investor"] = (d.occupancy=="I").astype(int)
feats = ["credit_score","ltv","dti","orig_upb","int_rate","purchase","cashout","investor"]
X = StandardScaler().fit_transform(d[feats])

# choose k
sil = {}
for k in range(3,8):
    km = KMeans(k, n_init=10, random_state=42).fit(X)
    sil[k] = silhouette_score(X, km.labels_, sample_size=8000, random_state=42)
print("silhouette by k:", {k: round(v,3) for k,v in sil.items()})
k = 5
d["segment"] = KMeans(k, n_init=20, random_state=42).fit_predict(X)

seg = d.groupby("segment").agg(loans=("loan_id","count"), credit_score=("credit_score","mean"), ltv=("ltv","mean"),
      dti=("dti","mean"), loan_size=("orig_upb","mean"), rate=("int_rate","mean"),
      purchase=("purchase","mean"), cashout=("cashout","mean"), investor=("investor","mean"),
      delinq_pct=("default_flag", lambda s: s.mean()*100)).round(2)
seg["share_pct"] = (seg.loans/seg.loans.sum()*100).round(1)
seg = seg.sort_values("delinq_pct", ascending=False)
print(seg.round(1).to_string())
seg.to_csv("segments.csv")
d[["loan_id","segment"]].to_csv("loan_segments.csv", index=False)

fig, ax = plt.subplots(1,2, figsize=(12,4.5))
d["score_band"] = pd.cut(d.credit_score,[0,680,740,780,900],labels=["<680","680-739","740-779","780+"])
d.groupby("score_band",observed=True).default_flag.mean().mul(100).plot.bar(ax=ax[0], color="#1F3864")
ax[0].set_title("Serious delinquency by credit score"); ax[0].set_ylabel("% of loans 90+ days late"); ax[0].set_xlabel("")
ax[0].tick_params(axis="x", rotation=0)
s = seg.reset_index()
ax[1].bar(s.segment.astype(str), s.delinq_pct, color="#1F3864")
for i,r in s.iterrows(): ax[1].text(i, r.delinq_pct+0.2, f"{r.share_pct}% of loans", ha="center", fontsize=8)
ax[1].set_title("Serious delinquency by borrower segment"); ax[1].set_xlabel("Segment"); ax[1].set_ylabel("%")
plt.tight_layout(); plt.savefig("step3_segments.png", dpi=150)
