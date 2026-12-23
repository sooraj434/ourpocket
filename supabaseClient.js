import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_CONFIG } from "./config.js";

/* =========================================================================
   SUPABASE CLIENT INITIALIZATION
   ========================================================================= */

export const supabase = createClient(
  SUPABASE_CONFIG.url,
  SUPABASE_CONFIG.anonKey
);

/* =========================================================================
   CURRENCY & DATE HELPERS
   ========================================================================= */

export function formatINR(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(num);
}

function getLocalDateISO(dateObj = new Date()) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/* =========================================================================
   HOUSEHOLD & CATEGORY CONTEXT
   ========================================================================= */

export async function getHouseholdContext() {
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { user: null, membership: null, categories: [], categoryError: null };
  }

  const { data: membership, error: memberError } = await supabase
    .from("family_members")
    .select("family_id, role, families(name)")
    .eq("user_id", user.id)
    .single();

  if (memberError || !membership) {
    return {
      user,
      membership: null,
      categories: [],
      categoryError: memberError?.message || null
    };
  }

  const { data: categories, error: catError } = await supabase
    .from("categories")
    .select("id, name")
    .eq("family_id", membership.family_id)
    .order("name", { ascending: true });

  return {
    user,
    membership,
    categories: categories || [],
    categoryError: catError?.message || null
  };
}

/* =========================================================================
   EXPENSE QUERIES (READ)
   ========================================================================= */

export async function listExpenses({ familyId, userId, scope = "all" }) {
  const baseSelectWithJoin =
    "id, family_id, created_by, owner_id, visibility, amount, category_id, description, expense_date, created_at, categories(name)";
  const baseSelectPlain =
    "id, family_id, created_by, owner_id, visibility, amount, category_id, description, expense_date, created_at";

  function buildQuery(selectStr) {
    let q = supabase
      .from("expenses")
      .select(selectStr)
      .eq("family_id", familyId)
      .order("expense_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(50);

    if (scope === "shared") {
      q = q.eq("visibility", "shared");
    } else if (scope === "private") {
      q = q.eq("visibility", "private").eq("owner_id", userId);
    }
    return q;
  }

  const firstTry = await buildQuery(baseSelectWithJoin);
  if (!firstTry.error) {
    return firstTry.data || [];
  }

  const fallbackTry = await buildQuery(baseSelectPlain);
  if (fallbackTry.error) throw fallbackTry.error;
  return fallbackTry.data || [];
}

/* =========================================================================
   EXPENSE MUTATIONS (CREATE & UPDATE)
   ========================================================================= */

export async function addExpense({
  familyId,
  userId,
  amount,
  categoryId,
  note,
  isPrivate,
  expenseDate
}) {
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  const actorId = user?.id || userId;
  const visibility = isPrivate ? "private" : "shared";
  const resolvedDate = expenseDate || getLocalDateISO();

  const { data, error } = await supabase
    .from("expenses")
    .insert({
      family_id: familyId,
      created_by: actorId,
      owner_id: isPrivate ? actorId : null,
      visibility,
      amount: Number(amount),
      category_id: categoryId || null,
      description: note?.trim() || "",
      expense_date: resolvedDate
    })
    .select(
      "id, family_id, created_by, owner_id, visibility, amount, category_id, description, expense_date, created_at"
    )
    .single();

  if (error) throw error;
  return data;
}

export async function updateExpense({
  id,
  familyId,
  userId,
  amount,
  categoryId,
  note,
  isPrivate,
  expenseDate
}) {
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  const actorId = user?.id || userId;
  const visibility = isPrivate ? "private" : "shared";

  const payload = {
    visibility,
    owner_id: isPrivate ? actorId : null,
    amount: Number(amount),
    category_id: categoryId || null,
    description: note?.trim() || ""
  };

  if (expenseDate) {
    payload.expense_date = expenseDate;
  }

  let query = supabase
    .from("expenses")
    .update(payload)
    .eq("id", id);

  if (familyId) {
    query = query.eq("family_id", familyId);
  }

  const { data, error } = await query
    .select(
      "id, family_id, created_by, owner_id, visibility, amount, category_id, description, expense_date, created_at"
    )
    .single();

  if (error) throw error;
  return data;
}

/* =========================================================================
   REALTIME SUBSCRIPTION
   ========================================================================= */

export function subscribeToExpenses(familyId, onChange) {
  return supabase
    .channel(`expenses-family-${familyId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "expenses",
        filter: `family_id=eq.${familyId}`
      },
      onChange
    )
    .subscribe();
}