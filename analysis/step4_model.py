import sqlite3, pandas as pd, numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import roc_auc_score, roc_curve, brier_score_loss

d = pd.read_sql("SELECT * FROM loans", sqlite3.connect("credit.db"))
for c in ["credit_score","ltv","dti","orig_upb","int_rate","n_borrowers"]:
    d[c] = pd.to_numeric(d[c], errors="coerce")
d = d.dropna(subset=["credit_score","ltv","dti","orig_upb","int_rate"]).copy()
d["log_upb"] = np.log(d.orig_upb)
d["purchase"] = (d.loan_purpose=="P").astype(int)
d["cashout"] = (d.loan_purpose=="C").astype(int)
d["investor"] = (d.occupancy=="I").astype(int)
d["first_time"] = (d.first_time_buyer=="Y").astype(int)
d["two_borrowers"] = (d.n_borrowers>=2).astype(int)
feats = ["credit_score","ltv","dti","int_rate","log_upb","purchase","cashout","investor","first_time","two_borrowers"]
X, y = d[feats], d.default_flag
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, random_state=42, stratify=y)
sc = StandardScaler().fit(Xtr); Xtr_s, Xte_s = sc.transform(Xtr), sc.transform(Xte)

lr = LogisticRegression(max_iter=1000).fit(Xtr_s, ytr)
nn = MLPClassifier(hidden_layer_sizes=(16,8), alpha=1e-3, early_stopping=True, max_iter=500, random_state=42).fit(Xtr_s, ytr)
res = {}
for name, m in [("Logistic regression", lr), ("Neural network (16-8)", nn)]:
    p = m.predict_proba(Xte_s)[:,1]
    res[name] = (roc_auc_score(yte, p), brier_score_loss(yte, p), roc_curve(yte, p))
    print(f"{name}: AUC={res[name][0]:.3f}  Brier={res[name][1]:.4f}")
print("baseline default rate:", round(y.mean(),4), " train/test:", len(ytr), len(yte))

# odds ratios per 1 standard deviation
coef = pd.DataFrame({"feature":feats, "odds_ratio_per_1sd":np.exp(lr.coef_[0]).round(2), "sd":Xtr.std().round(2).values})
print(coef.sort_values("odds_ratio_per_1sd", ascending=False).to_string(index=False))
coef.to_csv("odds_ratios.csv", index=False)

# decile lift
p = lr.predict_proba(Xte_s)[:,1]
t = pd.DataFrame({"p":p,"y":yte.values}); t["decile"] = pd.qcut(t.p.rank(method="first"),10,labels=False)+1
lift = t.groupby("decile").y.mean().mul(100).round(1)
print("actual delinquency % by predicted-risk decile (10 = riskiest):", lift.to_dict())

fig, ax = plt.subplots(1,2, figsize=(12,4.5))
for name,(auc,_,(f,t_,_)) in res.items(): ax[0].plot(f,t_,label=f"{name} (AUC {auc:.3f})")
ax[0].plot([0,1],[0,1],"--",color="grey"); ax[0].legend(); ax[0].set_title("ROC curve (test set)"); ax[0].set_xlabel("False positive rate"); ax[0].set_ylabel("True positive rate")
lift.plot.bar(ax=ax[1], color="#1F3864"); ax[1].set_title("Actual delinquency by predicted-risk decile"); ax[1].set_ylabel("% 90+ days late"); ax[1].set_xlabel("Risk decile (10 = riskiest)"); ax[1].tick_params(axis="x", rotation=0)
plt.tight_layout(); plt.savefig("step4_model.png", dpi=150)
