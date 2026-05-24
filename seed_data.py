#!/usr/bin/env python3
"""Populate sample transaction data for testing."""
import json, os
from datetime import datetime, timedelta

DATA_FILE = os.path.join(os.path.dirname(__file__), "data", "transactions.json")
TODAY = datetime(2026, 5, 24)

sample = [
    {"date": "2026-05-18", "store": "Wellcome Supermarket", "total": 156.80, "payment": "Octopus",
     "items": [{"name": "Milk 1L", "amount": 25.50}, {"name": "Bread", "amount": 15.00}, {"name": "Eggs x12", "amount": 32.00}, {"name": "Chicken Breast", "amount": 45.30}, {"name": "Vegetables", "amount": 39.00}]},
    {"date": "2026-05-18", "store": "MTR", "total": 14.50, "payment": "Octopus",
     "items": [{"name": "MTR fare", "amount": 14.50}]},
    {"date": "2026-05-19", "store": "Starbucks", "total": 48.00, "payment": "Credit Card",
     "items": [{"name": "Latte Grande", "amount": 42.00}, {"name": "Cookie", "amount": 6.00}]},
    {"date": "2026-05-19", "store": "大家樂", "total": 52.00, "payment": "Octopus",
     "items": [{"name": "燒味飯", "amount": 42.00}, {"name": "凍檸茶", "amount": 10.00}]},
    {"date": "2026-05-20", "store": "ParknShop", "total": 234.60, "payment": "Credit Card",
     "items": [{"name": "Rice 5kg", "amount": 68.00}, {"name": "Cooking Oil", "amount": 45.90}, {"name": "Fruits", "amount": 52.00}, {"name": "Toilet Paper", "amount": 38.70}, {"name": "Shampoo", "amount": 30.00}]},
    {"date": "2026-05-20", "store": "Taxi", "total": 85.00, "payment": "Cash",
     "items": [{"name": "Taxi fare", "amount": 85.00}]},
    {"date": "2026-05-21", "store": "Mannings", "total": 128.00, "payment": "Alipay",
     "items": [{"name": "Vitamins", "amount": 78.00}, {"name": "Face mask x50", "amount": 50.00}]},
    {"date": "2026-05-21", "store": "譚仔三哥", "total": 68.00, "payment": "Octopus",
     "items": [{"name": "過橋米線", "amount": 58.00}, {"name": "凍飲", "amount": 10.00}]},
    {"date": "2026-05-22", "store": "Uniqlo", "total": 299.00, "payment": "Credit Card",
     "items": [{"name": "T-shirt x2", "amount": 158.00}, {"name": "Shorts", "amount": 141.00}]},
    {"date": "2026-05-22", "store": "MTR", "total": 28.00, "payment": "Octopus",
     "items": [{"name": "MTR fare", "amount": 28.00}]},
    {"date": "2026-05-23", "store": "CLP Power", "total": 485.00, "payment": "FPS",
     "items": [{"name": "Electricity bill", "amount": 485.00}]},
    {"date": "2026-05-23", "store": "Wellcome Supermarket", "total": 112.40, "payment": "Octopus",
     "items": [{"name": "Milk 1L", "amount": 25.50}, {"name": "Bread", "amount": 15.00}, {"name": "Snacks", "amount": 35.00}, {"name": "Drinks", "amount": 36.90}]},
    {"date": "2026-05-24", "store": "Starbucks", "total": 42.00, "payment": "Octopus",
     "items": [{"name": "Americano", "amount": 36.00}, {"name": "Muffin", "amount": 6.00}]},
    {"date": "2026-05-24", "store": "美心MX", "total": 45.00, "payment": "Octopus",
     "items": [{"name": "叉燒飯", "amount": 38.00}, {"name": "例湯", "amount": 7.00}]},
    {"date": "2026-05-24", "store": "Deliveroo", "total": 168.00, "payment": "Credit Card",
     "items": [{"name": "Sushi platter", "amount": 148.00}, {"name": "Delivery fee", "amount": 20.00}]},
]

CATEGORIES = ['Groceries','Dining','Transport','Shopping','Entertainment','Utilities','Health','Housing','Other']

def guess_category(store, item_names):
    combined = (store or '').lower() + ' ' + ' '.join(item_names).lower()
    kw = {
        'Groceries': ['supermarket','market','grocery','food','fruit','vegetable','meat','dairy','bread','rice','noodle','milk','egg','wellcome','parknshop','百佳','惠康','taste','fusion','aeon','一田','yatta','donki','citysuper'],
        'Dining': ['restaurant','cafe','coffee','dining','bar','pizza','sushi','dim sum','pho','ramen','mcdonald','mcd','starbucks','茶餐廳','酒樓','快餐','deliveroo','foodpanda','keeta','大家樂','大快活','美心','譚仔','太興','mx'],
        'Transport': ['mtr','bus','taxi','uber','gogo','ferry','tram','octopus','transport','petrol','gas','parking','地鐵','巴士','的士','隧道'],
        'Shopping': ['mall','shop','store','boutique','department','clothing','shoes','electronics','computer','phone','uniqlo','muji','ikea','log-on','h&m','zara','sogo','先施','優衣庫','無印良品'],
        'Entertainment': ['cinema','movie','game','netflix','spotify','youtube','disney','ocean park','concert','ticket','book','hobby','sport','gym','fitness','戲院','電影'],
        'Utilities': ['electric','water','gas','clp','hk electric','towngas','internet','broadband','mobile','電費','水費','煤氣','上網'],
        'Health': ['pharmacy','medicine','doctor','clinic','hospital','dental','optical','mannings','watsons','萬寧','屈臣氏','藥','診所','醫生'],
        'Housing': ['rent','mortgage','management fee','property','rental','housing','租金','管理費','樓','按揭'],
    }
    for cat, kws in kw.items():
        if any(k in combined for k in kws):
            return cat
    return 'Other'

txns = []
for i, s in enumerate(sample):
    item_names = [it['name'] for it in s['items']]
    items = []
    for it in s['items']:
        cat = guess_category(s['store'], [it['name']])
        items.append({"name": it['name'], "category": cat, "amount": it['amount']})

    txns.append({
        "id": f"demo{1000+len(txns)}",
        "date": s['date'],
        "store": s['store'],
        "items": items,
        "total": s['total'],
        "payment": s['payment'],
        "receipt_ref": "",
        "notes": ""
    })

data = {
    "transactions": txns,
    "categories": CATEGORIES,
    "last_updated": datetime.now().isoformat()
}

with open(DATA_FILE, 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2, ensure_ascii=False)

print(f"✅ Added {len(txns)} sample transactions")
total = sum(t['total'] for t in txns)
print(f"   Total: HK${total:,.2f}")
print(f"   Date range: {txns[-1]['date']} → {txns[0]['date']}")
