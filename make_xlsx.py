import pandas as pd, os
base="sample_data"
sheets={
 "products":pd.read_csv(os.path.join(base,"products.csv")),
 "sales":pd.read_csv(os.path.join(base,"sales.csv")),
 "expenses":pd.read_csv(os.path.join(base,"expenses.csv")),
 "inventory":pd.read_csv(os.path.join(base,"inventory.csv")),
 "reviews":pd.read_csv(os.path.join(base,"reviews.csv")),
}
out=os.path.join(base,"example_data.xlsx")
with pd.ExcelWriter(out,engine="openpyxl") as w:
    for name,df in sheets.items():
        df.to_excel(w,sheet_name=name,index=False)
print("Wrote",out)