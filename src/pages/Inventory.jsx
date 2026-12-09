import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    addDoc,
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    runTransaction,
    serverTimestamp,
    updateDoc,
    where,
} from "firebase/firestore";
import { auth, db } from "../firebase";
import PageLoader from "../components/PageLoader";
import "./Inventory.css";

const CATEGORIES = ["gold", "silver", "diamond", "other"];
const PURITY_OPTIONS = {
    gold: ["24K", "23K", "22K", "20K", "18K", "14K", "10K", "9K"],
    silver: ["999", "958", "925", "900", "835", "800"],
    diamond: ["VVS1", "VVS2", "VS1", "VS2", "SI1", "SI2", "I1", "I2"],
    other: ["Standard", "Custom"],
};
const ICONS = {
    gold: "◇",
    silver: "◈",
    diamond: "✧",
    other: "▦",
};

const TEXT = {
    hi: {
        title: "इन्वेंटरी", subtitle: "अपने सभी आभूषण स्टॉक का प्रबंधन करें",
        dashboard: "डैशबोर्ड", addItem: "नया आइटम जोड़ें", refresh: "रिफ्रेश",
        totalItems: "कुल आइटम", goldItems: "कुल सोने के आइटम", silverItems: "कुल चाँदी के आइटम", purityBreakdown: "शुद्धता के अनुसार स्टॉक", stockWeight: "कुल नेट वजन", stockValue: "स्टॉक वैल्यू",
        lowStock: "कम स्टॉक", search: "नाम, SKU, HUID या बारकोड खोजें...",
        all: "सभी", gold: "सोना", silver: "चाँदी", diamond: "डायमंड", other: "अन्य",
        products: "स्टॉक आइटम", ledger: "स्टॉक लेजर", name: "आइटम का नाम",
        sku: "SKU कोड", category: "कैटेगरी", purity: "शुद्धता", quantity: "मात्रा (पीस)",
        gross: "ग्रॉस वजन (g)", stone: "स्टोन वजन (g)", net: "नेट मेटल वजन (g)",
        hsn: "HSN कोड", huid: "HUID नंबर", purchaseRate: "खरीद दर (₹/g)",
        sellingRate: "बिक्री दर (₹/g)", making: "मेकिंग चार्ज (₹)", minStock: "कम स्टॉक अलर्ट",
        description: "विवरण", save: "सेव करें", cancel: "रद्द करें", edit: "एडिट",
        archive: "आर्काइव", actions: "एक्शन", status: "स्थिति", inStock: "उपलब्ध",
        low: "कम स्टॉक", out: "स्टॉक खत्म", archived: "आर्काइव", noItems: "अभी कोई स्टॉक आइटम नहीं है",
        addFirst: "पहला आइटम जोड़ें", stockIn: "स्टॉक इन", stockOut: "स्टॉक आउट",
        returnStock: "रिटर्न", adjustment: "एडजस्टमेंट", movement: "स्टॉक मूवमेंट",
        direction: "दिशा", add: "जोड़ें", remove: "घटाएँ", movementQty: "पीस की संख्या",
        movementGross: "ग्रॉस वजन (g)", note: "नोट / रेफरेंस", submitMovement: "मूवमेंट सेव करें",
        date: "तारीख", type: "टाइप", item: "आइटम", changeQty: "पीस बदलाव",
        changeWeight: "वजन बदलाव", noTransactions: "अभी कोई स्टॉक मूवमेंट नहीं है",
        loading: "इन्वेंटरी लोड हो रही है...", loadError: "इन्वेंटरी लोड नहीं हो सकी। Firestore permissions जाँचें।",
        saveError: "डेटा सेव नहीं हुआ। Firestore rules और connection जाँचें।",
        required: "आइटम का नाम और कैटेगरी आवश्यक हैं।", invalidNumbers: "कृपया सही मात्रा और वजन दर्ज करें।",
        stockError: "उपलब्ध स्टॉक से अधिक मात्रा घटाई नहीं जा सकती।",
        confirmArchive: "इस आइटम को आर्काइव करना है? इसका पुराना लेजर सुरक्षित रहेगा।",
        archivedSuccess: "आइटम आर्काइव हो गया।", saved: "आइटम सेव हो गया।",
        movementSaved: "स्टॉक मूवमेंट सेव हो गया।", activeOnly: "सक्रिय आइटम",
        includeArchived: "आर्काइव सहित", allStatus: "सभी स्थितियाँ", close: "बंद करें",
        noDescription: "कोई विवरण नहीं", valuationNote: "अनुमानित खरीद लागत के आधार पर",
        selectItem: "आइटम चुनें", choose: "चुनें", lowAlert: "रीऑर्डर की आवश्यकता",
        billThisItem: "बिल बनाएँ", unavailableForBilling: "इस कैटेगरी की बिलिंग अभी उपलब्ध नहीं है",
        analyticsTitle: "स्टॉक एनालिटिक्स", analyticsSubtitle: "आपके लाइव स्टॉक और लेजर पर आधारित", categoryMix: "कैटेगरी के अनुसार स्टॉक", movementTrend: "स्टॉक मूवमेंट ट्रेंड", lastSixMonths: "पिछले 6 महीने", stockHealth: "स्टॉक हेल्थ", healthy: "पर्याप्त स्टॉक", reorder: "रीऑर्डर करें", outOfStock: "स्टॉक खत्म", topValue: "सबसे अधिक स्टॉक वैल्यू", netMovement: "नेट मूवमेंट", stockInLabel: "स्टॉक इन", stockOutLabel: "स्टॉक आउट", noMovementData: "इस अवधि में कोई मूवमेंट रिकॉर्ड नहीं है", noAnalyticsData: "एनालिसिस के लिए अभी पर्याप्त स्टॉक डेटा नहीं है",
    },
    en: {
        title: "Inventory", subtitle: "Manage and monitor your jewellery stock",
        dashboard: "Dashboard", addItem: "Add New Item", refresh: "Refresh",
        totalItems: "Total Items", goldItems: "Gold Items", silverItems: "Silver Items", purityBreakdown: "Stock by Purity", stockWeight: "Net Stock Weight", stockValue: "Stock Valuation",
        lowStock: "Low Stock", search: "Search name, SKU, HUID or barcode...",
        all: "All", gold: "Gold", silver: "Silver", diamond: "Diamond", other: "Other",
        products: "Stock Items", ledger: "Stock Ledger", name: "Item Name",
        sku: "SKU Code", category: "Category", purity: "Purity", quantity: "Quantity (pcs)",
        gross: "Gross Weight (g)", stone: "Stone Weight (g)", net: "Net Metal Weight (g)",
        hsn: "HSN Code", huid: "HUID Number", purchaseRate: "Purchase Rate (₹/g)",
        sellingRate: "Selling Rate (₹/g)", making: "Making Charges (₹)", minStock: "Low Stock Alert",
        description: "Description", save: "Save Item", cancel: "Cancel", edit: "Edit",
        archive: "Archive", actions: "Actions", status: "Status", inStock: "In Stock",
        low: "Low Stock", out: "Out of Stock", archived: "Archived", noItems: "No inventory items yet",
        addFirst: "Add your first item", stockIn: "Stock In", stockOut: "Stock Out",
        returnStock: "Return", adjustment: "Adjustment", movement: "Stock Movement",
        direction: "Direction", add: "Add", remove: "Remove", movementQty: "Piece quantity",
        movementGross: "Gross weight (g)", note: "Note / Reference", submitMovement: "Save Movement",
        date: "Date", type: "Type", item: "Item", changeQty: "Quantity Change",
        changeWeight: "Weight Change", noTransactions: "No stock movements recorded yet",
        loading: "Loading inventory...", loadError: "Could not load inventory. Check Firestore permissions.",
        saveError: "Could not save data. Check Firestore rules and connection.",
        required: "Item name and category are required.", invalidNumbers: "Enter valid quantity and weight values.",
        stockError: "Cannot remove more stock than is currently available.",
        confirmArchive: "Archive this item? Its historical ledger will be preserved.",
        archivedSuccess: "Item archived.", saved: "Item saved.",
        movementSaved: "Stock movement saved.", activeOnly: "Active Items",
        includeArchived: "Include Archived", allStatus: "All Statuses", close: "Close",
        noDescription: "No description", valuationNote: "Based on estimated purchase cost",
        selectItem: "Select Item", choose: "Choose", lowAlert: "Reorder required",
        billThisItem: "Create Bill", unavailableForBilling: "Billing is not available for this category yet",
        analyticsTitle: "Stock Analytics", analyticsSubtitle: "Live insights from your stock and ledger", categoryMix: "Stock by Category", movementTrend: "Stock Movement Trend", lastSixMonths: "Last 6 months", stockHealth: "Stock Health", healthy: "Healthy stock", reorder: "Reorder", outOfStock: "Out of stock", topValue: "Highest Stock Valuation", netMovement: "Net movement", stockInLabel: "Stock In", stockOutLabel: "Stock Out", noMovementData: "No stock movements recorded in this period", noAnalyticsData: "Not enough stock data available for analysis yet",
    },
};

const EMPTY_FORM = {
    name: "", sku: "", category: "gold", purity: "22K",
    quantity: "0", grossWeight: "0", stoneWeight: "0",
    hsnCode: "", huid: "", purchaseRate: "", sellingRate: "",
    makingCharges: "", minStock: "1", description: "", icon: "◇",
};

const number = (value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
};

const dateValue = (value) => {
    if (!value) return null;
    if (typeof value.toDate === "function") return value.toDate();
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const money = (value) =>
    `₹${number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const weight = (value) =>
    `${number(value).toLocaleString("en-IN", { maximumFractionDigits: 3 })} g`;

function Inventory() {
    const navigate = useNavigate();
    const [user, setUser] = useState(() => auth.currentUser);
    const [language, setLanguage] = useState(() =>
        localStorage.getItem("billbox-language") === "en" ? "en" : "hi"
    );
    const [theme, setTheme] = useState(() =>
        localStorage.getItem("billbox-theme") === "light" ? "light" : "dark"
    );
    const [shop, setShop] = useState(null);
    const [items, setItems] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("all");
    const [statusFilter, setStatusFilter] = useState("active");
    const [activeTab, setActiveTab] = useState("items");
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [movementItem, setMovementItem] = useState(null);
    const [movementType, setMovementType] = useState("in");
    const [movementDirection, setMovementDirection] = useState("add");
    const [movementQty, setMovementQty] = useState("1");
    const [movementGross, setMovementGross] = useState("");
    const [movementStone, setMovementStone] = useState("0");
    const [movementNote, setMovementNote] = useState("");
    const [movementSaving, setMovementSaving] = useState(false);

    const t = TEXT[language];
    const uid = user?.uid || "";

    useEffect(() => {
        const sync = (event) => {
            const nextTheme = event.detail?.theme;
            const nextLanguage = event.detail?.language;
            if (nextTheme === "light" || nextTheme === "dark") setTheme(nextTheme);
            if (nextLanguage === "hi" || nextLanguage === "en") setLanguage(nextLanguage);
        };
        const storageSync = () => {
            setTheme(localStorage.getItem("billbox-theme") === "light" ? "light" : "dark");
            setLanguage(localStorage.getItem("billbox-language") === "en" ? "en" : "hi");
        };
        window.addEventListener("billbox-preferences-change", sync);
        window.addEventListener("storage", storageSync);
        return () => {
            window.removeEventListener("billbox-preferences-change", sync);
            window.removeEventListener("storage", storageSync);
        };
    }, []);

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        document.documentElement.dataset.language = language;
    }, [theme, language]);

    const loadInventory = useCallback(async (refresh = false) => {
        if (!uid) {
            setLoading(false);
            setError(language === "hi" ? "कृपया दोबारा लॉगिन करें।" : "Please sign in again.");
            return;
        }
        if (refresh) setRefreshing(true);
        else setLoading(true);
        setError("");
        try {
            const [shopSnap, itemSnap, transactionSnap] = await Promise.all([
                getDoc(doc(db, "shops", uid)),
                getDocs(query(collection(db, "inventoryItems"), where("shopId", "==", uid))),
                getDocs(query(collection(db, "inventoryTransactions"), where("shopId", "==", uid))),
            ]);
            if (!shopSnap.exists()) throw new Error("SHOP_PROFILE_NOT_FOUND");
            setShop(shopSnap.data());
            setItems(itemSnap.docs.map((entry) => ({ id: entry.id, ...entry.data() })));
            setTransactions(
                transactionSnap.docs
                    .map((entry) => ({ id: entry.id, ...entry.data() }))
                    .sort((a, b) => (dateValue(b.createdAt)?.getTime() || 0) - (dateValue(a.createdAt)?.getTime() || 0))
            );
        } catch (err) {
            console.error("Inventory load error:", err);
            setError(t.loadError);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [uid, language, t.loadError]);

    useEffect(() => {
        loadInventory();
    }, [loadInventory]);

    const openNewItem = () => {
        setEditing(null);
        setForm(EMPTY_FORM);
        setFormOpen(true);
    };

    const openEditItem = (item) => {
        setEditing(item);
        setForm({
            name: item.name || "",
            sku: item.sku || "",
            category: item.category || "gold",
            purity: item.purity || "",
            quantity: String(item.availableQuantity ?? item.quantity ?? 0),
            grossWeight: String(item.availableGrossWeight ?? item.grossWeight ?? 0),
            stoneWeight: String(item.availableStoneWeight ?? item.stoneWeight ?? 0),
            hsnCode: item.hsnCode || "",
            huid: item.huid || "",
            purchaseRate: String(item.purchaseRate ?? ""),
            sellingRate: String(item.sellingRate ?? ""),
            makingCharges: String(item.makingCharges ?? ""),
            minStock: String(item.minStock ?? 1),
            description: item.description || "",
            icon: item.icon || ICONS[item.category] || "▦",
        });
        setFormOpen(true);
    };

    const saveItem = async (event) => {
        event.preventDefault();
        if (!uid || saving) return;
        if (!form.name.trim() || !form.category) {
            setError(t.required);
            return;
        }
        const qty = number(form.quantity);
        const gross = number(form.grossWeight);
        const stones = number(form.stoneWeight);
        const net = gross - stones;
        if ([qty, gross, stones, number(form.minStock)].some((n) => n < 0) || stones > gross) {
            setError(t.invalidNumbers);
            return;
        }
        if (editing && (qty !== number(editing.availableQuantity) || gross !== number(editing.availableGrossWeight))) {
            setError(language === "hi"
                ? "मौजूदा स्टॉक बदलने के लिए Stock Movement का उपयोग करें।"
                : "Use Stock Movement to change existing stock quantities.");
            return;
        }
        setSaving(true);
        setError("");
        setNotice("");
        try {
            const now = serverTimestamp();
            const payload = {
                shopId: uid,
                ownerId: uid,
                name: form.name.trim(),
                sku: form.sku.trim() || `BB-${Date.now().toString(36).toUpperCase()}`,
                category: form.category,
                purity: form.purity.trim(),
                hsnCode: form.hsnCode.trim(),
                huid: form.huid.trim(),
                purchaseRate: number(form.purchaseRate),
                sellingRate: number(form.sellingRate),
                makingCharges: number(form.makingCharges),
                minStock: number(form.minStock),
                stoneWeight: stones,
                description: form.description.trim(),
                icon: form.icon || ICONS[form.category],
                updatedAt: now,
                updatedBy: uid,
            };
            if (editing) {
                await updateDoc(doc(db, "inventoryItems", editing.id), payload);
            } else {
                const itemRef = doc(collection(db, "inventoryItems"));
                const logRef = doc(collection(db, "inventoryTransactions"));
                await runTransaction(db, async (transaction) => {
                    transaction.set(itemRef, {
                        ...payload,
                        quantity: qty,
                        grossWeight: gross,
                        netWeight: net,
                        availableQuantity: qty,
                        availableGrossWeight: gross,
                        availableStoneWeight: stones,
                        availableNetWeight: net,
                        status: "active",
                        createdAt: now,
                        createdBy: uid,
                    });
                    if (qty > 0 || gross > 0) {
                        transaction.set(logRef, {
                            shopId: uid,
                            ownerId: uid,
                            itemId: itemRef.id,
                            itemName: payload.name,
                            sku: payload.sku,
                            type: "opening",
                            quantityChange: qty,
                            grossWeightChange: gross,
                            stoneWeightChange: stones,
                            netWeightChange: net,
                            note: "Opening stock",
                            createdAt: now,
                            createdBy: uid,
                        });
                    }
                });
            }
            setFormOpen(false);
            setNotice(t.saved);
            await loadInventory(true);
        } catch (err) {
            console.error("Inventory save error:", err);
            setError(t.saveError);
        } finally {
            setSaving(false);
        }
    };

    const saveMovement = async (event) => {
        event.preventDefault();
        if (!movementItem || movementSaving || !uid) return;
        const qty = number(movementQty);
        const gross = number(movementGross);
        const stones = number(movementStone);
        if (qty <= 0 || gross < 0 || stones < 0 || stones > gross) {
            setError(t.invalidNumbers);
            return;
        }
        const sign = movementType === "out" || (movementType === "adjustment" && movementDirection === "remove") ? -1 : 1;
        const qtyDelta = qty * sign;
        const grossDelta = gross * sign;
        const currentQty = number(movementItem.availableQuantity);
        const currentGross = number(movementItem.availableGrossWeight);
        const currentStone = number(movementItem.availableStoneWeight);
        const stoneDelta = stones * sign;
        const nextQty = currentQty + qtyDelta;
        const nextGross = currentGross + grossDelta;
        const nextStone = currentStone + stoneDelta;
        const nextNet = nextGross - nextStone;
        if (nextQty < 0 || nextGross < 0 || nextNet < 0) {
            setError(t.stockError);
            return;
        }

        setMovementSaving(true);
        setError("");
        setNotice("");
        try {
            const itemRef = doc(db, "inventoryItems", movementItem.id);
            const logRef = doc(collection(db, "inventoryTransactions"));
            await runTransaction(db, async (transaction) => {
                const fresh = await transaction.get(itemRef);
                if (!fresh.exists()) throw new Error("ITEM_NOT_FOUND");
                const data = fresh.data();
                const freshQty = number(data.availableQuantity);
                const freshGross = number(data.availableGrossWeight);
                const freshNet = number(data.availableNetWeight);
                const freshStone = number(data.availableStoneWeight);
                const updatedQty = freshQty + qtyDelta;
                const updatedGross = freshGross + grossDelta;
                const updatedStone = freshStone + stoneDelta;
                const updatedNet = updatedGross - updatedStone;
                if (updatedQty < 0 || updatedGross < 0 || updatedStone < 0 || updatedNet < 0) throw new Error("INSUFFICIENT_STOCK");
                transaction.update(itemRef, {
                    availableQuantity: updatedQty,
                    availableGrossWeight: updatedGross,
                    availableStoneWeight: updatedStone,
                    availableNetWeight: updatedNet,
                    updatedAt: serverTimestamp(),
                    updatedBy: uid,
                });
                transaction.set(logRef, {
                    shopId: uid,
                    ownerId: uid,
                    itemId: movementItem.id,
                    itemName: data.name || movementItem.name,
                    sku: data.sku || "",
                    type: movementType,
                    direction: sign > 0 ? "in" : "out",
                    quantityChange: qtyDelta,
                    grossWeightChange: grossDelta,
                    stoneWeightChange: stoneDelta,
                    netWeightChange: updatedNet - freshNet,
                    note: movementNote.trim(),
                    createdAt: serverTimestamp(),
                    createdBy: uid,
                });
            });
            setMovementItem(null);
            setMovementQty("1");
            setMovementGross("");
            setMovementStone("0");
            setMovementNote("");
            setNotice(t.movementSaved);
            await loadInventory(true);
        } catch (err) {
            console.error("Stock movement error:", err);
            setError(err.message === "INSUFFICIENT_STOCK" ? t.stockError : t.saveError);
        } finally {
            setMovementSaving(false);
        }
    };

    const archiveItem = async (item) => {
        if (!window.confirm(t.confirmArchive)) return;
        try {
            await updateDoc(doc(db, "inventoryItems", item.id), {
                status: "archived",
                archivedAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                updatedBy: uid,
            });
            setNotice(t.archivedSuccess);
            await loadInventory(true);
        } catch (err) {
            console.error("Archive item error:", err);
            setError(t.saveError);
        }
    };

    const filteredItems = useMemo(() => {
        const term = search.trim().toLowerCase();
        return items.filter((item) => {
            const matchesCategory = category === "all" || item.category === category;
            const archived = item.status === "archived";
            const matchesStatus = statusFilter === "all" || (statusFilter === "archived" ? archived : !archived);
            const matchesSearch = !term || [item.name, item.sku, item.huid, item.hsnCode, item.purity]
                .some((value) => String(value || "").toLowerCase().includes(term));
            return matchesCategory && matchesStatus && matchesSearch;
        }).sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    }, [items, category, statusFilter, search]);

    const stats = useMemo(() => {
        const active = items.filter((item) => item.status !== "archived");
        const gold = active.filter((item) => item.category === "gold");
        const silver = active.filter((item) => item.category === "silver");
        const low = active.filter((item) => number(item.availableQuantity) <= number(item.minStock));
        const purityMap = active.reduce((map, item) => {
            const key = `${item.category || "other"}|${String(item.purity || "Unspecified").trim()}`;
            if (!map[key]) map[key] = { category: item.category || "other", purity: String(item.purity || "Unspecified").trim(), items: 0, quantity: 0, netWeight: 0 };
            map[key].items += 1;
            map[key].quantity += number(item.availableQuantity);
            map[key].netWeight += number(item.availableNetWeight);
            return map;
        }, {});
        return {
            count: active.length, goldCount: gold.length, silverCount: silver.length,
            goldQty: gold.reduce((sum, item) => sum + number(item.availableQuantity), 0),
            silverQty: silver.reduce((sum, item) => sum + number(item.availableQuantity), 0),
            low: low.length,
            weight: active.reduce((sum, item) => sum + number(item.availableNetWeight), 0),
            value: active.reduce((sum, item) => sum + number(item.availableNetWeight) * number(item.purchaseRate), 0),
            purity: Object.values(purityMap).sort((a, b) => a.category.localeCompare(b.category) || a.purity.localeCompare(b.purity)),
        };
    }, [items]);

    const analytics = useMemo(() => {
        const active = items.filter((item) => item.status !== "archived");
        const categoryRows = CATEGORIES.map((key) => {
            const group = active.filter((item) => item.category === key);
            return {
                key,
                count: group.length,
                quantity: group.reduce((sum, item) => sum + number(item.availableQuantity), 0),
                netWeight: group.reduce((sum, item) => sum + number(item.availableNetWeight), 0),
                value: group.reduce((sum, item) => sum + number(item.availableNetWeight) * number(item.purchaseRate), 0),
            };
        }).filter((row) => row.count > 0);

        const now = new Date();
        const months = Array.from({ length: 6 }, (_, index) => {
            const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
            return { key: `${date.getFullYear()}-${date.getMonth()}`, label: date.toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", { month: "short" }), incoming: 0, outgoing: 0, incomingWeight: 0, outgoingWeight: 0 };
        });
        const monthMap = new Map(months.map((month) => [month.key, month]));
        transactions.forEach((entry) => {
            const date = dateValue(entry.createdAt);
            if (!date) return;
            const month = monthMap.get(`${date.getFullYear()}-${date.getMonth()}`);
            if (!month) return;
            const qty = Math.abs(number(entry.quantityChange));
            const gross = Math.abs(number(entry.netWeightChange ?? entry.grossWeightChange));
            const isOut = entry.direction === "out" || number(entry.quantityChange) < 0 || ["out", "sale"].includes(String(entry.type || "").toLowerCase());
            if (isOut) { month.outgoing += qty; month.outgoingWeight += gross; }
            else { month.incoming += qty; month.incomingWeight += gross; }
        });

        const low = active.filter((item) => number(item.availableQuantity) > 0 && number(item.availableQuantity) <= number(item.minStock));
        const out = active.filter((item) => number(item.availableQuantity) <= 0);
        const healthy = active.filter((item) => number(item.availableQuantity) > number(item.minStock));
        const topItems = [...active].map((item) => ({ ...item, estimatedValue: number(item.availableNetWeight) * number(item.purchaseRate) }))
            .sort((a, b) => b.estimatedValue - a.estimatedValue).slice(0, 5);
        const purityRows = Object.values(active.reduce((map, item) => {
            const key = `${item.category || "other"}|${String(item.purity || "Unspecified").trim()}`;
            if (!map[key]) map[key] = { key, category: item.category || "other", purity: String(item.purity || "Unspecified").trim(), quantity: 0, netWeight: 0, value: 0, count: 0 };
            map[key].quantity += number(item.availableQuantity);
            map[key].netWeight += number(item.availableNetWeight);
            map[key].value += number(item.availableNetWeight) * number(item.purchaseRate);
            map[key].count += 1;
            return map;
        }, {})).sort((a, b) => b.netWeight - a.netWeight).slice(0, 8);
        const grossWeight = active.reduce((sum, item) => sum + number(item.availableGrossWeight), 0);
        const stoneWeight = active.reduce((sum, item) => sum + number(item.availableStoneWeight), 0);
        const netWeight = active.reduce((sum, item) => sum + number(item.availableNetWeight), 0);
        const missingRateCount = active.filter((item) => number(item.purchaseRate) <= 0 && number(item.availableNetWeight) > 0).length;
        const missingSkuCount = active.filter((item) => !String(item.sku || "").trim()).length;
        const recentTransactions = transactions.filter((entry) => {
            const date = dateValue(entry.createdAt);
            return date && date.getTime() >= Date.now() - 30 * 24 * 60 * 60 * 1000;
        });
        const recentIn = recentTransactions.filter((entry) => entry.direction !== "out" && number(entry.quantityChange) >= 0)
            .reduce((sum, entry) => sum + Math.abs(number(entry.quantityChange)), 0);
        const recentOut = recentTransactions.filter((entry) => entry.direction === "out" || number(entry.quantityChange) < 0)
            .reduce((sum, entry) => sum + Math.abs(number(entry.quantityChange)), 0);
        return {
            categoryRows, months, lowCount: low.length, outCount: out.length,
            healthyCount: healthy.length, topItems, movementCount: transactions.length,
            purityRows, grossWeight, stoneWeight, netWeight, missingRateCount,
            missingSkuCount, recentIn, recentOut, recentTransactionCount: recentTransactions.length,
        };
    }, [items, transactions, language]);

    const formatDate = (value) => {
        const date = dateValue(value);
        return date ? date.toLocaleString(language === "hi" ? "hi-IN" : "en-IN", {
            day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
        }) : "—";
    };

    const sendToBilling = (item) => {
        if (!["gold", "silver"].includes(item.category)) {
            setError(t.unavailableForBilling);
            return;
        }
        const availableQty = number(item.availableQuantity);
        const availableNet = number(item.availableNetWeight);
        if (availableQty <= 0 || availableNet <= 0) {
            setError(language === "hi" ? "इस आइटम का उपलब्ध स्टॉक नहीं है।" : "This item has no available stock.");
            return;
        }
        navigate("/new-bill", {
            state: {
                inventoryItem: {
                    id: item.id,
                    name: item.name || "",
                    category: item.category,
                    purity: item.purity || "",
                    sku: item.sku || "",
                    hsnCode: item.hsnCode || "",
                    huid: item.huid || "",
                    sellingRate: number(item.sellingRate),
                    makingCharges: number(item.makingCharges),
                    availableQuantity: availableQty,
                    availableNetWeight: availableNet,
                    weightPerPiece: availableNet / availableQty,
                },
            },
        });
    };

    const startMovement = (item, type) => {
        setMovementItem(item);
        setMovementType(type);
        setMovementDirection(type === "out" ? "remove" : "add");
        setMovementQty("1");
        setMovementGross("");
        setMovementStone("0");
        setMovementNote("");
        setError("");
    };

    if (loading) {
        return <PageLoader loading={true} message={t.loading} fullScreen={true} />;
    }

    return (
        <main className={`inventory-page ${theme === "light" ? "inventory-light" : "inventory-dark"}`}>
            <div className="inventory-shell">
                <header className="sales-header inventory-sales-header">
                    <div className="sales-brand">
                        {shop?.logoUrl ? (
                            <img src={shop.logoUrl} alt={shop?.shopName || "BillBox"} onError={(event) => { event.currentTarget.style.display = "none"; }} />
                        ) : (
                            <div className="sales-brand-fallback">{String(shop?.shopName || "B").trim().charAt(0).toUpperCase()}</div>
                        )}
                        <div>
                            <span>{shop?.shopName || "BillBox"}</span>
                            <strong>{language === "hi" ? "इन्वेंटरी प्रबंधन" : "INVENTORY MANAGEMENT"}</strong>
                        </div>
                    </div>
                    <div className="inventory-header-actions">
                        <button
                            type="button"
                            className="sales-back"
                            onClick={() => navigate("/dashboard")}
                        >
                            ← {language === "hi" ? "डैशबोर्ड" : "Dashboard"}
                        </button>
                    </div>
                </header>
                <section className="inventory-page-heading">
                    <div className="inventory-heading-copy">
                        <div className="inventory-eyebrow">{language === "hi" ? "बिज़नेस ऑपरेशन्स" : "BUSINESS OPERATIONS"}</div>
                        <h1>{t.title}</h1>
                        <p>{t.subtitle}</p>
                    </div>
                    <div className="inventory-hero-actions">
                        <button className="inv-btn inv-btn-quiet" type="button" onClick={() => loadInventory(true)} disabled={refreshing}>
                            {refreshing ? "…" : "↻"} {t.refresh}
                        </button>
                        <button className="inv-btn inv-btn-primary" type="button" onClick={openNewItem}>＋ {t.addItem}</button>
                    </div>
                </section>

                {(error || notice) && (
                    <div className={`inv-alert ${error ? "is-error" : "is-success"}`} role="status">
                        <span>{error || notice}</span>
                        <button type="button" onClick={() => { setError(""); setNotice(""); }} aria-label={t.close}>×</button>
                    </div>
                )}

                <section className="inventory-stats inventory-stats-primary">
                    <article className="inv-stat-card"><span className="inv-stat-icon">▦</span><span className="inv-stat-label">{t.totalItems}</span><strong>{stats.count.toLocaleString("en-IN")}</strong><small>{t.activeOnly}</small></article>
                    <article className="inv-stat-card inv-stat-gold"><span className="inv-stat-icon">◇</span><span className="inv-stat-label">{t.goldItems}</span><strong>{stats.goldCount.toLocaleString("en-IN")}</strong><small>{stats.goldQty.toLocaleString("en-IN")} {language === "hi" ? "पीस उपलब्ध" : "pieces available"}</small></article>
                    <article className="inv-stat-card inv-stat-silver"><span className="inv-stat-icon">◈</span><span className="inv-stat-label">{t.silverItems}</span><strong>{stats.silverCount.toLocaleString("en-IN")}</strong><small>{stats.silverQty.toLocaleString("en-IN")} {language === "hi" ? "पीस उपलब्ध" : "pieces available"}</small></article>
                    <article className="inv-stat-card"><span className="inv-stat-icon">!</span><span className="inv-stat-label">{t.lowStock}</span><strong>{stats.low.toLocaleString("en-IN")}</strong><small>{t.lowAlert}</small></article>
                </section>
                <section className="inventory-stats inventory-stats-secondary">
                    <article className="inv-stat-card inv-stat-wide"><div><span className="inv-stat-label">{t.stockWeight}</span><strong>{weight(stats.weight)}</strong><small>{t.net}</small></div><div className="inv-stat-divider" /><div><span className="inv-stat-label">{t.stockValue}</span><strong>{money(stats.value)}</strong><small>{t.valuationNote}</small></div></article>
                </section>
                <section className="inv-analytics-section">
                    <div className="inv-analytics-heading">
                        <div><span className="inventory-eyebrow">{t.analyticsTitle}</span><h2>{t.analyticsSubtitle}</h2></div>
                        <span className="inv-live-indicator"><i /> {language === "hi" ? "लाइव डेटा" : "LIVE DATA"}</span>
                    </div>
                    <div className="inv-analytics-grid">
                        <article className="inv-analytics-card inv-category-chart">
                            <div className="inv-chart-title"><div><h3>{t.categoryMix}</h3><p>{language === "hi" ? "वर्तमान उपलब्ध नेट वजन" : "Current available net weight"}</p></div></div>
                            {analytics.categoryRows.length ? <div className="inv-category-bars">{analytics.categoryRows.map((row) => {
                                const max = Math.max(...analytics.categoryRows.map((entry) => entry.netWeight), 0.001);
                                const percent = Math.max(2, (row.netWeight / max) * 100);
                                return <div className="inv-category-bar-row" key={row.key}><div className="inv-category-bar-label"><span>{t[row.key] || row.key}</span><strong>{weight(row.netWeight)}</strong></div><div className="inv-bar-track"><span className={`inv-bar-fill ${row.key}`} style={{ width: `${percent}%` }} /></div><small>{row.count} {language === "hi" ? "आइटम" : "items"} · {row.quantity} {language === "hi" ? "पीस" : "pcs"}</small></div>;
                            })}</div> : <div className="inv-chart-empty">{t.noAnalyticsData}</div>}
                        </article>
                        <article className="inv-analytics-card inv-movement-chart">
                            <div className="inv-chart-title"><div><h3>{t.movementTrend}</h3><p>{t.lastSixMonths} · {language === "hi" ? "पीस के आधार पर" : "by pieces"}</p></div><div className="inv-chart-legend"><span><i className="in" />{t.stockInLabel}</span><span><i className="out" />{t.stockOutLabel}</span></div></div>
                            {analytics.months.some((month) => month.incoming || month.outgoing) ? <div className="inv-month-chart">{analytics.months.map((month) => {
                                const max = Math.max(...analytics.months.map((entry) => Math.max(entry.incoming, entry.outgoing)), 1);
                                return <div className="inv-month-column" key={month.key}><div className="inv-month-bars"><span className="inv-month-bar in" style={{ height: `${Math.max(month.incoming ? 4 : 0, month.incoming / max * 100)}%` }} title={`${t.stockInLabel}: ${month.incoming}`} /><span className="inv-month-bar out" style={{ height: `${Math.max(month.outgoing ? 4 : 0, month.outgoing / max * 100)}%` }} title={`${t.stockOutLabel}: ${month.outgoing}`} /></div><small>{month.label}</small></div>;
                            })}</div> : <div className="inv-chart-empty">{t.noMovementData}</div>}
                        </article>
                        <article className="inv-analytics-card inv-health-card">
                            <div className="inv-chart-title"><div><h3>{t.stockHealth}</h3><p>{language === "hi" ? "रीऑर्डर सीमा के आधार पर" : "Based on each item's reorder level"}</p></div></div>
                            <div className="inv-health-total"><strong>{stats.count}</strong><span>{t.totalItems}</span></div>
                            <div className="inv-health-stacked"><span className="healthy" style={{ width: `${stats.count ? analytics.healthyCount / stats.count * 100 : 0}%` }} /><span className="low" style={{ width: `${stats.count ? analytics.lowCount / stats.count * 100 : 0}%` }} /><span className="out" style={{ width: `${stats.count ? analytics.outCount / stats.count * 100 : 0}%` }} /></div>
                            <div className="inv-health-legend"><span><i className="healthy" />{t.healthy}<b>{analytics.healthyCount}</b></span><span><i className="low" />{t.reorder}<b>{analytics.lowCount}</b></span><span><i className="out" />{t.outOfStock}<b>{analytics.outCount}</b></span></div>
                        </article>
                        <article className="inv-analytics-card inv-top-items-card">
                            <div className="inv-chart-title"><div><h3>{t.topValue}</h3><p>{language === "hi" ? "खरीद दर × उपलब्ध नेट वजन" : "Purchase rate × available net weight"}</p></div></div>
                            {analytics.topItems.length ? <div className="inv-top-list">{analytics.topItems.map((item, index) => <div className="inv-top-row" key={item.id}><span className="inv-top-rank">{String(index + 1).padStart(2, "0")}</span><div className="inv-top-info"><strong>{item.name}</strong><small>{t[item.category] || item.category} · {item.purity || "—"}</small></div><b>{money(item.estimatedValue)}</b></div>)}</div> : <div className="inv-chart-empty">{t.noAnalyticsData}</div>}
                        </article>
                    </div>
                </section>

                <section className="inv-purity-panel">
                    <div className="inv-purity-heading"><div><span className="inventory-eyebrow">{language === "hi" ? "स्टॉक एनालिटिक्स" : "STOCK ANALYTICS"}</span><h2>{t.purityBreakdown}</h2></div><span>{stats.purity.length} {language === "hi" ? "कैटेगरी" : "groups"}</span></div>
                    {stats.purity.length ? <div className="inv-purity-grid">{stats.purity.map((entry) => <article className="inv-purity-card" key={`${entry.category}-${entry.purity}`}><div className="inv-purity-top"><span className={`inv-purity-icon ${entry.category}`}>{ICONS[entry.category] || "▦"}</span><span className="inv-purity-category">{t[entry.category] || entry.category}</span></div><strong>{entry.purity}</strong><div className="inv-purity-metrics"><span>{entry.items} {language === "hi" ? "आइटम" : "items"}</span><span>{entry.quantity} {language === "hi" ? "पीस" : "pcs"}</span></div><small>{weight(entry.netWeight)} {language === "hi" ? "नेट स्टॉक" : "net stock"}</small></article>)}</div> : <div className="inv-purity-empty">{t.noItems}</div>}
                </section>

                <section className="inv-intelligence-section">
                    <div className="inv-analytics-heading">
                        <div><span className="inventory-eyebrow">{language === "hi" ? "स्टॉक इंटेलिजेंस" : "STOCK INTELLIGENCE"}</span><h2>{language === "hi" ? "वजन, वैल्यू और एक्शन योग्य जानकारी" : "Weight, valuation & actionable insights"}</h2></div>
                        <span className="inv-data-caption">{language === "hi" ? "सक्रिय आइटम और उपलब्ध लेजर डेटा" : "Active items & available ledger data"}</span>
                    </div>
                    <div className="inv-composition-grid">
                        <article className="inv-composition-card"><span>{language === "hi" ? "कुल ग्रॉस वजन" : "Total gross weight"}</span><strong>{weight(analytics.grossWeight)}</strong><small>{language === "hi" ? "स्टोन सहित कुल वजन" : "Total weight including stones"}</small></article>
                        <article className="inv-composition-card"><span>{language === "hi" ? "कुल स्टोन वजन" : "Total stone weight"}</span><strong>{weight(analytics.stoneWeight)}</strong><small>{language === "hi" ? "उपलब्ध स्टोन वजन" : "Available stone weight"}</small></article>
                        <article className="inv-composition-card is-highlight"><span>{language === "hi" ? "कुल नेट मेटल वजन" : "Total net metal weight"}</span><strong>{weight(analytics.netWeight)}</strong><small>{language === "hi" ? "ग्रॉस − स्टोन वजन" : "Gross − stone weight"}</small></article>
                        <article className="inv-composition-card"><span>{language === "hi" ? "30 दिन की स्टॉक इन" : "30-day stock in"}</span><strong>{analytics.recentIn.toLocaleString("en-IN")} <small>{language === "hi" ? "पीस" : "pcs"}</small></strong><small>{language === "hi" ? "लेजर मूवमेंट से" : "From recorded ledger movements"}</small></article>
                        <article className="inv-composition-card"><span>{language === "hi" ? "30 दिन की स्टॉक आउट" : "30-day stock out"}</span><strong>{analytics.recentOut.toLocaleString("en-IN")} <small>{language === "hi" ? "पीस" : "pcs"}</small></strong><small>{language === "hi" ? "लेजर मूवमेंट से" : "From recorded ledger movements"}</small></article>
                    </div>
                    <div className="inv-intelligence-grid">
                        <article className="inv-analytics-card inv-purity-chart">
                            <div className="inv-chart-title"><div><h3>{language === "hi" ? "प्योरिटी वाइज नेट स्टॉक" : "Purity-wise net stock"}</h3><p>{language === "hi" ? "उपलब्ध नेट मेटल वजन के आधार पर" : "Ranked by available net metal weight"}</p></div></div>
                            {analytics.purityRows.length ? <div className="inv-category-bars">{analytics.purityRows.map((row) => {
                                const max = Math.max(...analytics.purityRows.map((entry) => entry.netWeight), 0.001);
                                return <div className="inv-category-bar-row" key={row.key}><div className="inv-category-bar-label"><span>{t[row.category] || row.category} · {row.purity}</span><strong>{weight(row.netWeight)}</strong></div><div className="inv-bar-track"><span className={`inv-bar-fill ${row.category}`} style={{ width: `${Math.max(2, row.netWeight / max * 100)}%` }} /></div><small>{row.quantity.toLocaleString("en-IN")} {language === "hi" ? "पीस" : "pcs"} · {row.count} {language === "hi" ? "आइटम" : "items"}</small></div>;
                            })}</div> : <div className="inv-chart-empty">{t.noAnalyticsData}</div>}
                        </article>
                        <article className="inv-analytics-card inv-action-insights">
                            <div className="inv-chart-title"><div><h3>{language === "hi" ? "ध्यान देने योग्य बातें" : "Needs attention"}</h3><p>{language === "hi" ? "आपके मौजूदा स्टॉक डेटा से" : "Generated from your current stock data"}</p></div></div>
                            <div className="inv-insight-row"><span className="inv-insight-icon danger">!</span><div><strong>{analytics.outCount} {language === "hi" ? "आइटम आउट ऑफ स्टॉक" : "items out of stock"}</strong><small>{language === "hi" ? "इन आइटम्स में उपलब्ध मात्रा शून्य है" : "These items currently have zero available quantity"}</small></div></div>
                            <div className="inv-insight-row"><span className="inv-insight-icon warning">↘</span><div><strong>{analytics.lowCount} {language === "hi" ? "आइटम रीऑर्डर स्तर पर" : "items at reorder level"}</strong><small>{language === "hi" ? "मिनिमम स्टॉक सेटिंग के आधार पर" : "Based on each item's minimum stock setting"}</small></div></div>
                            <div className="inv-insight-row"><span className="inv-insight-icon neutral">₹</span><div><strong>{analytics.missingRateCount} {language === "hi" ? "आइटम की खरीद दर नहीं है" : "items missing purchase rate"}</strong><small>{language === "hi" ? "स्टॉक वैल्यू का अनुमान अधूरा हो सकता है" : "Estimated stock valuation may be incomplete"}</small></div></div>
                            <div className="inv-insight-row"><span className="inv-insight-icon neutral">#</span><div><strong>{analytics.missingSkuCount} {language === "hi" ? "आइटम बिना SKU के" : "items without SKU"}</strong><small>{language === "hi" ? "बेहतर ट्रैकिंग के लिए SKU जोड़ें" : "Add SKUs for better stock tracking"}</small></div></div>
                            <div className="inv-insight-footnote">{language === "hi" ? `पिछले 30 दिनों में ${analytics.recentTransactionCount} लेजर मूवमेंट रिकॉर्ड मिले।` : `${analytics.recentTransactionCount} ledger movements recorded in the last 30 days.`}</div>
                        </article>
                    </div>
                </section>

                <section className="inventory-workspace">
                    <div className="inventory-toolbar">
                        <div className="inventory-tabs">
                            <button type="button" className={activeTab === "items" ? "active" : ""} onClick={() => setActiveTab("items")}>{t.products}</button>
                            <button type="button" className={activeTab === "ledger" ? "active" : ""} onClick={() => setActiveTab("ledger")}>{t.ledger}</button>
                        </div>
                        {activeTab === "items" && (
                            <div className="inventory-filters">
                                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.search} aria-label={t.search} />
                                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label={t.status}>
                                    <option value="active">{t.activeOnly}</option><option value="all">{t.includeArchived}</option><option value="archived">{t.archived}</option>
                                </select>
                            </div>
                        )}
                    </div>

                    {activeTab === "items" ? (
                        <>
                            <div className="inventory-category-filter">
                                {["all", ...CATEGORIES].map((key) => (
                                    <button type="button" key={key} className={category === key ? "selected" : ""} onClick={() => setCategory(key)}>{t[key] || key}</button>
                                ))}
                            </div>
                            <div className="inventory-table-wrap">
                                <table className="inventory-table">
                                    <thead><tr><th>{t.item}</th><th>{t.sku}</th><th>{t.purity}</th><th>{t.quantity}</th><th>{t.net}</th><th>{t.status}</th><th>{t.actions}</th></tr></thead>
                                    <tbody>
                                        {filteredItems.map((item) => {
                                            const archived = item.status === "archived";
                                            const qty = number(item.availableQuantity);
                                            const state = archived ? "archived" : qty <= 0 ? "out" : qty <= number(item.minStock) ? "low" : "inStock";
                                            return (
                                                <tr key={item.id}>
                                                    <td><div className="inv-product-cell"><span className="inv-product-icon">{item.icon || ICONS[item.category] || "▦"}</span><span><strong>{item.name}</strong><small>{t[item.category] || item.category} · {item.huid || "—"}</small></span></div></td>
                                                    <td className="inv-mono">{item.sku || "—"}</td>
                                                    <td>{item.purity || "—"}</td>
                                                    <td className="inv-number">{qty.toLocaleString("en-IN")}</td>
                                                    <td className="inv-number">{weight(item.availableNetWeight)}</td>
                                                    <td><span className={`inv-status ${state}`}>{t[state]}</span></td>
                                                    <td><div className="inv-row-actions">
                                                        {!archived && <button type="button" className="inv-bill-action" title={t.billThisItem} aria-label={t.billThisItem} disabled={qty <= 0 || !["gold", "silver"].includes(item.category)} onClick={() => sendToBilling(item)}>₹</button>}
                                                        {!archived && <button type="button" title={t.stockIn} onClick={() => startMovement(item, "in")}>＋</button>}
                                                        {!archived && <button type="button" title={t.stockOut} onClick={() => startMovement(item, "out")}>−</button>}
                                                        <button type="button" title={t.edit} onClick={() => openEditItem(item)}>✎</button>
                                                        {!archived && <button type="button" title={t.archive} onClick={() => archiveItem(item)}>⋯</button>}
                                                    </div></td>
                                                </tr>
                                            );
                                        })}
                                        {!filteredItems.length && <tr><td colSpan="7" className="inv-empty"><span>◇</span><strong>{t.noItems}</strong><button type="button" onClick={openNewItem}>{t.addFirst}</button></td></tr>}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ) : (
                        <div className="inventory-table-wrap">
                            <table className="inventory-table inv-ledger-table">
                                <thead><tr><th>{t.date}</th><th>{t.item}</th><th>{t.type}</th><th>{t.changeQty}</th><th>{t.changeWeight}</th><th>{t.note}</th></tr></thead>
                                <tbody>
                                    {transactions.map((entry) => (
                                        <tr key={entry.id}>
                                            <td>{formatDate(entry.createdAt)}</td>
                                            <td><strong>{entry.itemName || "—"}</strong><small className="inv-subline">{entry.sku || ""}</small></td>
                                            <td><span className={`inv-status ${entry.direction === "out" ? "out" : "inStock"}`}>{entry.type || "—"}</span></td>
                                            <td className="inv-number">{number(entry.quantityChange) > 0 ? "+" : ""}{number(entry.quantityChange)}</td>
                                            <td className="inv-number">{number(entry.grossWeightChange) > 0 ? "+" : ""}{weight(entry.grossWeightChange)}</td>
                                            <td>{entry.note || "—"}</td>
                                        </tr>
                                    ))}
                                    {!transactions.length && <tr><td colSpan="6" className="inv-empty">{t.noTransactions}</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
                <footer className="inventory-footer"><span>BillBox Inventory</span><span>{shop?.shopName || " "}</span></footer>
            </div>

            {formOpen && (
                <div className="inv-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setFormOpen(false)}>
                    <section className="inv-modal" role="dialog" aria-modal="true" aria-labelledby="inv-form-title">
                        <div className="inv-modal-head"><div><span className="inventory-eyebrow">INVENTORY MASTER</span><h2 id="inv-form-title">{editing ? t.edit : t.addItem}</h2></div><button type="button" onClick={() => setFormOpen(false)}>×</button></div>
                        <form onSubmit={saveItem}>
                            <div className="inv-form-grid">
                                <label className="inv-field inv-span-2"><span>{t.name} *</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                                <label className="inv-field"><span>{t.sku}</span><input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="Auto-generated if blank" /></label>
                                <label className="inv-field"><span>{t.category} *</span><select value={form.category} onChange={(e) => { const nextCategory = e.target.value; setForm({ ...form, category: nextCategory, purity: PURITY_OPTIONS[nextCategory]?.[0] || "", icon: ICONS[nextCategory] }); }}>{CATEGORIES.map((key) => <option key={key} value={key}>{t[key]}</option>)}</select></label>
                                <label className="inv-field"><span>{t.purity}</span><select value={form.purity} onChange={(e) => setForm({ ...form, purity: e.target.value })}>
                                    {(PURITY_OPTIONS[form.category] || []).map((value) => <option key={value} value={value}>{value}</option>)}
                                    {form.purity && !(PURITY_OPTIONS[form.category] || []).includes(form.purity) && <option value={form.purity}>{form.purity}</option>}
                                </select></label>
                                <label className="inv-field"><span>Default Icon</span><select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}><option value="◇">◇ Jewellery</option><option value="◈">◈ Metal</option><option value="✧">✧ Diamond</option><option value="▦">▦ Other</option></select></label>
                                <label className="inv-field"><span>{t.quantity}</span><input type="number" min="0" step="1" disabled={!!editing} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></label>
                                <label className="inv-field"><span>{t.gross}</span><input type="number" min="0" step="0.001" disabled={!!editing} value={form.grossWeight} onChange={(e) => setForm({ ...form, grossWeight: e.target.value })} /></label>
                                <label className="inv-field"><span>{t.stone}</span><input type="number" min="0" step="0.001" disabled={!!editing} value={form.stoneWeight} onChange={(e) => setForm({ ...form, stoneWeight: e.target.value })} /></label>
                                <label className="inv-field"><span>{t.net}</span><input value={`${Math.max(0, number(form.grossWeight) - number(form.stoneWeight)).toFixed(3)} g`} readOnly /></label>
                                <label className="inv-field"><span>{t.hsn}</span><input value={form.hsnCode} onChange={(e) => setForm({ ...form, hsnCode: e.target.value })} /></label>
                                <label className="inv-field"><span>{t.huid}</span><input value={form.huid} onChange={(e) => setForm({ ...form, huid: e.target.value })} /></label>
                                <label className="inv-field"><span>{t.purchaseRate}</span><input type="number" min="0" step="0.01" value={form.purchaseRate} onChange={(e) => setForm({ ...form, purchaseRate: e.target.value })} /></label>
                                <label className="inv-field"><span>{t.sellingRate}</span><input type="number" min="0" step="0.01" value={form.sellingRate} onChange={(e) => setForm({ ...form, sellingRate: e.target.value })} /></label>
                                <label className="inv-field"><span>{t.making}</span><input type="number" min="0" step="0.01" value={form.makingCharges} onChange={(e) => setForm({ ...form, makingCharges: e.target.value })} /></label>
                                <label className="inv-field"><span>{t.minStock}</span><input type="number" min="0" step="1" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} /></label>
                                <label className="inv-field inv-span-2"><span>{t.description}</span><textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
                            </div>
                            {editing && <p className="inv-form-hint">Stock quantity is changed only through Stock In / Stock Out to preserve the ledger.</p>}
                            <div className="inv-modal-actions"><button className="inv-btn inv-btn-quiet" type="button" onClick={() => setFormOpen(false)}>{t.cancel}</button><button className="inv-btn inv-btn-primary" type="submit" disabled={saving}>{saving ? "…" : t.save}</button></div>
                        </form>
                    </section>
                </div>
            )}

            {movementItem && (
                <div className="inv-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setMovementItem(null)}>
                    <section className="inv-modal inv-movement-modal" role="dialog" aria-modal="true" aria-labelledby="inv-movement-title">
                        <div className="inv-modal-head"><div><span className="inventory-eyebrow">{movementItem.sku}</span><h2 id="inv-movement-title">{t.movement}</h2><p>{movementItem.name}</p></div><button type="button" onClick={() => setMovementItem(null)}>×</button></div>
                        <form onSubmit={saveMovement}>
                            <div className="inv-form-grid">
                                <label className="inv-field inv-span-2"><span>{t.type}</span><select value={movementType} onChange={(e) => setMovementType(e.target.value)}><option value="in">{t.stockIn}</option><option value="out">{t.stockOut}</option><option value="return">{t.returnStock}</option><option value="adjustment">{t.adjustment}</option></select></label>
                                {movementType === "adjustment" && <label className="inv-field inv-span-2"><span>{t.direction}</span><select value={movementDirection} onChange={(e) => setMovementDirection(e.target.value)}><option value="add">{t.add}</option><option value="remove">{t.remove}</option></select></label>}
                                <label className="inv-field"><span>{t.movementQty}</span><input required type="number" min="0.001" step="0.001" value={movementQty} onChange={(e) => setMovementQty(e.target.value)} /></label>
                                <label className="inv-field"><span>{t.movementGross}</span><input required type="number" min="0" step="0.001" value={movementGross} onChange={(e) => setMovementGross(e.target.value)} /></label>
                                <label className="inv-field"><span>{t.stone}</span><input type="number" min="0" step="0.001" value={movementStone} onChange={(e) => setMovementStone(e.target.value)} /></label>
                                <label className="inv-field inv-span-2"><span>{t.note}</span><textarea rows="3" value={movementNote} onChange={(e) => setMovementNote(e.target.value)} placeholder="Purchase invoice / reason / reference" /></label>
                            </div>
                            <div className="inv-modal-actions"><button className="inv-btn inv-btn-quiet" type="button" onClick={() => setMovementItem(null)}>{t.cancel}</button><button className="inv-btn inv-btn-primary" type="submit" disabled={movementSaving}>{movementSaving ? "…" : t.submitMovement}</button></div>
                        </form>
                    </section>
                </div>
            )}
        </main>
    );
}

export default Inventory;
