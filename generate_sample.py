import csv, os, random
random.seed(42)
base="sample_data"
os.makedirs(base,exist_ok=True)

products=[
 ("P1","SELLERIQ Cotton T-Shirt","Apparel",200,450),
 ("P2","SELLERIQ Denim Jeans","Apparel",500,1200),
 ("P3","SELLERIQ Hoodie","Apparel",400,1500),
 ("P4","SELLERIQ Summer Dress","Apparel",250,800),
 ("P5","SELLERIQ Winter Jacket","Apparel",900,2500),
 ("P6","SELLERIQ Scarf","Accessories",100,300),
 ("P7","SELLERIQ Sports Shoes","Footwear",800,2200),
 ("P8","SELLERIQ Leather Belt","Accessories",150,600),
 ("P9","SELLERIQ TechPro Wireless Earbuds","Electronics",300,899),
 ("P10","SELLERIQ Organic Wild Honey","Grocery",120,350),
 ("P11","SELLERIQ Handwoven Cotton Bag","Handmade",150,450),
 ("P12","SELLERIQ Non-Slip Yoga Mat","Fitness",80,250),
]
with open(os.path.join(base,"products.csv"),"w",newline="") as f:
    w=csv.writer(f); w.writerow(["product_id","name","category","cost","price"])
    for p in products: w.writerow(p)

name_map={p[0]:p[1] for p in products}
price_map={p[0]:p[4] for p in products}

rows=[]
oid=1
for day in range(1,31):
    for _ in range(random.randint(2,5)):
        pid=random.choice([p[0] for p in products])
        qty=random.choice([1,1,2,3])
        price=price_map[pid]
        rows.append([f"O{oid}",pid,name_map[pid],qty,qty*price,f"2026-10-{day:02d}"])
        oid+=1
with open(os.path.join(base,"sales.csv"),"w",newline="") as f:
    w=csv.writer(f); w.writerow(["order_id","product_id","product_name","quantity","revenue","date"]); w.writerows(rows)

cats=[("advertising",4000),("shipping",900),("marketplace_fee",1800),("packaging",400),("discount",600),("influencer",1500)]
erows=[]
for day in range(1,31,3):
    for c,amt in cats:
        erows.append([c,round(amt*random.uniform(0.7,1.3),2),f"2026-10-{day:02d}",c.replace("_"," ")])
with open(os.path.join(base,"expenses.csv"),"w",newline="") as f:
    w=csv.writer(f); w.writerow(["category","amount","date","description"]); w.writerows(erows)

stock_map={"P1":12,"P2":45,"P3":8,"P4":60,"P5":25,"P6":100,"P7":18,"P8":40,"P9":22,"P10":35,"P11":50,"P12":15}
reorder_map={"P1":20,"P2":15,"P3":10,"P4":10,"P5":5,"P6":5,"P7":10,"P8":8,"P9":12,"P10":15,"P11":20,"P12":8}
with open(os.path.join(base,"inventory.csv"),"w",newline="") as f:
    w=csv.writer(f); w.writerow(["product_id","product_name","stock","reorder_level"])
    for pid in name_map:
        w.writerow([pid,name_map[pid],stock_map[pid],reorder_map[pid]])

review_texts=[
 ("P1","SELLERIQ Cotton T-Shirt",4,"Good quality cotton but size small"),
 ("P1","SELLERIQ Cotton T-Shirt",3,"Size smaller than expected"),
 ("P1","SELLERIQ Cotton T-Shirt",5,"Love the fabric, fits great after sizing up"),
 ("P2","SELLERIQ Denim Jeans",5,"Excellent fit and great quality"),
 ("P2","SELLERIQ Denim Jeans",4,"Great value for money"),
 ("P3","SELLERIQ Hoodie",2,"Poor stitching and late delivery"),
 ("P3","SELLERIQ Hoodie",1,"Terrible quality, returning"),
 ("P3","SELLERIQ Hoodie",3,"Warm but stitching came loose"),
 ("P4","SELLERIQ Summer Dress",4,"Nice color and material"),
 ("P4","SELLERIQ Summer Dress",2,"Color different from image"),
 ("P5","SELLERIQ Winter Jacket",3,"Good warmth but packaging damaged"),
 ("P5","SELLERIQ Winter Jacket",5,"Very warm, excellent for winter"),
 ("P6","SELLERIQ Scarf",5,"Perfect gift, soft material"),
 ("P7","SELLERIQ Sports Shoes",4,"Comfortable but runs half size small"),
 ("P7","SELLERIQ Sports Shoes",2,"Sole started peeling after a week"),
 ("P8","SELLERIQ Leather Belt",5,"Good quality leather, fast shipping"),
 ("P9","SELLERIQ TechPro Wireless Earbuds",4,"Great sound, comfortable fit"),
 ("P9","SELLERIQ TechPro Wireless Earbuds",2,"Ear tips fell out after a week"),
 ("P10","SELLERIQ Organic Wild Honey",5,"Pure and delicious, family loved it"),
 ("P11","SELLERIQ Handwoven Cotton Bag",4,"Sturdy and beautiful weave"),
 ("P12","SELLERIQ Non-Slip Yoga Mat",3,"Good grip but thicker than expected"),
]
rrows=[]
for (pid,name,rating,text) in review_texts:
    rrows.append([pid,name,rating,text,f"2026-10-{random.randint(1,30):02d}"])
with open(os.path.join(base,"reviews.csv"),"w",newline="") as f:
    w=csv.writer(f); w.writerow(["product_id","product_name","rating","text","date"]); w.writerows(rrows)

print("Done. Files:")
for fn in sorted(os.listdir(base)): print(" -", fn, os.path.getsize(os.path.join(base,fn)), "bytes")
