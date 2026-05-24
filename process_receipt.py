#!/usr/bin/env python3
"""
Receipt Processor — extract spending data from receipt images and export to JSON.
Usage: python3 process_receipt.py <receipt_image_path> [--output data/transactions.json]
"""

import json
import sys
import os
import uuid
from datetime import datetime

DATA_FILE = os.path.join(os.path.dirname(__file__), "data", "transactions.json")
RECEIPTS_DIR = os.path.join(os.path.dirname(__file__), "receipts")

CATEGORY_KEYWORDS = {
    "Groceries":     ["supermarket", "market", "grocery", "food", "fruit", "vegetable",
                      "meat", "dairy", "bread", "rice", "noodle", "milk", "egg",
                      "wellcome", "parknshop", "百佳", "惠康", "taste", "fusion",
                      "market place", "aeon", "一田", "yatta", "donki"],
    "Dining":        ["restaurant", "cafe", "coffee", "dining", "bar", "pizza",
                      "sushi", "dim sum", "noodle", "pho", "ramen", "mcdonald",
                      "starbucks", "pacific coffee", "茶餐廳", "酒樓", "快餐",
                      "deliveroo", "foodpanda", "keeta"],
    "Transport":     ["mtr", "bus", "taxi", "uber", "gogo", "ferry", "tram",
                      "octopus", "transport", "petrol", "gas", "parking",
                      "地鐵", "巴士", "的士"],
    "Shopping":      ["mall", "shop", "store", "boutique", "department",
                      "clothing", "shoes", "electronics", "computer", "phone",
                      "uniqlo", "muji", "ikea", "log-on", "citysuper",
                      "logon", "h&m", "zara"],
    "Entertainment": ["cinema", "movie", "game", "netflix", "spotify", "youtube",
                      "disney", "ocean park", "concert", "ticket", "book",
                      "hobby", "sport", "gym", "fitness"],
    "Utilities":     ["electric", "water", "gas", "clp", "hk electric",
                      "towngas", "internet", "broadband", "mobile", "phone bill",
                      "電費", "水費", "煤氣", "煤氣費", "上網"],
    "Health":        ["pharmacy", "medicine", "doctor", "clinic", "hospital",
                      "dental", "optical", "mannings", "watsons",
                      "萬寧", "屈臣氏", "藥", "診所"],
    "Housing":       ["rent", "mortgage", "management fee", "property",
                      "rental", "housing", "租金", "管理費", "樓", "按揭"],
    "Other":         []  # fallback
}


def load_data(data_path=None):
    path = data_path or DATA_FILE
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"transactions": [], "categories": list(CATEGORY_KEYWORDS.keys()), "last_updated": None}


def save_data(data, data_path=None):
    path = data_path or DATA_FILE
    data["last_updated"] = datetime.now().isoformat()
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def guess_category(store_name, item_names):
    """Guess spending category based on store name and item names."""
    combined = (store_name or "").lower()
    for item in item_names:
        combined += " " + item.lower()

    for category, keywords in CATEGORY_KEYWORDS.items():
        if category == "Other":
            continue
        for kw in keywords:
            if kw in combined:
                return category
    return "Other"


def add_transaction(data, date, store, items, total, payment="", receipt_ref="", notes=""):
    """Add a single transaction to the data."""
    transaction = {
        "id": uuid.uuid4().hex[:8],
        "date": date,
        "store": store,
        "items": [],
        "total": round(float(total), 2),
        "payment": payment,
        "receipt_ref": receipt_ref,
        "notes": notes
    }

    for item in items:
        if isinstance(item, dict):
            item_name = item.get("name", "")
            item_amount = float(item.get("amount", 0))
            item_category = item.get("category") or guess_category(store, [item_name])
        else:
            item_name = str(item)
            item_amount = 0
            item_category = guess_category(store, [item_name])

        transaction["items"].append({
            "name": item_name,
            "category": item_category,
            "amount": round(item_amount, 2)
        })

    # If no items have amounts, treat total as single item
    if all(i["amount"] == 0 for i in transaction["items"]):
        category = guess_category(store, [])
        transaction["items"] = [{
            "name": store or "Purchase",
            "category": category,
            "amount": transaction["total"]
        }]

    data["transactions"].append(transaction)
    return transaction


def print_summary(data):
    """Print a summary of all transactions."""
    txns = data["transactions"]
    if not txns:
        print("📭 No transactions yet.")
        return

    total_all = sum(t["total"] for t in txns)
    print(f"\n📊 Summary")
    print(f"   Total transactions: {len(txns)}")
    print(f"   Total spent: HK${total_all:,.2f}")

    # By category
    by_cat = {}
    for t in txns:
        for item in t["items"]:
            cat = item["category"]
            by_cat[cat] = by_cat.get(cat, 0) + item["amount"]

    print("\n   By category:")
    for cat, amt in sorted(by_cat.items(), key=lambda x: -x[1]):
        pct = (amt / total_all * 100) if total_all > 0 else 0
        print(f"     {cat:16s}  HK${amt:>10,.2f}  ({pct:.1f}%)")


# --- CLI Interface ---
if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 process_receipt.py <json_input_file | --interactive>")
        print("       Provide a JSON file with transaction data, or --interactive for manual entry.")
        sys.exit(1)

    arg = sys.argv[1]
    data = load_data()

    if arg == "--interactive":
        print("\n🧾 Manual Transaction Entry\n")
        date = input("Date (YYYY-MM-DD): ").strip() or datetime.now().strftime("%Y-%m-%d")
        store = input("Store name: ").strip()
        total = input("Total amount (HKD): ").strip()
        payment = input("Payment method [Octopus/Cash/Credit]: ").strip()
        notes = input("Notes (optional): ").strip()

        items = []
        while True:
            name = input("  Item name (or empty to finish): ").strip()
            if not name:
                break
            amt = input(f"    Amount for '{name}': ").strip()
            items.append({"name": name, "amount": float(amt) if amt else 0})

        add_transaction(data, date, store, items, total, payment, notes=notes)
        save_data(data)
        print(f"\n✅ Added! Total: HK${float(total):,.2f}")
        print_summary(data)

    else:
        # Load from JSON input file
        input_path = arg
        if not os.path.exists(input_path):
            print(f"❌ File not found: {input_path}")
            sys.exit(1)

        with open(input_path, "r", encoding="utf-8") as f:
            entries = json.load(f)

        if isinstance(entries, dict):
            entries = [entries]
        if not isinstance(entries, list):
            print("❌ JSON must be an array of transaction objects or a single object.")
            sys.exit(1)

        for entry in entries:
            add_transaction(
                data,
                date=entry.get("date", datetime.now().strftime("%Y-%m-%d")),
                store=entry.get("store", ""),
                items=entry.get("items", []),
                total=entry.get("total", 0),
                payment=entry.get("payment", ""),
                receipt_ref=entry.get("receipt_ref", ""),
                notes=entry.get("notes", "")
            )

        save_data(data)
        print(f"✅ Processed {len(entries)} transaction(s)")
        print_summary(data)
