import { listExpenses, addExpense, updateExpense, formatINR } from "./supabaseClient.js";

/* =========================================================================
   CONSTANTS & CATEGORY SVG ICON MAP
   ========================================================================= */

const PAGE_SIZE = 10;
const BUDGET_STORAGE_PREFIX = "ourpocket_budget_v1_";

const DONUT_COLORS = [
  "#ef4444",
  "#f59e0b",
  "#3b82f6",
  "#10b981",
  "#a855f7",
  "#9ca3af"
];

const CATEGORY_SWATCHES = [
  { color: "#a3e635", bg: "rgba(163, 230, 53, 0.14)" },
  { color: "#818cf8", bg: "rgba(129, 140, 248, 0.14)" },
  { color: "#fb7185", bg: "rgba(251, 113, 133, 0.14)" },
  { color: "#38bdf8", bg: "rgba(56, 189, 248, 0.14)" },
  { color: "#f59e0b", bg: "rgba(245, 158, 11, 0.14)" }
];

const EXACT_CATEGORY_SVGS = {
  "transport & fuel": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h11V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14z"/><path d="M7 8h4v4H7z"/><path d="M14 10h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0v-6.5L19 8"/></svg>`,
  "vehicle maintenance": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  "medical & pharmacy": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v12"/><path d="M6 12h12"/><rect x="3" y="3" width="18" height="18" rx="4"/></svg>`,
  "groceries": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.5L22 7H6"/></svg>`,
  "mobile, internet & dth": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/><path d="M9 6h6"/></svg>`,
  "rent": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M10 21v-6h4v6"/></svg>`,
  "dining & food delivery": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3v7a4 4 0 0 0 4 4v7"/><path d="M8 3v7"/><path d="M16 3v18"/><path d="M16 3c2.5 0 4 2 4 5v4h-4"/></svg>`,
  "shopping & clothing": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>`,
  "travel": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.7 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`,
  "electricity, water & gas": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>`,
  "family expense": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  "entertainments": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M10 9l5 3-5 3V9z"/></svg>`,
  "other": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>`,
  "default": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/></svg>`
};

function getCategorySvg(categoryName = "") {
  const key = String(categoryName).trim().toLowerCase();
  if (EXACT_CATEGORY_SVGS[key]) return EXACT_CATEGORY_SVGS[key];
  if (key.includes("vehicle") || key.includes("maintenance") || key.includes("service")) {
    return EXACT_CATEGORY_SVGS["vehicle maintenance"];
  }
  if (key.includes("family") || key.includes("household")) {
    return EXACT_CATEGORY_SVGS["family expense"];
  }
  if (key.includes("entertain") || key.includes("movie") || key.includes("cinema") || key.includes("ott") || key.includes("game")) {
    return EXACT_CATEGORY_SVGS["entertainments"];
  }
  if (key === "other" || key.includes("misc")) {
    return EXACT_CATEGORY_SVGS.other;
  }
  if (key.includes("transport") || key.includes("fuel")) return EXACT_CATEGORY_SVGS["transport & fuel"];
  if (key.includes("medical") || key.includes("pharmacy")) return EXACT_CATEGORY_SVGS["medical & pharmacy"];
  if (key.includes("grocer")) return EXACT_CATEGORY_SVGS["groceries"];
  if (key.includes("mobile") || key.includes("internet") || key.includes("dth")) return EXACT_CATEGORY_SVGS["mobile, internet & dth"];
  if (key.includes("rent")) return EXACT_CATEGORY_SVGS["rent"];
  if (key.includes("dining") || key.includes("food")) return EXACT_CATEGORY_SVGS["dining & food delivery"];
  if (key.includes("shopping") || key.includes("clothing")) return EXACT_CATEGORY_SVGS["shopping & clothing"];
  if (key.includes("travel")) return EXACT_CATEGORY_SVGS["travel"];
  if (key.includes("electricity") || key.includes("water") || key.includes("gas")) return EXACT_CATEGORY_SVGS["electricity, water & gas"];
  return EXACT_CATEGORY_SVGS.default;
}

function getTodayDateInputValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function toDateInputValue(item) {
  const raw = item?.expense_date || item?.created_at;
  if (!raw) return getTodayDateInputValue();
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(raw))) return String(raw);
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return getTodayDateInputValue();
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function getExpenseDateObj(item) {
  const raw = item.expense_date || item.created_at;
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getCalendarDayKey(dt) {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function formatExpenseDate(item) {
  const dt = getExpenseDateObj(item);
  if (!dt) return "";
  return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function formatDateGroup(item) {
  const dt = getExpenseDateObj(item);
  if (!dt) return "Earlier";

  const now = new Date();
  const todayKey = getCalendarDayKey(now);

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = getCalendarDayKey(yesterday);

  const itemKey = getCalendarDayKey(dt);
  if (itemKey === todayKey) return "Today";
  if (itemKey === yesterdayKey) return "Yesterday";

  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function isPrivateExpense(item) {
  return String(item.visibility || "").toLowerCase() === "private";
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

function formatCompactINR(val) {
  const num = Number(val || 0);
  if (num <= 0) return "₹0";
  if (num >= 100000) return `₹${(num / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `₹${Math.round(num)}`;
}

export function createExpensesModule({ getContext, onOpenEdit, onSaved } = {}) {
  const summarySpendValue = document.getElementById("summarySpendValue");
  const summarySpendSubtext = document.getElementById("summarySpendSubtext");
  const summaryOpts = Array.from(document.querySelectorAll(".summary-opt[data-summary]"));
  const homeRecentFeed = document.getElementById("homeRecentFeed");

  const homeDonutRing = document.getElementById("homeDonutRing");
  const homeDonutTotal = document.getElementById("homeDonutTotal");
  const homeDonutLegend = document.getElementById("homeDonutLegend");

  const insightsOverviewStack = document.getElementById("insightsOverviewStack");
  const insightMonthlyCard = document.getElementById("insightMonthlyCard");
  const insightMonthlyPreviewSub = document.getElementById("insightMonthlyPreviewSub");
  const monthlyPreviewBadge = document.getElementById("monthlyPreviewBadge");
  const monthlyPreviewSvg = document.getElementById("monthlyPreviewSvg");

  const insightDonutRing = document.getElementById("insightDonutRing");
  const insightDonutSub = document.getElementById("insightDonutSub");
  const insightDonutTotal = document.getElementById("insightDonutTotal");
  const insightDonutPill = document.getElementById("insightDonutPill");
  const insightDonutCategoryList = document.getElementById("insightDonutCategoryList");

  const monthlyFocusView = document.getElementById("monthlyFocusView");
  const monthlyFocusTitle = document.getElementById("monthlyFocusTitle");
  const monthlyFocusSubtitle = document.getElementById("monthlyFocusSubtitle");
  const backToInsightsOverviewBtn = document.getElementById("backToInsightsOverviewBtn");
  const focusScopeOpts = Array.from(document.querySelectorAll("[data-focus-scope]"));
  const focusCategoryTrigger = document.getElementById("focusCategoryTrigger");
  const focusCategoryTriggerIcon = document.getElementById("focusCategoryTriggerIcon");
  const focusCategoryTriggerLabel = document.getElementById("focusCategoryTriggerLabel");
  const resetFocusFiltersBtn = document.getElementById("resetFocusFiltersBtn");
  const focusSelectedMonthBadge = document.getElementById("focusSelectedMonthBadge");
  const monthlyFocusSvg = document.getElementById("monthlyFocusSvg");
  const momTrendHeadline = document.getElementById("momTrendHeadline");
  const momTrendDetail = document.getElementById("momTrendDetail");
  const yearlyCategoryTitle = document.getElementById("yearlyCategoryTitle");
  const yearlyCategorySub = document.getElementById("yearlyCategorySub");
  const yearlyCategorySpendList = document.getElementById("yearlyCategorySpendList");

  const budgetTotalDisplay = document.getElementById("budgetTotalDisplay");
  const budgetRemainingDisplay = document.getElementById("budgetRemainingDisplay");
  const budgetSpentCaption = document.getElementById("budgetSpentCaption");
  const budgetPctCaption = document.getElementById("budgetPctCaption");
  const budgetOverallBar = document.getElementById("budgetOverallBar");
  const overallBudgetForm = document.getElementById("overallBudgetForm");
  const overallBudgetInput = document.getElementById("overallBudgetInput");
  const budgetStatus = document.getElementById("budgetStatus");
  const categoryBudgetForm = document.getElementById("categoryBudgetForm");
  const budgetCategorySelect = document.getElementById("budgetCategorySelect");
  const categoryBudgetInput = document.getElementById("categoryBudgetInput");
  const categoryBudgetList = document.getElementById("categoryBudgetList");

  const sheetTitle = document.getElementById("sheetTitle");
  const expenseForm = document.getElementById("expenseForm");
  const amountInput = document.getElementById("amountInput");
  const categoryGrid = document.getElementById("categoryGrid");
  const categoryInput = document.getElementById("categoryInput");
  const noteInput = document.getElementById("noteInput");
  const expenseDateInput = document.getElementById("expenseDateInput");
  const sharedToggleBtn = document.getElementById("sharedToggleBtn");
  const privateToggleBtn = document.getElementById("privateToggleBtn");
  const saveExpenseBtn = document.getElementById("saveExpenseBtn");
  const expenseStatus = document.getElementById("expenseStatus");

  const expenseFeed = document.getElementById("expenseFeed");
  const filterTabs = Array.from(document.querySelectorAll(".filter-tab"));
  const activitySearchInput = document.getElementById("activitySearchInput");
  const activityCategoryTrigger = document.getElementById("activityCategoryTrigger");
  const activityCategoryTriggerIcon = document.getElementById("activityCategoryTriggerIcon");
  const activityCategoryTriggerLabel = document.getElementById("activityCategoryTriggerLabel");
  const loadMoreExpensesBtn = document.getElementById("loadMoreExpensesBtn");

  const categoryPopupSheet = document.getElementById("categoryPopupSheet");
  const closeCategoryPopupBtn = document.getElementById("closeCategoryPopupBtn");
  const categoryPopupGrid = document.getElementById("categoryPopupGrid");

  let editingExpenseId = null;
  let isPrivateSelected = false;
  let activeScope = "all";
  let activeSummaryScope = "all";
  let searchQuery = "";
  let selectedFilterCategoryId = "";
  let visibleLimit = PAGE_SIZE;

  let isFocusGraphOpen = false;
  let focusScope = "all";
  let focusCategoryId = "";
  let focusSelectedMonthKey = "";
  let popupTarget = "activity";

  let activeFamilyId = "default";
  let budgetConfig = { total: 0, categories: {} };

  let latestTotals = { all: 0, shared: 0, private: 0 };
  let latestRows = [];
  let loadedCategories = [];
  let loadedCategoryError = null;
  let categoryNameById = new Map();

  function startAddExpense() {
    editingExpenseId = null;
    sheetTitle.textContent = "Add Expense (₹)";
    saveExpenseBtn.textContent = "Save Expense";
    amountInput.value = "";
    noteInput.value = "";
    if (expenseDateInput) expenseDateInput.value = getTodayDateInputValue();
    selectCategory("");
    setPrivacyMode(false);
    expenseStatus.textContent = "Shared items appear for your household; private items stay yours.";
  }

  function openEditExpense(expenseId) {
    const item = latestRows.find((r) => String(r.id) === String(expenseId));
    if (!item) return;

    editingExpenseId = item.id;
    sheetTitle.textContent = "Edit Expense (₹)";
    saveExpenseBtn.textContent = "Update Expense";
    amountInput.value = String(Number(item.amount || 0));
    noteInput.value = item.description || "";
    if (expenseDateInput) expenseDateInput.value = toDateInputValue(item);
    selectCategory(item.category_id ? String(item.category_id) : "");
    setPrivacyMode(isPrivateExpense(item));
    expenseStatus.textContent = "Updating this expense will sync across your household.";
    if (typeof onOpenEdit === "function") onOpenEdit(item);
  }

  function bindExpenseRowClickHandlers(container) {
    container.querySelectorAll("[data-expense-id]").forEach((row) => {
      row.addEventListener("click", () => openEditExpense(row.dataset.expenseId));
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openEditExpense(row.dataset.expenseId);
        }
      });
    });
  }

  function loadBudgetForFamily(familyId) {
    activeFamilyId = familyId || "default";
    try {
      const raw = localStorage.getItem(`${BUDGET_STORAGE_PREFIX}${activeFamilyId}`);
      if (!raw) {
        budgetConfig = { total: 0, categories: {} };
      } else {
        const parsed = JSON.parse(raw);
        budgetConfig = {
          total: Number(parsed?.total) || 0,
          categories: parsed?.categories && typeof parsed.categories === "object" ? parsed.categories : {}
        };
      }
    } catch {
      budgetConfig = { total: 0, categories: {} };
    }
    overallBudgetInput.value = budgetConfig.total > 0 ? String(budgetConfig.total) : "";
  }

  function saveBudgetForFamily() {
    try {
      localStorage.setItem(`${BUDGET_STORAGE_PREFIX}${activeFamilyId}`, JSON.stringify(budgetConfig));
    } catch {
      // Ignore storage quota errors
    }
  }

  function renderBudgetTab() {
    const totalBudget = Number(budgetConfig.total) || 0;
    const spent = Number(latestTotals.all) || 0;
    const remaining = totalBudget - spent;
    const pct = totalBudget > 0 ? Math.min(100, Math.round((spent / totalBudget) * 100)) : 0;
    const rawPct = totalBudget > 0 ? Math.round((spent / totalBudget) * 100) : 0;

    budgetTotalDisplay.textContent = formatINR(totalBudget);
    budgetRemainingDisplay.textContent = formatINR(remaining);
    budgetRemainingDisplay.classList.toggle("over-budget", totalBudget > 0 && remaining < 0);

    budgetSpentCaption.textContent = `Spent: ${formatINR(spent)}`;
    budgetPctCaption.textContent = totalBudget > 0 ? `${rawPct}% used` : "Set budget to track %";

    budgetOverallBar.style.width = `${pct}%`;
    budgetOverallBar.classList.toggle("over", totalBudget > 0 && spent > totalBudget);

    const spentByCat = new Map();
    for (const item of latestRows) {
      const name = resolveCategoryName(item);
      spentByCat.set(name, (spentByCat.get(name) || 0) + Number(item.amount || 0));
    }

    const entries = Object.entries(budgetConfig.categories || {}).filter(([, limit]) => Number(limit) > 0);
    if (!entries.length) {
      categoryBudgetList.innerHTML = `<div class="empty-state">No category budgets set yet.</div>`;
      return;
    }

    categoryBudgetList.innerHTML = entries
      .map(([catName, limitVal]) => {
        const limit = Number(limitVal) || 0;
        const catSpent = spentByCat.get(catName) || 0;
        const barWidth = limit > 0 ? Math.min(100, Math.round((catSpent / limit) * 100)) : 0;
        const isOver = catSpent > limit;
        const iconSvg = getCategorySvg(catName);

        return `
          <div class="cat-row">
            <div class="cat-row-top">
              <span class="cat-row-label">
                <span class="cat-icon-inline" aria-hidden="true">${iconSvg}</span>
                <span>${escapeHTML(catName)}</span>
              </span>
              <span>${formatINR(catSpent)} / ${formatINR(limit)}</span>
            </div>
            <div class="cat-row-sub">${
              isOver
                ? `Over budget by ${formatINR(catSpent - limit)}`
                : `${formatINR(limit - catSpent)} remaining`
            }</div>
            <div class="cat-bar-track">
              <div class="cat-bar-fill ${isOver ? "over" : ""}" style="width: ${barWidth}%"></div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function setPrivacyMode(isPrivate) {
    isPrivateSelected = isPrivate;
    sharedToggleBtn.classList.toggle("active-shared", !isPrivate);
    privateToggleBtn.classList.toggle("active-private", isPrivate);
  }

  function syncAddCategoryTileSelection(catId) {
    Array.from(categoryGrid.querySelectorAll(".cat-tile[data-cat-id]")).forEach((tile) => {
      const active = Boolean(catId) && tile.dataset.catId === String(catId);
      tile.classList.toggle("selected", active);
      tile.setAttribute("aria-checked", active ? "true" : "false");
    });
  }

  function selectCategory(catId) {
    categoryInput.value = catId || "";
    syncAddCategoryTileSelection(categoryInput.value);
  }

  function updateActivityCategoryTrigger(catId) {
    if (catId && categoryNameById.has(catId)) {
      const name = categoryNameById.get(catId);
      activityCategoryTriggerIcon.innerHTML = getCategorySvg(name);
      activityCategoryTriggerIcon.hidden = false;
      activityCategoryTriggerLabel.textContent = name;
      activityCategoryTrigger.classList.add("active-filter");
    } else {
      activityCategoryTriggerIcon.innerHTML = "";
      activityCategoryTriggerIcon.hidden = true;
      activityCategoryTriggerLabel.textContent = "Category";
      activityCategoryTrigger.classList.remove("active-filter");
    }
  }

  function updateFocusCategoryTrigger(catId) {
    if (catId && categoryNameById.has(catId)) {
      const name = categoryNameById.get(catId);
      focusCategoryTriggerIcon.innerHTML = getCategorySvg(name);
      focusCategoryTriggerIcon.hidden = false;
      focusCategoryTriggerLabel.textContent = name;
      focusCategoryTrigger.classList.add("active-filter");
    } else {
      focusCategoryTriggerIcon.innerHTML = "";
      focusCategoryTriggerIcon.hidden = true;
      focusCategoryTriggerLabel.textContent = "Category";
      focusCategoryTrigger.classList.remove("active-filter");
    }
  }

  function selectActivityFilterCategory(catId) {
    selectedFilterCategoryId = catId || "";
    updateActivityCategoryTrigger(selectedFilterCategoryId);
  }

  function selectFocusFilterCategory(catId) {
    focusCategoryId = catId || "";
    updateFocusCategoryTrigger(focusCategoryId);
  }

  function renderPopupGrid() {
    if (!loadedCategories.length) {
      categoryPopupGrid.innerHTML = `<div class="empty-state">${
        loadedCategoryError
          ? `Could not load categories (${escapeHTML(loadedCategoryError)}).`
          : "No categories found for your household in Supabase yet."
      }</div>`;
      return;
    }

    const currentSelected = popupTarget === "focus" ? focusCategoryId : selectedFilterCategoryId;

    const allOptionHtml = `
      <button
        type="button"
        class="cat-tile ${currentSelected === "" ? "selected" : ""}"
        role="radio"
        aria-checked="${currentSelected === "" ? "true" : "false"}"
        data-popup-cat-id=""
      >
        <span class="cat-tile-name">All Categories</span>
      </button>
    `;

    const tilesHtml = loadedCategories
      .map((cat) => {
        const isSelected = Boolean(currentSelected) && currentSelected === String(cat.id);
        const iconSvg = getCategorySvg(cat.name);
        return `
          <button
            type="button"
            class="cat-tile ${isSelected ? "selected" : ""}"
            role="radio"
            aria-checked="${isSelected ? "true" : "false"}"
            data-popup-cat-id="${escapeHTML(cat.id)}"
          >
            <span class="cat-tile-icon" aria-hidden="true">${iconSvg}</span>
            <span class="cat-tile-name">${escapeHTML(cat.name)}</span>
          </button>
        `;
      })
      .join("");

    categoryPopupGrid.innerHTML = allOptionHtml + tilesHtml;

    Array.from(categoryPopupGrid.querySelectorAll(".cat-tile[data-popup-cat-id]")).forEach((tile) => {
      tile.addEventListener("click", () => {
        const picked = tile.dataset.popupCatId;
        if (popupTarget === "focus") {
          selectFocusFilterCategory(picked);
          focusSelectedMonthKey = "";
          renderFocusedMonthlyGraph();
        } else {
          selectActivityFilterCategory(picked);
          visibleLimit = PAGE_SIZE;
          renderFeed();
        }
        closePopups();
      });
    });
  }

  function openCategoryPopup(target = "activity") {
    popupTarget = target;
    if (target === "focus") {
      focusCategoryTrigger.setAttribute("aria-expanded", "true");
    } else {
      activityCategoryTrigger.setAttribute("aria-expanded", "true");
    }
    renderPopupGrid();
    categoryPopupSheet.hidden = false;
  }

  function closePopups() {
    categoryPopupSheet.hidden = true;
    activityCategoryTrigger.setAttribute("aria-expanded", "false");
    focusCategoryTrigger.setAttribute("aria-expanded", "false");
  }

  function resolveCategoryName(item) {
    if (item.categories?.name) return item.categories.name;
    if (item.category_id && categoryNameById.has(item.category_id)) {
      return categoryNameById.get(item.category_id);
    }
    return "Uncategorized";
  }

  function getRowsForSummaryScope() {
    if (activeSummaryScope === "shared") {
      return latestRows.filter((item) => !isPrivateExpense(item));
    }
    if (activeSummaryScope === "private") {
      return latestRows.filter((item) => isPrivateExpense(item));
    }
    return latestRows;
  }

  function renderDonutTile() {
    const scopedRows = getRowsForSummaryScope();
    const total = scopedRows.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    homeDonutTotal.textContent = formatINR(total);

    if (!scopedRows.length || total <= 0) {
      homeDonutRing.style.background = "conic-gradient(rgba(255, 255, 255, 0.12) 0deg 360deg)";
      homeDonutLegend.innerHTML = `<div class="empty-state">No expenses in this view.</div>`;
      return;
    }

    const byCat = new Map();
    for (const item of scopedRows) {
      const name = resolveCategoryName(item);
      byCat.set(name, (byCat.get(name) || 0) + Number(item.amount || 0));
    }

    const sorted = Array.from(byCat.entries()).sort((a, b) => b[1] - a[1]);
    const topItems = sorted.slice(0, 4);
    const otherSum = sorted.slice(4).reduce((sum, [, val]) => sum + val, 0);

    const legendEntries = topItems.map(([name, val], idx) => ({
      name,
      val,
      color: DONUT_COLORS[idx % DONUT_COLORS.length]
    }));

    if (otherSum > 0) {
      legendEntries.push({
        name: "Everything else",
        val: otherSum,
        color: DONUT_COLORS[5]
      });
    }

    let currentDeg = 0;
    const segments = legendEntries.map((entry) => {
      const start = currentDeg;
      const sliceDeg = (entry.val / total) * 360;
      const end = start + sliceDeg;
      currentDeg = end;
      return `${entry.color} ${start.toFixed(1)}deg ${end.toFixed(1)}deg`;
    });

    homeDonutRing.style.background = `conic-gradient(${segments.join(", ")})`;

    homeDonutLegend.innerHTML = legendEntries
      .map((entry) => {
        const pct = Math.max(1, Math.round((entry.val / total) * 100));
        return `
          <div class="donut-legend-row">
            <div class="donut-legend-left">
              <span class="donut-dot" style="background:${entry.color}"></span>
              <span class="donut-cat-name">${escapeHTML(entry.name)}</span>
            </div>
            <span class="donut-pct">${pct}%</span>
          </div>
        `;
      })
      .join("");
  }

  function populateBudgetCategorySelect(categories) {
    const prevVal = budgetCategorySelect.value;
    budgetCategorySelect.innerHTML =
      `<option value="">Select category...</option>` +
      categories
        .map((cat) => `<option value="${escapeHTML(cat.name)}">${escapeHTML(cat.name)}</option>`)
        .join("");
    if (prevVal && categories.some((c) => c.name === prevVal)) {
      budgetCategorySelect.value = prevVal;
    }
  }

  function renderCategories(categories = [], categoryError = null) {
    categoryNameById = new Map();
    loadedCategoryError = categoryError;
    const previousSelection = categoryInput.value;
    const previousFilterCat = selectedFilterCategoryId;
    const previousFocusCat = focusCategoryId;

    const validCategories = (categories || []).filter((cat) => cat?.id && cat?.name);
    loadedCategories = validCategories;
    populateBudgetCategorySelect(validCategories);

    if (!validCategories.length) {
      categoryGrid.innerHTML = `<div class="empty-state">${
        categoryError
          ? `Could not load categories (${escapeHTML(categoryError)}).`
          : "No categories found for your household in Supabase yet."
      }</div>`;
      categoryInput.value = "";
      selectActivityFilterCategory("");
      selectFocusFilterCategory("");
      expenseStatus.textContent = categoryError
        ? `Could not load categories (${categoryError}).`
        : "No categories found for your household in Supabase yet.";
      return;
    }

    categoryGrid.innerHTML = validCategories
      .map((cat) => {
        categoryNameById.set(cat.id, cat.name);
        const iconSvg = getCategorySvg(cat.name);
        return `
          <button
            type="button"
            class="cat-tile"
            role="radio"
            aria-checked="false"
            data-cat-id="${escapeHTML(cat.id)}"
          >
            <span class="cat-tile-icon" aria-hidden="true">${iconSvg}</span>
            <span class="cat-tile-name">${escapeHTML(cat.name)}</span>
          </button>
        `;
      })
      .join("");

    Array.from(categoryGrid.querySelectorAll(".cat-tile[data-cat-id]")).forEach((tile) => {
      tile.addEventListener("click", () => {
        selectCategory(tile.dataset.catId);
      });
    });

    if (previousSelection && categoryNameById.has(previousSelection)) {
      selectCategory(previousSelection);
    } else {
      selectCategory("");
    }

    if (previousFilterCat && categoryNameById.has(previousFilterCat)) {
      selectActivityFilterCategory(previousFilterCat);
    } else {
      selectActivityFilterCategory("");
    }

    if (previousFocusCat && categoryNameById.has(previousFocusCat)) {
      selectFocusFilterCategory(previousFocusCat);
    } else {
      selectFocusFilterCategory("");
    }

    if (!editingExpenseId) {
      expenseStatus.textContent = "Shared items appear for your household; private items stay yours.";
    }
  }

  function renderSummary() {
    const { all, shared, private: priv } = latestTotals;

    if (activeSummaryScope === "shared") {
      summarySpendValue.textContent = formatINR(shared);
      summarySpendSubtext.textContent = `Shared household spend • Visible total: ${formatINR(all)}`;
    } else if (activeSummaryScope === "private") {
      summarySpendValue.textContent = formatINR(priv);
      summarySpendSubtext.textContent = `Your private expenses • Visible total: ${formatINR(all)}`;
    } else {
      summarySpendValue.textContent = formatINR(all);
      summarySpendSubtext.textContent = `All visible expenses • Shared: ${formatINR(shared)} • Private: ${formatINR(priv)}`;
    }

    renderDonutTile();
  }

  function formatExpenseCard(item) {
    const catName = resolveCategoryName(item);
    const iconSvg = getCategorySvg(catName);
    const privateItem = isPrivateExpense(item);
    const badgeClass = privateItem ? "badge-private" : "badge-shared";
    const badgeText = privateItem ? "Private" : "Shared";
    const dateText = formatExpenseDate(item);
    const dateHtml = dateText ? `<span class="expense-date">${escapeHTML(dateText)}</span>` : "";
    const notePart = item.description
      ? `${dateHtml ? `<span class="expense-sep">•</span>` : ""}${escapeHTML(item.description)}`
      : "";

    return `
      <div class="expense-item" role="button" tabindex="0" data-expense-id="${escapeHTML(item.id)}" aria-label="Edit ${escapeHTML(catName)} expense">
        <div class="expense-left">
          <span class="cat-icon-badge" aria-hidden="true">${iconSvg}</span>
          <div class="expense-main">
            <div class="expense-top">
              <span class="expense-cat">${escapeHTML(catName)}</span>
              <span class="badge ${badgeClass}">${badgeText}</span>
            </div>
            <div class="expense-meta">${dateHtml}${notePart}</div>
          </div>
        </div>
        <div class="expense-right">
          <div class="expense-amt">${formatINR(item.amount)}</div>
        </div>
      </div>
    `;
  }

  function formatExpenseCards(rows) {
    return rows.map(formatExpenseCard).join("");
  }

  function formatGroupedActivityCards(rows) {
    let html = "";
    let currentGroup = "";

    for (const item of rows) {
      const groupLabel = formatDateGroup(item);
      if (groupLabel !== currentGroup) {
        currentGroup = groupLabel;
        html += `<div class="month-group-header">${escapeHTML(groupLabel)}</div>`;
      }
      html += formatExpenseCard(item);
    }

    return html;
  }

  function getFilteredActivityRows() {
    const q = searchQuery.trim().toLowerCase();

    return latestRows.filter((item) => {
      if (activeScope === "shared" && isPrivateExpense(item)) return false;
      if (activeScope === "private" && !isPrivateExpense(item)) return false;

      if (selectedFilterCategoryId && String(item.category_id || "") !== selectedFilterCategoryId) {
        return false;
      }

      if (q) {
        const catName = resolveCategoryName(item).toLowerCase();
        const note = String(item.description || "").toLowerCase();
        if (!catName.includes(q) && !note.includes(q)) return false;
      }

      return true;
    });
  }

  function renderHomeRecent(rows) {
    const recent = rows.slice(0, 4);
    if (!recent.length) {
      homeRecentFeed.innerHTML = `<div class="empty-state">No expenses yet. Tap + to add one.</div>`;
      return;
    }
    homeRecentFeed.innerHTML = formatExpenseCards(recent);
    bindExpenseRowClickHandlers(homeRecentFeed);
  }

  function renderFeed() {
    const matching = getFilteredActivityRows();
    if (!matching.length) {
      const hasFilters = Boolean(searchQuery.trim() || selectedFilterCategoryId || activeScope !== "all");
      expenseFeed.innerHTML = `<div class="empty-state">${
        hasFilters ? "No matching expenses found." : "No expenses yet."
      }</div>`;
      loadMoreExpensesBtn.hidden = true;
      return;
    }

    const slice = matching.slice(0, visibleLimit);
    expenseFeed.innerHTML = formatGroupedActivityCards(slice);
    bindExpenseRowClickHandlers(expenseFeed);

    const remaining = matching.length - slice.length;
    if (remaining > 0) {
      loadMoreExpensesBtn.hidden = false;
      loadMoreExpensesBtn.textContent = `Load more expenses (${remaining} more)`;
    } else {
      loadMoreExpensesBtn.hidden = true;
    }
  }

  function getMonthBucket(item) {
    const dt = getExpenseDateObj(item);
    if (!dt) return { key: "unknown", year: null, label: "Earlier" };
    const year = dt.getFullYear();
    const key = `${year}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const label = dt.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
    return { key, year, label };
  }

  function getFocusScopeRows() {
    return latestRows.filter((item) => {
      if (focusScope === "shared" && isPrivateExpense(item)) return false;
      if (focusScope === "private" && !isPrivateExpense(item)) return false;
      return true;
    });
  }

  function getFocusGraphRows(scopeRows) {
    if (!focusCategoryId) return scopeRows;
    return scopeRows.filter((item) => String(item.category_id || "") === String(focusCategoryId));
  }

  function getChronologicalMonths(rows) {
    const buckets = new Map();
    for (const item of rows) {
      const { key, year, label } = getMonthBucket(item);
      const curr = buckets.get(key) || { key, year, label, total: 0, count: 0 };
      curr.total += Number(item.amount || 0);
      curr.count += 1;
      buckets.set(key, curr);
    }

    const sorted = Array.from(buckets.values()).sort((a, b) => a.key.localeCompare(b.key));
    return sorted.map((m, idx) => {
      const prev = idx > 0 ? sorted[idx - 1] : null;
      const diff = prev ? m.total - prev.total : null;
      const pct =
        prev && prev.total > 0
          ? Number((((m.total - prev.total) / prev.total) * 100).toFixed(1))
          : null;
      return { ...m, prevLabel: prev?.label || null, prevTotal: prev?.total ?? null, diff, pct };
    });
  }

  function formatMomBadgeHtml(pct) {
    if (pct === null || pct === undefined || Number.isNaN(pct)) {
      return `<span class="mom-pct flat">—</span>`;
    }
    if (pct > 0) return `<span class="mom-pct inc">+${pct.toFixed(1)}%</span>`;
    if (pct < 0) return `<span class="mom-pct dec">${pct.toFixed(1)}%</span>`;
    return `<span class="mom-pct flat">0.0%</span>`;
  }

  function buildSmoothPath(points) {
    if (!points.length) return "";
    if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i - 1] || points[i];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2] || p2;

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  }

  function buildLineChartMarkup({ series, svgW, svgH, highlightIdx, showAllMonthTicks, gradId }) {
    const padLeft = 44;
    const padRight = 14;
    const padTop = 22;
    const padBottom = 32;
    const plotW = svgW - padLeft - padRight;
    const plotH = svgH - padTop - padBottom;

    if (!series.length) {
      return `<text x="${svgW / 2}" y="${svgH / 2}" text-anchor="middle" fill="#6b7280" font-size="12">No expense data to plot</text>`;
    }

    const maxVal = Math.max(...series.map((s) => s.total), 1);
    const points = series.map((pt, idx) => {
      const x = series.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (series.length - 1)) * plotW;
      const ratio = pt.total / maxVal;
      const y = padTop + plotH - ratio * (plotH * 0.86);
      return { ...pt, x, y, idx };
    });

    const linePath = buildSmoothPath(points);
    const baselineY = padTop + plotH;
    const areaPath =
      points.length === 1
        ? `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${points[0].x.toFixed(1)} ${baselineY} L ${points[0].x.toFixed(1)} ${baselineY} Z`
        : `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY} L ${points[0].x.toFixed(1)} ${baselineY} Z`;

    const gridTicks = [0, 0.5, 1].map((frac) => {
      const y = padTop + plotH - frac * (plotH * 0.86);
      const label = formatCompactINR(maxVal * frac);
      return `
        <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${svgW - padRight}" y2="${y.toFixed(1)}"
          stroke="rgba(148, 163, 184, 0.16)" stroke-dasharray="3 3" stroke-width="1" />
        <text x="${padLeft - 7}" y="${(y + 3.5).toFixed(1)}" text-anchor="end"
          fill="#64748b" font-size="10" font-variant-numeric="tabular-nums">${escapeHTML(label)}</text>
      `;
    }).join("");

    const maxTicks = showAllMonthTicks ? 6 : 5;
    const step = Math.max(1, Math.ceil(points.length / maxTicks));
    const xLabels = points
      .filter((_, idx) => idx % step === 0 || idx === points.length - 1)
      .map((pt) => {
        const [mon, yr] = pt.label.split(" ");
        return `
          <text x="${pt.x.toFixed(1)}" y="${svgH - 13}" text-anchor="middle" fill="#cbd5e1" font-size="10">${escapeHTML(mon || pt.label)}</text>
          ${yr ? `<text x="${pt.x.toFixed(1)}" y="${svgH - 2}" text-anchor="middle" fill="#64748b" font-size="9">${escapeHTML(yr)}</text>` : ""}
        `;
      })
      .join("");

    const activePt = points[highlightIdx] || points[points.length - 1];
    const dotsAndHits = points
      .map((pt) => {
        const isActive = pt.idx === activePt.idx;
        return `
          <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${isActive ? "4.8" : "3"}"
            fill="${isActive ? "#fca5a5" : "#ef4444"}" stroke="#14161e" stroke-width="1.8" />
          <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="13" fill="transparent"
            data-month-point="${escapeHTML(pt.key)}" style="cursor:pointer" />
        `;
      })
      .join("");

    return `
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ef4444" stop-opacity="0.28" />
          <stop offset="100%" stop-color="#dc2626" stop-opacity="0.01" />
        </linearGradient>
      </defs>
      ${gridTicks}
      <path d="${areaPath}" fill="url(#${gradId})" />
      <path d="${linePath}" fill="none" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
      <line x1="${activePt.x.toFixed(1)}" y1="${activePt.y.toFixed(1)}" x2="${activePt.x.toFixed(1)}" y2="${baselineY}"
        stroke="rgba(252, 165, 165, 0.42)" stroke-dasharray="3 3" stroke-width="1.2" />
      ${dotsAndHits}
      ${xLabels}
    `;
  }

  function renderStaticBreakdownDonutCard() {
    const total = latestRows.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const budgetCap = Number(budgetConfig.total) || 0;

    insightDonutTotal.textContent = formatINR(total);
    insightDonutSub.textContent = budgetCap > 0 ? `Spent of ${formatINR(budgetCap)}` : "Total spent";

    if (!latestRows.length || total <= 0) {
      insightDonutRing.style.background = "conic-gradient(rgba(255, 255, 255, 0.08) 0deg 360deg)";
      insightDonutPill.textContent = "0 categories";
      insightDonutCategoryList.innerHTML = `<div class="empty-state">No expenses yet.</div>`;
      return;
    }

    const byCat = new Map();
    for (const item of latestRows) {
      const name = resolveCategoryName(item);
      byCat.set(name, (byCat.get(name) || 0) + Number(item.amount || 0));
    }

    const sorted = Array.from(byCat.entries()).sort((a, b) => b[1] - a[1]);
    insightDonutPill.textContent = `${sorted.length} categor${sorted.length === 1 ? "y" : "ies"}`;

    const visibleCats = sorted.slice(0, 5).map(([name, val], idx) => {
      const swatch = CATEGORY_SWATCHES[idx % CATEGORY_SWATCHES.length];
      return { name, val, ...swatch };
    });

    const ringBase = budgetCap > total ? budgetCap : total;
    let deg = 0;
    const stops = visibleCats.map((entry) => {
      const start = deg;
      const end = start + (entry.val / ringBase) * 360;
      deg = end;
      return `${entry.color} ${start.toFixed(1)}deg ${end.toFixed(1)}deg`;
    });
    if (deg < 360) stops.push(`rgba(255, 255, 255, 0.08) ${deg.toFixed(1)}deg 360deg`);
    insightDonutRing.style.background = `conic-gradient(${stops.join(", ")})`;

    const maxBarVal = visibleCats[0]?.val || 1;
    insightDonutCategoryList.innerHTML = visibleCats
      .map((entry) => {
        const widthPct = Math.max(4, Math.min(100, Math.round((entry.val / maxBarVal) * 100)));
        return `
          <div class="breakdown-cat-row">
            <span class="breakdown-cat-icon" style="background:${entry.bg};color:${entry.color}" aria-hidden="true">
              ${getCategorySvg(entry.name)}
            </span>
            <div class="breakdown-cat-body">
              <div class="breakdown-cat-top">
                <span class="breakdown-cat-name">${escapeHTML(entry.name)}</span>
                <span class="breakdown-cat-amt">${formatINR(entry.val)}</span>
              </div>
              <div class="breakdown-cat-track">
                <div class="breakdown-cat-fill" style="width:${widthPct}%;background:${entry.color}"></div>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderInsightsPreview() {
    const months = getChronologicalMonths(latestRows);
    const latest = months[months.length - 1];

    monthlyPreviewBadge.textContent = latest ? `${latest.label}: ${formatCompactINR(latest.total)}` : "₹0";
    insightMonthlyPreviewSub.textContent = months.length
      ? `${months.length} month${months.length === 1 ? "" : "s"} • Tap for multi-month trend`
      : "No monthly expenses yet • Tap to open";

    const peakIdx = months.reduce((best, curr, idx, arr) => (curr.total > arr[best].total ? idx : best), 0);
    monthlyPreviewSvg.innerHTML = buildLineChartMarkup({
      series: months,
      svgW: 360,
      svgH: 155,
      highlightIdx: months.length ? peakIdx : 0,
      showAllMonthTicks: false,
      gradId: "ourpocketPreviewRedArea"
    });

    renderStaticBreakdownDonutCard();
  }

  function renderYearlyCategorySpendList({ scopeRows, months, activeMonth }) {
    const targetYear = activeMonth?.year || (months.length ? months[months.length - 1].year : new Date().getFullYear());
    yearlyCategoryTitle.textContent = targetYear ? `Category-Wise Spend (${targetYear})` : "Category-Wise Spend";
    yearlyCategorySub.textContent = activeMonth?.prevLabel ? `${activeMonth.label} vs ${activeMonth.prevLabel}` : "vs previous month";

    const yearRows = targetYear ? scopeRows.filter((r) => getMonthBucket(r).year === targetYear) : scopeRows;
    const filteredYearRows = focusCategoryId
      ? yearRows.filter((r) => String(r.category_id || "") === String(focusCategoryId))
      : yearRows;

    if (!filteredYearRows.length) {
      yearlyCategorySpendList.innerHTML = `<div class="empty-state">No category spend recorded for ${escapeHTML(String(targetYear || "this period"))}.</div>`;
      return;
    }

    const catStats = new Map();
    for (const item of scopeRows) {
      const id = item.category_id || "";
      const name = resolveCategoryName(item);
      const { year, key } = getMonthBucket(item);
      const amt = Number(item.amount || 0);

      const curr = catStats.get(name) || { id, name, yearTotal: 0, byMonth: new Map() };
      if (!curr.id && id) curr.id = id;
      if (!targetYear || year === targetYear) curr.yearTotal += amt;
      if (key) curr.byMonth.set(key, (curr.byMonth.get(key) || 0) + amt);
      catStats.set(name, curr);
    }

    const activeIdx = months.findIndex((m) => m.key === activeMonth?.key);
    const prevMonth = activeIdx > 0 ? months[activeIdx - 1] : null;

    const rowsList = Array.from(catStats.values())
      .filter((c) => c.yearTotal > 0 || (focusCategoryId && String(c.id) === String(focusCategoryId)))
      .sort((a, b) => b.yearTotal - a.yearTotal);

    const maxYearSpend = Math.max(...rowsList.map((c) => c.yearTotal), 1);

    yearlyCategorySpendList.innerHTML = rowsList
      .map((c) => {
        const barPct = Math.max(6, Math.round((c.yearTotal / maxYearSpend) * 100));
        const isSel = Boolean(focusCategoryId) && String(c.id) === String(focusCategoryId);
        const currVal = activeMonth ? c.byMonth.get(activeMonth.key) || 0 : 0;
        const prevVal = prevMonth ? c.byMonth.get(prevMonth.key) || 0 : 0;

        let momPct = null;
        if (prevMonth && prevVal > 0) momPct = Number((((currVal - prevVal) / prevVal) * 100).toFixed(1));
        else if (prevMonth && prevVal === 0 && currVal > 0) momPct = 100;

        const subText = prevMonth
          ? `${activeMonth.label}: ${formatINR(currVal)} vs ${prevMonth.label}: ${formatINR(prevVal)}`
          : `${activeMonth?.label || ""}: ${formatINR(currVal)}`;

        return `
          <div class="cat-row yearly-cat-row ${isSel ? "selected-row" : ""}" data-yearly-cat="${escapeHTML(c.id)}">
            <div class="cat-row-top">
              <span class="cat-row-label">
                <span class="cat-icon-inline" aria-hidden="true">${getCategorySvg(c.name)}</span>
                <span>${escapeHTML(c.name)}</span>
              </span>
              <span class="yearly-cat-right">
                <span>${formatINR(c.yearTotal)}</span>
                ${formatMomBadgeHtml(momPct)}
              </span>
            </div>
            <div class="cat-row-sub">${escapeHTML(subText)}</div>
            <div class="cat-bar-track">
              <div class="cat-bar-fill" style="width:${barPct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    yearlyCategorySpendList.querySelectorAll("[data-yearly-cat]").forEach((row) => {
      row.addEventListener("click", () => {
        const pickedId = row.dataset.yearlyCat;
        if (!pickedId) return;
        selectFocusFilterCategory(focusCategoryId === pickedId ? "" : pickedId);
        focusSelectedMonthKey = "";
        renderFocusedMonthlyGraph();
      });
    });
  }

  function renderFocusedMonthlyGraph() {
    insightsOverviewStack.hidden = isFocusGraphOpen;
    monthlyFocusView.hidden = !isFocusGraphOpen;
    if (!isFocusGraphOpen) return;

    const hasCat = Boolean(focusCategoryId);
    const catName = hasCat ? categoryNameById.get(focusCategoryId) || "Category" : "All Categories";
    resetFocusFiltersBtn.hidden = !hasCat && focusScope === "all" && !focusSelectedMonthKey;
    monthlyFocusTitle.textContent = hasCat ? `Monthly Spend • ${catName}` : "Monthly Spend Trend";

    const scopeRows = getFocusScopeRows();
    const graphRows = getFocusGraphRows(scopeRows);
    const months = getChronologicalMonths(graphRows);

    if (!months.length) {
      focusSelectedMonthBadge.textContent = "₹0";
      monthlyFocusSubtitle.textContent = "No expenses for this filter";
      momTrendHeadline.textContent = "No month-over-month trend available";
      momTrendDetail.textContent = "Try switching scope or category filter.";
      monthlyFocusSvg.innerHTML = buildLineChartMarkup({
        series: [],
        svgW: 380,
        svgH: 205,
        highlightIdx: 0,
        showAllMonthTicks: true,
        gradId: "ourpocketFocusRedArea"
      });
      renderYearlyCategorySpendList({ scopeRows, months: [], activeMonth: null });
      return;
    }

    let activeIdx = months.findIndex((m) => m.key === focusSelectedMonthKey);
    if (activeIdx === -1) {
      activeIdx = months.length - 1;
      focusSelectedMonthKey = months[activeIdx].key;
    }

    const activeMonth = months[activeIdx];
    focusSelectedMonthBadge.textContent = `${activeMonth.label}: ${formatCompactINR(activeMonth.total)}`;
    monthlyFocusSubtitle.textContent = `${months.length} month${months.length === 1 ? "" : "s"} plotted (${months[0].label} – ${months[months.length - 1].label})`;

    if (activeMonth.diff === null) {
      momTrendHeadline.textContent = `${activeMonth.label}: ${formatINR(activeMonth.total)}`;
      momTrendDetail.textContent = "First recorded month in this filter — no previous month to compare.";
    } else {
      const sign = activeMonth.diff > 0 ? "+" : "";
      const pctPart = activeMonth.pct !== null ? ` (${sign}${activeMonth.pct.toFixed(1)}%)` : "";
      const dirText = activeMonth.diff > 0 ? "increased vs" : activeMonth.diff < 0 ? "decreased vs" : "unchanged vs";
      momTrendHeadline.textContent = `${sign}${formatINR(activeMonth.diff)}${pctPart} vs ${activeMonth.prevLabel}`;
      momTrendDetail.textContent = `${activeMonth.label} (${formatINR(activeMonth.total)}) ${dirText} ${activeMonth.prevLabel} (${formatINR(activeMonth.prevTotal)}). Tap a month point on the graph to inspect.`;
    }

    monthlyFocusSvg.innerHTML = buildLineChartMarkup({
      series: months,
      svgW: 380,
      svgH: 205,
      highlightIdx: activeIdx,
      showAllMonthTicks: true,
      gradId: "ourpocketFocusRedArea"
    });

    monthlyFocusSvg.querySelectorAll("[data-month-point]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        focusSelectedMonthKey = el.dataset.monthPoint;
        renderFocusedMonthlyGraph();
      });
    });

    renderYearlyCategorySpendList({ scopeRows, months, activeMonth });
  }

  function renderInsights() {
    renderInsightsPreview();
    renderFocusedMonthlyGraph();
  }

  function openFocusGraph({ categoryId = "" } = {}) {
    isFocusGraphOpen = true;
    if (categoryId) selectFocusFilterCategory(categoryId);
    renderFocusedMonthlyGraph();
  }

  async function refresh() {
    const ctx = getContext();
    if (!ctx?.user || !ctx?.membership?.family_id) return;

    const { family_id: familyId } = ctx.membership;
    const userId = ctx.user.id;

    try {
      const allRows = await listExpenses({ familyId, userId, scope: "all" });
      latestRows = allRows;

      const totalVisible = allRows.reduce((sum, item) => sum + Number(item.amount || 0), 0);
      const totalShared = allRows.filter((item) => !isPrivateExpense(item)).reduce((sum, item) => sum + Number(item.amount || 0), 0);
      const totalPrivate = allRows.filter((item) => isPrivateExpense(item)).reduce((sum, item) => sum + Number(item.amount || 0), 0);

      latestTotals = { all: totalVisible, shared: totalShared, private: totalPrivate };

      renderSummary();
      renderHomeRecent(allRows);
      renderFeed();
      renderInsights();
      renderBudgetTab();
    } catch (err) {
      const msg = `<div class="empty-state">Could not load feed: ${escapeHTML(err.message)}</div>`;
      homeRecentFeed.innerHTML = msg;
      expenseFeed.innerHTML = msg;
      loadMoreExpensesBtn.hidden = true;
    }
  }

  insightMonthlyCard.addEventListener("click", () => openFocusGraph());
  insightMonthlyCard.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openFocusGraph();
    }
  });

  backToInsightsOverviewBtn.addEventListener("click", () => {
    isFocusGraphOpen = false;
    renderInsights();
  });

  focusScopeOpts.forEach((btn) => {
    btn.addEventListener("click", () => {
      focusScope = btn.dataset.focusScope;
      focusSelectedMonthKey = "";
      focusScopeOpts.forEach((b) => b.classList.toggle("active", b === btn));
      renderFocusedMonthlyGraph();
    });
  });

  focusCategoryTrigger.addEventListener("click", () => openCategoryPopup("focus"));

  resetFocusFiltersBtn.addEventListener("click", () => {
    focusScope = "all";
    focusSelectedMonthKey = "";
    selectFocusFilterCategory("");
    focusScopeOpts.forEach((b) => b.classList.toggle("active", b.dataset.focusScope === "all"));
    renderFocusedMonthlyGraph();
  });

  overallBudgetForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = parseFloat(overallBudgetInput.value);
    if (!Number.isFinite(val) || val < 0) {
      budgetStatus.textContent = "Enter a valid budget amount of ₹0 or more.";
      return;
    }
    budgetConfig.total = val;
    saveBudgetForFamily();
    renderBudgetTab();
    renderInsights();
    budgetStatus.textContent = `Total budget updated to ${formatINR(val)}.`;
  });

  categoryBudgetForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const catName = budgetCategorySelect.value;
    const limit = parseFloat(categoryBudgetInput.value);
    if (!catName) {
      budgetStatus.textContent = "Choose a category first.";
      return;
    }
    if (!Number.isFinite(limit) || limit < 0) {
      budgetStatus.textContent = "Enter a valid category limit of ₹0 or more.";
      return;
    }
    if (limit === 0) {
      delete budgetConfig.categories[catName];
      saveBudgetForFamily();
      renderBudgetTab();
      budgetStatus.textContent = `Removed budget limit for ${catName}.`;
    } else {
      budgetConfig.categories[catName] = limit;
      saveBudgetForFamily();
      renderBudgetTab();
      budgetStatus.textContent = `Set ${catName} budget to ${formatINR(limit)}.`;
    }
    categoryBudgetInput.value = "";
  });

  activityCategoryTrigger.addEventListener("click", () => openCategoryPopup("activity"));
  closeCategoryPopupBtn.addEventListener("click", closePopups);
  categoryPopupSheet.addEventListener("click", (e) => {
    if (e.target === categoryPopupSheet) closePopups();
  });

  summaryOpts.forEach((opt) => {
    opt.addEventListener("click", () => {
      activeSummaryScope = opt.dataset.summary;
      summaryOpts.forEach((btn) => btn.classList.toggle("active", btn === opt));
      renderSummary();
    });
  });

  sharedToggleBtn.addEventListener("click", () => setPrivacyMode(false));
  privateToggleBtn.addEventListener("click", () => setPrivacyMode(true));

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeScope = tab.dataset.scope;
      visibleLimit = PAGE_SIZE;
      filterTabs.forEach((t) => t.classList.toggle("active", t === tab));
      renderFeed();
    });
  });

  activitySearchInput.addEventListener("input", () => {
    searchQuery = activitySearchInput.value;
    visibleLimit = PAGE_SIZE;
    renderFeed();
  });

  loadMoreExpensesBtn.addEventListener("click", () => {
    visibleLimit += PAGE_SIZE;
    renderFeed();
  });

  expenseForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ctx = getContext();
    if (!ctx?.user || !ctx?.membership?.family_id) {
      expenseStatus.textContent = "Missing household membership.";
      return;
    }

    const amount = parseFloat(amountInput.value);
    if (!Number.isFinite(amount) || amount <= 0) {
      expenseStatus.textContent = "Enter a valid amount greater than ₹0.";
      return;
    }

    if (categoryNameById.size > 0 && !categoryInput.value) {
      expenseStatus.textContent = "Select a category tile first.";
      return;
    }

    const expenseDate = expenseDateInput?.value || getTodayDateInputValue();
    const isEditing = Boolean(editingExpenseId);
    saveExpenseBtn.disabled = true;
    expenseStatus.textContent = isEditing ? "Updating expense..." : "Saving expense...";

    try {
      if (isEditing) {
        await updateExpense({
          id: editingExpenseId,
          familyId: ctx.membership.family_id,
          userId: ctx.user.id,
          amount,
          categoryId: categoryInput.value || null,
          note: noteInput.value,
          isPrivate: isPrivateSelected,
          expenseDate
        });
        expenseStatus.textContent = `Updated ${formatINR(amount)} (${isPrivateSelected ? "Private" : "Shared"}).`;
      } else {
        await addExpense({
          familyId: ctx.membership.family_id,
          userId: ctx.user.id,
          amount,
          categoryId: categoryInput.value || null,
          note: noteInput.value,
          isPrivate: isPrivateSelected,
          expenseDate
        });
        expenseStatus.textContent = `Saved ${formatINR(amount)} (${isPrivateSelected ? "Private" : "Shared"}).`;
      }

      startAddExpense();
      visibleLimit = PAGE_SIZE;
      await refresh();
      if (typeof onSaved === "function") onSaved();
    } catch (err) {
      expenseStatus.textContent = `${isEditing ? "Update" : "Save"} failed: ${err.message}`;
    } finally {
      saveExpenseBtn.disabled = false;
    }
  });

  return {
    init({ familyId, categories, categoryError }) {
      loadBudgetForFamily(familyId);
      renderCategories(categories, categoryError);
      startAddExpense();
      renderInsights();
      renderBudgetTab();
    },
    startAddExpense,
    refresh,
    closePopups
  };
}